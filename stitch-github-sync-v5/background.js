/* GitHub Stitch Sync background service
 * Uses Stitch MCP tools for design-context imports and project queries, plus BatchCreateScreens for direct screen uploads.
 * No session-cookie scraping or guessed GraphQL mutations are used.
 */
async function getAuthConfig() {
  return browser.storage.local.get(["stitchApiKey", "stitchApiProjectId"]);
}

function safeError(err) {
  return String(err && err.message ? err.message : err)
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/(Bearer|SAPISIDHASH)\s+[^\s"'<>]+/gi, "$1 [REDACTED]")
    .slice(0, 300);
}

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const payload = message.payload || {};
  switch (message.action) {
    case "GITHUB_VALIDATE_OWNER":
      validateOwner(payload).then(sendResponse);
      return true;
    case "GITHUB_VALIDATE_REPO":
      validateRepo(payload).then(sendResponse);
      return true;
    case "GITHUB_LIST_REPOS":
      listUserRepos(payload).then(sendResponse);
      return true;
    case "GITHUB_LIST_BRANCHES":
      listBranches(payload).then(sendResponse);
      return true;
    case "GITHUB_GET_TREE":
      getRepoTree(payload).then(sendResponse);
      return true;
    case "GITHUB_GET_FILE":
      getFileContent(payload).then(sendResponse);
      return true;
    case "GITHUB_PUSH_FILE":
      pushFileToRepo(payload).then(sendResponse);
      return true;
    case "SAVE_TO_LOCAL":
      saveToLocalDisk(payload).then(sendResponse);
      return true;
    case "API_GET_STATE":
      getPublicAuthState().then(sendResponse);
      return true;
    case "API_SAVE_CONFIG":
      saveApiConfig(payload).then(sendResponse);
      return true;
    case "API_UPLOAD_FILES":
      uploadFiles(payload).then(sendResponse);
      return true;
    case "API_LIST_SCREENS":
      listProjectScreens(payload).then(sendResponse);
      return true;
    case "API_UPLOAD_DESIGN_CONTEXT":
      uploadDesignContextFiles(payload).then(sendResponse);
      return true;
  }
});

async function githubRequest(url, token, options = {}) {
  const res = await fetch(url, {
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
    const data = await (
      await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches?per_page=100`,
        token || null
      )
    ).json();
    return { success: true, branches: data.map((b) => b.name) };
  } catch (err) {
    return { success: false, error: safeError(err) };
  }
}

async function listUserRepos({ token, owner }) {
  try {
    if (!owner) throw new Error("Enter an Owner first");
    const repos = [];
    let endpoint = `https://api.github.com/users/${encodeURIComponent(owner)}/repos`;
    try {
      await githubRequest(endpoint + `?type=${token ? "all" : "public"}&per_page=1`, token || null);
    } catch (userError) {
      endpoint = `https://api.github.com/orgs/${encodeURIComponent(owner)}/repos`;
      await githubRequest(endpoint + `?type=${token ? "all" : "public"}&per_page=1`, token || null);
    }
    for (let page = 1; page <= 10; page++) {
      const url =
        endpoint + `?type=${token ? "all" : "public"}&per_page=100&page=${page}&sort=updated`;
      const data = await (await githubRequest(url, token || null)).json();
      repos.push(
        ...data.map((r) => ({
          id: r.id,
          name: r.name,
          full_name: r.full_name,
          owner: { login: r.owner.login },
          private: r.private,
          default_branch: r.default_branch,
          description: r.description || "",
        }))
      );
      if (data.length < 100) break;
    }
    return { success: true, repos };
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
    return { success: true, files: (data.tree || []).filter((x) => x.type === "blob") };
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
    const check = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    });
    if (check.ok) sha = (await check.json()).sha;
    else if (check.status !== 404) throw new Error(`Failed to check target file: HTTP ${check.status}`);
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

async function saveToLocalDisk({ filename, content }) {
  try {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    await browser.downloads.download({ url, filename, saveAs: true });
    return { success: true };
  } catch (err) {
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

  const screen = {
    screenType: type.screenType,
    isCreatedByClient: true,
    title: file.title || file.fileName,
    [type.field]: {
      fileContentBase64: bytesToBase64(file.arrayBuffer),
      mimeType: type.mimeType,
    },
  };
  const response = await fetch(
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
  const response = await fetch("https://stitch.googleapis.com/mcp", {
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

async function callStitchMcpTool(apiKey, toolName, args) {
  const initialized = await mcpPost(apiKey, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "github-stitch-sync", version: "2.3.0" },
    },
  });
  const sessionId = initialized._sessionId || "";
  await mcpPost(apiKey, {
    jsonrpc: "2.0",
    method: "notifications/initialized",
    params: {},
  }, sessionId);
  const response = await mcpPost(apiKey, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: toolName, arguments: args },
  }, sessionId);
  return parseMcpToolPayload(response, toolName);
}

async function uploadDesignContextFiles({ projectId, files = [] }) {
  try {
    const cfg = await getAuthConfig();
    const apiKey = cfg.stitchApiKey || "";
    const targetProject = String(projectId || cfg.stitchApiProjectId || "").trim();
    if (!apiKey) throw new Error("Enter and save the Stitch API Key first");
    if (!targetProject) throw new Error("Enter the Stitch Project ID first");
    if (!Array.isArray(files) || files.length === 0) throw new Error("No materials to import");

    const results = [];
    for (const file of files) {
      try {
        if (!/\.(md|markdown|txt|json)$/i.test(file.fileName || "")) {
          throw new Error("Design context supports Markdown, TXT, and JSON only");
        }
        if (!file.base64Content) throw new Error("File content is empty");
        const binary = atob(String(file.base64Content).replace(/\s/g, ""));
        if (!binary.length) throw new Error("File content is empty");
        const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
        const sourceText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        const referenceText =
          "# 资料来源：" + String(file.fileName).replace(/[\r\n#]/g, " ") +
          "\n\n" + sourceText;
        const referenceBytes = new TextEncoder().encode(referenceText);
        const result = await callStitchMcpTool(apiKey, "upload_design_md", {
          projectId: targetProject,
          designMdBase64: bytesToBase64(referenceBytes.buffer),
        });
        results.push({
          fileName: file.fileName,
          status: "success",
          instanceId: result.id || "",
          instanceType: result.type || "TEXT_INSTANCE",
          label: result.label || file.fileName,
        });
      } catch (err) {
        results.push({ fileName: file.fileName, status: "error", error: safeError(err) });
      }
    }
    return { success: results.every((item) => item.status === "success"), projectId: targetProject, results };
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

    const initialized = await mcpPost(apiKey, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "github-stitch-sync", version: "2.3.0" },
      },
    });
    const sessionId = initialized._sessionId || "";
    await mcpPost(apiKey, {
      jsonrpc: "2.0",
      method: "notifications/initialized",
      params: {},
    }, sessionId);
    const result = await mcpPost(apiKey, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "list_screens",
        arguments: { projectId: targetProject },
      },
    }, sessionId);
    if (result.error) {
      throw new Error(result.error.message || JSON.stringify(result.error));
    }
    const payload = result.result || result;
    if (payload.isError) {
      const message = (payload.content || []).map((item) => item.text || "").join("\n");
      throw new Error(message || "Stitch list_screens call failed");
    }
    let data = payload.structuredContent;
    if (!data && Array.isArray(payload.content)) {
      const item = payload.content.find((part) => part.type === "text" && part.text);
      if (item) {
        try { data = JSON.parse(item.text); } catch (_) {}
      }
    }
    const screens = data && Array.isArray(data.screens) ? data.screens : [];
    let referenceDocs = [];
    try {
      const projectEnvelope = await mcpPost(apiKey, {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "get_project",
          arguments: { name: "projects/" + targetProject },
        },
      }, sessionId);
      const projectData = parseMcpToolPayload(projectEnvelope, "get_project");
      referenceDocs = (projectData.screenInstances || [])
        .filter((item) => item && (item.type === "TEXT_INSTANCE" || item.textContent))
        .map((item) => {
          const content = item.textContent || "";
          const heading = content.match(/^#\\s+(.+)$/m);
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

  const results = [];
  for (const file of files) {
    try {
      const result = await uploadOneStitchFile(file, targetProject, apiKey);
      results.push({ fileName: file.fileName, status: "success", screenId: result.screenId });
    } catch (err) {
      results.push({ fileName: file.fileName, status: "error", error: safeError(err) });
    }
  }
  return { success: results.every((item) => item.status === "success"), results };
}
