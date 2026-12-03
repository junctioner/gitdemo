/* GitHub Stitch Sync background service
 * Uses Stitch MCP tools for design-context imports and project queries, plus BatchCreateScreens for direct screen uploads.
 * No session-cookie scraping or guessed GraphQL mutations are used.
 */
async function getAuthConfig() {
  return browser.storage.local.get(["stitchApiKey", "stitchApiProjectId"]);
}

function safeError(err) {
  return String(err && err.message ? err.message : err)
    // Authorization headers and common Google/GitHub credential formats.
    .replace(/(Bearer|SAPISIDHASH)\s+[^\s"'<>]+/gi, "$1 [REDACTED]")
    .replace(/(["']?(?:X-Goog-Api-Key|api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|authorization)["']?\s*[:=]\s*["']?)[^"'&,\s}]+/gi, "$1[REDACTED]")
    .replace(/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, "[REDACTED_GITHUB_TOKEN]")
    .replace(/\bgh[pousr]_[A-Za-z0-9]{20,}\b/gi, "[REDACTED_GITHUB_TOKEN]")
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[REDACTED_GOOGLE_API_KEY]")
    .replace(/([?&](?:key|api_key|token|access_token)=)[^&\s"'<>]+/gi, "$1[REDACTED]")
    .slice(0, 300);
}

const MESSAGE_HANDLERS = {
  GITHUB_VALIDATE_OWNER: validateOwner,
  GITHUB_VALIDATE_REPO: validateRepo,
  GITHUB_LIST_REPOS: listUserRepos,
  GITHUB_LIST_BRANCHES: listBranches,
  GITHUB_GET_TREE: getRepoTree,
  GITHUB_GET_FILE: getFileContent,
  GITHUB_PUSH_FILE: pushFileToRepo,
  SAVE_TO_LOCAL: saveToLocalDisk,
  API_GET_STATE: getPublicAuthState,
  API_SAVE_CONFIG: saveApiConfig,
  API_UPLOAD_FILES: uploadFiles,
  API_LIST_SCREENS: listProjectScreens,
  API_UPLOAD_DESIGN_CONTEXT: uploadDesignContextFiles,
};

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !MESSAGE_HANDLERS[message.action]) return undefined;
  const payload = message.payload && typeof message.payload === "object" ? message.payload : {};
  Promise.resolve()
    .then(() => MESSAGE_HANDLERS[message.action](payload))
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse({ success: false, error: safeError(error) }));
  return true;
});

function reportUploadProgress(action, payload) {
  try {
    browser.runtime.sendMessage({ action, payload }).catch(() => {});
  } catch (_) {}
}

function fetchWithTimeout(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let timerActive = true;
  const clearTimer = () => {
    if (!timerActive) return;
    timerActive = false;
    clearTimeout(timeoutId);
  };
  return fetch(url, { ...options, signal: controller.signal })
    .then((response) => {
      const body = response.body;
      if (body && typeof body.cancel === "function") {
        const cancel = body.cancel.bind(body);
        body.cancel = (...args) => cancel(...args).finally(clearTimer);
      }
      for (const methodName of ["json", "text", "arrayBuffer", "blob", "formData"]) {
        if (typeof response[methodName] !== "function") continue;
        const consume = response[methodName].bind(response);
        response[methodName] = (...args) => consume(...args)
          .catch((error) => {
            if (error && error.name === "AbortError") {
              throw new Error("Request timed out after " + Math.max(1, Math.ceil(timeoutMs / 1000)) + " seconds");
            }
            throw error;
          })
          .finally(clearTimer);
      }
      if (!body) clearTimer();
      return response;
    })
    .catch((error) => {
      clearTimer();
      if (error && error.name === "AbortError") {
        throw new Error("Request timed out after " + Math.max(1, Math.ceil(timeoutMs / 1000)) + " seconds");
      }
      throw error;
    });
}


async function githubRequest(url, token, options = {}) {
  const res = await fetchWithTimeout(url, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/vnd.github+json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    let detail = "";
    try {
      detail = (await res.json()).message || "";
    } catch (_) {}
    throw new Error(`GitHub API ${res.status}: ${detail || res.statusText}`);
  }
  return res;
}

async function validateOwner({ token, owner }) {
  try {
    if (!owner) throw new Error("Enter an Owner first");
    let data,
      type = "User";
    try {
      data = await (
        await githubRequest(
          `https://api.github.com/users/${encodeURIComponent(owner)}`,
          token || null
        )
      ).json();
    } catch (userError) {
      data = await (
        await githubRequest(
          `https://api.github.com/orgs/${encodeURIComponent(owner)}`,
          token || null
        )
      ).json();
      type = "Organization";
    }
    return { success: true, owner: data.login, type: data.type || type };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function validateRepo({ token, owner, repo }) {
  try {
    if (!owner || !repo) throw new Error("Enter Owner and repository name");
    const data = await (
      await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
        token || null
      )
    ).json();
    if (data.owner.login.toLowerCase() !== owner.toLowerCase())
      throw new Error("Repository does not belong to this Owner");
    return {
      success: true,
      repo: {
        name: data.name,
        full_name: data.full_name,
        default_branch: data.default_branch,
        private: data.private,
      },
    };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function listBranches({ token, owner, repo }) {
  try {
    const branches = [];
    const pageSize = 100;
    const maxPages = 20;
    for (let page = 1; page <= maxPages; page++) {
      const data = await (await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches?per_page=${pageSize}&page=${page}`,
        token || null
      )).json();
      branches.push(...data.map((branch) => branch.name));
      if (data.length < pageSize) return { success: true, branches, truncated: false };
    }
    return { success: true, branches, truncated: true, warning: "Branch list reached the 2,000-branch safety limit" };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function listUserRepos({ token, owner }) {
  try {
    if (!owner) throw new Error("Enter an Owner first");
    const encodedOwner = encodeURIComponent(owner);
    const userEndpoint = `https://api.github.com/users/${encodedOwner}/repos`;
    const headers = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/vnd.github+json",
    };
    let endpoint = userEndpoint;
    const probe = await fetchWithTimeout(
      userEndpoint + `?type=${token ? "all" : "public"}&per_page=1`,
      { headers }
    );
    if (probe.status === 404) {
      await probe.body?.cancel?.();
      endpoint = `https://api.github.com/orgs/${encodedOwner}/repos`;
    } else if (!probe.ok) {
      await probe.body?.cancel?.();
      throw new Error(`GitHub API ${probe.status}: ${probe.statusText}`);
    } else {
      await probe.body?.cancel?.();
    }

    const repos = [];
    const pageSize = 100;
    const maxPages = 20;
    let truncated = false;
    for (let page = 1; page <= maxPages; page++) {
      const url = endpoint + `?type=${token ? "all" : "public"}&per_page=${pageSize}&page=${page}&sort=updated`;
      const data = await (await githubRequest(url, token || null)).json();
      repos.push(...data.map((repo) => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        owner: { login: repo.owner.login },
        private: repo.private,
        default_branch: repo.default_branch,
        description: repo.description || "",
      })));
      if (data.length < pageSize) break;
      if (page === maxPages) truncated = true;
    }
    return {
      success: true,
      repos,
      truncated,
      warning: truncated ? "Repository list reached the 2,000-repository safety limit" : "",
    };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function getRepoTree({ token, owner, repo, branch = "main" }) {
  try {
    const data = await (
      await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        token
      )
    ).json();
    const files = (data.tree || []).filter((item) => item.type === "blob");
    return {
      success: true,
      files,
      truncated: Boolean(data.truncated),
      warning: data.truncated
        ? "GitHub truncated this repository tree; the displayed file list may be incomplete. Load a smaller directory or use the GitHub web interface for the full tree."
        : "",
    };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function getFileContent({ token, owner, repo, path, sha, branch = "main" }) {
  try {
    let fileSha = sha;
    if (!fileSha) {
      const tree = await getRepoTree({ token, owner, repo, branch });
      if (!tree.success) throw new Error(tree.error);
      const match = tree.files.find((f) => f.path === path);
      if (!match) throw new Error(`File not found: ${path}`);
      fileSha = match.sha;
    }
    const data = await (
      await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${fileSha}`,
        token
      )
    ).json();
    if (!data.content) throw new Error(`File is empty or exceeds the GitHub Blob API limit: ${path}`);
    return {
      success: true,
      name: path.split("/").pop(),
      path,
      base64Content: data.content.replace(/\n/g, ""),
    };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function pushFileToRepo({ token, owner, repo, path, content, base64Content, message, branch = "main" }) {
  try {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
    let sha = null;
    const check = await fetchWithTimeout(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    });
    if (check.ok) sha = (await check.json()).sha;
    else {
      await check.body?.cancel?.();
      if (check.status !== 404) throw new Error(`Failed to check target file: HTTP ${check.status}`);
    }
    let encodedContent = base64Content;
    if (!encodedContent) {
      const bytes = new TextEncoder().encode(content || "");
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000)
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      encodedContent = btoa(binary);
    }
    const body = { message: message || `Sync from Stitch: ${path}`, content: encodedContent, branch };
    if (sha) body.sha = sha;
    await githubRequest(url, token, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

const pendingDownloadUrls = new Map();
if (browser.downloads && browser.downloads.onChanged) {
  browser.downloads.onChanged.addListener((delta) => {
    if (!delta.state || !["complete", "interrupted"].includes(delta.state.current)) return;
    const url = pendingDownloadUrls.get(delta.id);
    if (url) {
      URL.revokeObjectURL(url);
      pendingDownloadUrls.delete(delta.id);
    }
  });
}

async function saveToLocalDisk({ filename, content }) {
  let objectUrl = "";
  try {
    if (typeof filename !== "string" || !filename.trim()) throw new Error("A file name is required");
    if (typeof content !== "string") throw new Error("File content must be text");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    objectUrl = URL.createObjectURL(blob);
    const downloadId = await browser.downloads.download({ url: objectUrl, filename, saveAs: true });
    pendingDownloadUrls.set(downloadId, objectUrl);
    const urlToRelease = objectUrl;
    setTimeout(() => {
      if (pendingDownloadUrls.get(downloadId) === urlToRelease) {
        URL.revokeObjectURL(urlToRelease);
        pendingDownloadUrls.delete(downloadId);
      }
    }, 120000);
    objectUrl = "";
    return { success: true, downloadId };
  } catch (err) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    return { success: false, error: safeError(err) };
  }
}

async function getPublicAuthState() {
  const cfg = await getAuthConfig();
  return {
    success: true,
    hasApiKey: Boolean(cfg.stitchApiKey),
    projectId: cfg.stitchApiProjectId || "",
    apiMode: "official-rest",
  };
}

async function saveApiConfig({ apiKey, projectId }) {
  const current = await getAuthConfig();
  const next = {
    stitchApiKey: typeof apiKey === "string" && apiKey.trim()
      ? apiKey.trim()
      : current.stitchApiKey || "",
    stitchApiProjectId: typeof projectId === "string"
      ? projectId.trim()
      : current.stitchApiProjectId || "",
  };
  await browser.storage.local.set(next);
  return {
    success: true,
    hasApiKey: Boolean(next.stitchApiKey),
    projectId: next.stitchApiProjectId,
  };
}

function bytesToBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function getUploadType(fileName) {
  const ext = fileName.toLowerCase().split(".").pop();
  const types = {
    html: { mimeType: "text/html", field: "htmlCode", screenType: "DOCUMENT" },
    htm: { mimeType: "text/html", field: "htmlCode", screenType: "DOCUMENT" },
    png: { mimeType: "image/png", field: "screenshot", screenType: "IMAGE" },
    jpg: { mimeType: "image/jpeg", field: "screenshot", screenType: "IMAGE" },
    jpeg: { mimeType: "image/jpeg", field: "screenshot", screenType: "IMAGE" },
    webp: { mimeType: "image/webp", field: "screenshot", screenType: "IMAGE" },
  };
  return types[ext] || null;
}

async function uploadOneStitchFile(file, projectId, apiKey) {
  const type = getUploadType(file.fileName);
  if (!type) {
    throw new Error("Unsupported file type: " + file.fileName + ". Use HTML, PNG, JPG, or WEBP; convert Markdown to HTML first.");
  }
  if (!(file.arrayBuffer instanceof ArrayBuffer)) {
    throw new Error("Invalid file data format: " + file.fileName);
  }

  const maxFileBytes = 25 * 1024 * 1024;
  if (file.arrayBuffer.byteLength > maxFileBytes) {
    throw new Error("File exceeds the extension's 25 MB per-file upload limit: " + file.fileName);
  }

  // Validate size before Base64 conversion to avoid unnecessary large memory allocations.
  const fileContentBase64 = bytesToBase64(file.arrayBuffer);
  const screen = {
    screenType: type.screenType,
    isCreatedByClient: true,
    title: file.title || file.fileName,
    [type.field]: {
      fileContentBase64,
      mimeType: type.mimeType,
    },
  };
  const response = await fetchWithTimeout(
    "https://stitch.googleapis.com/v1/projects/" +
      encodeURIComponent(projectId) +
      "/screens:batchCreate",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
      },
      body: JSON.stringify({
        parent: "projects/" + projectId,
        requests: [{ screen }],
        createScreenInstances: true,
      }),
    }
  );
  const responseText = await response.text();
  let data = {};
  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch (_) {
    data = { rawResponse: responseText.slice(0, 300) };
  }
  if (!response.ok) {
    throw new Error("Stitch API HTTP " + response.status + ": " + JSON.stringify(data).slice(0, 300));
  }
  const created = data.results && data.results[0] && data.results[0].screen;
  return { screenId: created && created.id ? created.id : "" };
}

async function mcpPost(apiKey, body, sessionId = "") {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "X-Goog-Api-Key": apiKey,
  };
  if (sessionId) {
    headers["Mcp-Session-Id"] = sessionId;
    headers["MCP-Protocol-Version"] = "2025-03-26";
  }
  const response = await fetchWithTimeout("https://stitch.googleapis.com/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const responseText = await response.text();
  if (!response.ok) {
    throw new Error("Stitch MCP HTTP " + response.status + ": " + responseText.slice(0, 260));
  }
  const responseSessionId = response.headers.get("Mcp-Session-Id") || sessionId;
  if (!responseText.trim()) return { _sessionId: responseSessionId };
  if (responseText.trim().startsWith("{")) {
    const parsed = JSON.parse(responseText);
    parsed._sessionId = responseSessionId;
    return parsed;
  }
  const dataLines = responseText
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .filter(Boolean);
  for (let i = dataLines.length - 1; i >= 0; i--) {
    try { const parsed = JSON.parse(dataLines[i]); parsed._sessionId = responseSessionId; return parsed; } catch (_) {}
  }
  throw new Error("Unrecognized data returned by Stitch MCP: " + responseText.slice(0, 180));
}

function parseMcpToolPayload(envelope, toolName) {
  if (envelope && envelope.error) {
    throw new Error(envelope.error.message || JSON.stringify(envelope.error));
  }
  const payload = envelope && envelope.result ? envelope.result : envelope;
  if (payload && payload.isError) {
    const message = (payload.content || []).map((item) => item.text || "").join("\n");
    throw new Error(message || "Stitch " + toolName + " call failed");
  }
  if (payload && payload.structuredContent) return payload.structuredContent;
  if (payload && Array.isArray(payload.content)) {
    const item = payload.content.find((part) => part.type === "text" && part.text);
    if (item) {
      try { return JSON.parse(item.text); } catch (_) { return { text: item.text }; }
    }
  }
  return payload || {};
}

async function createStitchMcpSession(apiKey) {
  const initialized = await mcpPost(apiKey, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "github-stitch-sync", version: "2.6.0" },
    },
  });
  if (initialized.error) {
    throw new Error(initialized.error.message || JSON.stringify(initialized.error));
  }

  const sessionId = initialized._sessionId || "";
  await mcpPost(apiKey, {
    jsonrpc: "2.0",
    method: "notifications/initialized",
    params: {},
  }, sessionId);

  let requestId = 1;
  return {
    sessionId,
    async callTool(toolName, args) {
      requestId += 1;
      const response = await mcpPost(apiKey, {
        jsonrpc: "2.0",
        id: requestId,
        method: "tools/call",
        params: { name: toolName, arguments: args },
      }, sessionId);
      return parseMcpToolPayload(response, toolName);
    },
  };
}

async function uploadDesignContextFiles({ projectId, files = [] }) {
  try {
    const cfg = await getAuthConfig();
    const apiKey = cfg.stitchApiKey || "";
    const targetProject = String(projectId || cfg.stitchApiProjectId || "").trim();
    if (!apiKey) throw new Error("Enter and save the Stitch API Key first");
    if (!targetProject) throw new Error("Enter the Stitch Project ID first");
    if (!Array.isArray(files) || files.length === 0) throw new Error("No materials to import");

    const session = await createStitchMcpSession(apiKey);
    let completed = 0;
    const results = await mapWithConcurrency(files, 2, async (file) => {
      try {
        if (!/\.(md|markdown|txt|json)$/i.test(file.fileName || "")) {
          throw new Error("Design context supports Markdown, TXT, and JSON only");
        }
        let sourceText = typeof file.textContent === "string" ? file.textContent : "";
        if (typeof file.textContent !== "string") {
          if (!file.base64Content) throw new Error("File content is empty");
          const binary = atob(String(file.base64Content).replace(/\s/g, ""));
          if (!binary.length) throw new Error("File content is empty");
          const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
          sourceText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        }
        if (!sourceText.length) throw new Error("File content is empty");
        if (new TextEncoder().encode(sourceText).byteLength > 25 * 1024 * 1024) {
          throw new Error("File exceeds the extension's 25 MB per-file upload limit: " + file.fileName);
        }
        const referenceText =
          "# 资料来源：" + String(file.fileName).replace(/[\r\n#]/g, " ") +
          "\n\n" + sourceText;
        const referenceBytes = new TextEncoder().encode(referenceText);
        const result = await session.callTool("upload_design_md", {
          projectId: targetProject,
          designMdBase64: bytesToBase64(referenceBytes.buffer),
        });
        return {
          clientId: file.clientId || "",
          fileName: file.fileName,
          status: "success",
          instanceId: result.id || "",
          instanceType: result.type || "TEXT_INSTANCE",
          label: result.label || file.fileName,
        };
      } catch (err) {
        return {
          clientId: file.clientId || "",
          fileName: file.fileName,
          status: "error",
          error: safeError(err),
        };
      } finally {
        completed++;
        reportUploadProgress("API_UPLOAD_PROGRESS", {
          operation: "context",
          completed,
          total: files.length,
          fileName: file.fileName,
        });
      }
    });
    return {
      success: results.every((item) => item.status === "success"),
      projectId: targetProject,
      results,
    };
  } catch (err) {
    return { success: false, error: safeError(err), results: [] };
  }
}

async function listProjectScreens({ projectId }) {
  try {
    const cfg = await getAuthConfig();
    const apiKey = cfg.stitchApiKey || "";
    const targetProject = String(projectId || cfg.stitchApiProjectId || "").trim();
    if (!apiKey) throw new Error("Enter and save the Stitch API Key first");
    if (!targetProject) throw new Error("Enter the Stitch Project ID first");

    const session = await createStitchMcpSession(apiKey);
    const screenData = await session.callTool("list_screens", { projectId: targetProject });
    const screens = screenData && Array.isArray(screenData.screens) ? screenData.screens : [];

    let referenceDocs = [];
    try {
      const projectData = await session.callTool("get_project", {
        name: "projects/" + targetProject,
      });
      referenceDocs = (projectData.screenInstances || [])
        .filter((item) => item && (item.type === "TEXT_INSTANCE" || item.textContent))
        .map((item) => {
          const content = item.textContent || "";
          const heading = content.match(/^#\s+(.+)$/m);
          return {
            id: item.id || "",
            title: item.label || (heading && heading[1]) || "Design reference materials",
            content,
            type: item.type || "TEXT_INSTANCE",
          };
        });
    } catch (_) {
      // Screen listing remains useful even if this Stitch account does not expose project instances.
    }

    return {
      success: true,
      projectId: targetProject,
      referenceDocs,
      screens: screens.map((screen) => ({
        name: screen.name || "",
        screenId: screen.screenId || (screen.name || "").split("/").pop(),
        title: screen.title || screen.name || "Untitled Screen",
        deviceType: screen.deviceType || "",
        screenshotUrl: screen.screenshot && screen.screenshot.downloadUrl
          ? screen.screenshot.downloadUrl : "",
        htmlUrl: screen.htmlCode && screen.htmlCode.downloadUrl
          ? screen.htmlCode.downloadUrl : "",
      })),
    };
  } catch (err) {
    return { success: false, error: safeError(err), screens: [] };
  }
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, limit), items.length);
  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  }));
  return results;
}

async function uploadFiles({ projectId, files = [] }) {
  const cfg = await getAuthConfig();
  const apiKey = cfg.stitchApiKey || "";
  const targetProject = projectId || cfg.stitchApiProjectId || "";
  if (!apiKey) {
    return { success: false, error: "Enter and save the Stitch API Key first", results: [] };
  }
  if (!targetProject) {
    return { success: false, error: "Enter the Stitch Project ID first", results: [] };
  }
  if (!Array.isArray(files) || files.length === 0) {
    return { success: false, error: "No files to upload", results: [] };
  }

  let completed = 0;
  const results = await mapWithConcurrency(files, 2, async (file) => {
    let outcome;
    try {
      const result = await uploadOneStitchFile(file, targetProject, apiKey);
      outcome = { clientId: file.clientId || "", fileName: file.fileName, status: "success", screenId: result.screenId };
    } catch (err) {
      outcome = { clientId: file.clientId || "", fileName: file.fileName, status: "error", error: safeError(err) };
    } finally {
      completed++;
      reportUploadProgress("API_UPLOAD_PROGRESS", {
        operation: "screens",
        completed,
        total: files.length,
        fileName: file.fileName,
      });
    }
    return outcome;
  });
  return { success: results.every((item) => item.status === "success"), results };
}
