/* Stitch GitHub Sync v5 background service
 * API endpoints and GraphQL operation are configurable candidates, not verified official contracts.
 */
const DEFAULT_AUTH = {
  apiEndpoint: "https://stitch.google.com/api/v1/assets/upload",
  graphqlEndpoint: "https://stitch.google.com/graphql",
  apiKey: "",
  authUser: "0",
};

async function getAuthConfig() {
  const data = await browser.storage.local.get(["stitchAuthConfig", "stitchManualAuthorization"]);
  return {
    ...DEFAULT_AUTH,
    ...(data.stitchAuthConfig || {}),
    manualAuthorization: data.stitchManualAuthorization || "",
  };
}

function safeError(err) {
  return String(err && err.message ? err.message : err)
    .replace(/(Bearer|SAPISIDHASH)\s+[^\s"'<>]+/gi, "$1 [REDACTED]")
    .slice(0, 240);
}

browser.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    if (!details.requestHeaders) return;
    const patch = {};
    for (const h of details.requestHeaders) {
      const name = h.name.toLowerCase();
      if (name === "authorization" && h.value) patch.capturedAuthorization = h.value;
      if (name === "x-goog-api-key" && h.value) patch.apiKey = h.value;
      if (name === "x-goog-authuser" && h.value) patch.authUser = h.value;
    }
    if (/graphql/i.test(details.url)) patch.graphqlEndpoint = details.url;
    else if (/(upload|media|assets)/i.test(details.url)) patch.apiEndpoint = details.url;
    if (Object.keys(patch).length) {
      getAuthConfig()
        .then((cfg) => {
          const next = { ...cfg, ...patch };
          delete next.manualAuthorization;
          return browser.storage.local.set({ stitchAuthConfig: next });
        })
        .catch(() => {});
    }
  },
  {
    urls: [
      "https://stitch.google.com/*",
      "https://clients6.google.com/*",
      "https://*.googleapis.com/*",
    ],
  },
  ["requestHeaders"]
);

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
    if (!owner) throw new Error("请先填写 Owner");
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
    if (!owner || !repo) throw new Error("请填写 Owner 和仓库名称");
    const data = await (
      await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
        token || null
      )
    ).json();
    if (data.owner.login.toLowerCase() !== owner.toLowerCase())
      throw new Error("仓库不属于当前 Owner");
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
    if (!owner) throw new Error("请先填写 Owner");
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
      if (!match) throw new Error(`未找到文件: ${path}`);
      fileSha = match.sha;
    }
    const data = await (
      await githubRequest(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${fileSha}`,
        token
      )
    ).json();
    if (!data.content) throw new Error(`文件为空或超过 GitHub Blob API 限制: ${path}`);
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

async function pushFileToRepo({ token, owner, repo, path, content, message, branch = "main" }) {
  try {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
    let sha = null;
    const check = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    });
    if (check.ok) sha = (await check.json()).sha;
    else if (check.status !== 404) throw new Error(`检查目标文件失败: HTTP ${check.status}`);
    const bytes = new TextEncoder().encode(content);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const body = { message: message || `Sync from Stitch: ${path}`, content: btoa(binary), branch };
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
    hasCapturedAuthorization: Boolean(cfg.capturedAuthorization),
    hasManualAuthorization: Boolean(cfg.manualAuthorization),
    hasApiKey: Boolean(cfg.apiKey),
    authUser: cfg.authUser || "0",
    apiEndpoint: cfg.apiEndpoint,
    graphqlEndpoint: cfg.graphqlEndpoint,
  };
}

async function saveApiConfig({ mode, endpoint, authorization, projectId }) {
  const cfg = await getAuthConfig();
  if (endpoint) {
    if (mode === "graphql") cfg.graphqlEndpoint = endpoint;
    else cfg.apiEndpoint = endpoint;
  }
  if (authorization !== undefined) {
    await browser.storage.local.set({ stitchManualAuthorization: authorization.trim() });
  }
  await browser.storage.local.set({
    stitchAuthConfig: {
      apiEndpoint: cfg.apiEndpoint,
      graphqlEndpoint: cfg.graphqlEndpoint,
      apiKey: cfg.apiKey,
      authUser: cfg.authUser,
    },
    stitchApiProjectId: projectId || "",
  });
  return { success: true };
}

async function generateSapisidHash() {
  const origins = ["https://stitch.google.com", "https://google.com"];
  for (const origin of origins) {
    const cookie =
      (await browser.cookies.get({ url: origin, name: "SAPISID" })) ||
      (await browser.cookies.get({ url: origin, name: "__Secure-3PAPISID" }));
    if (!cookie || !cookie.value) continue;
    const timestamp = Math.floor(Date.now() / 1000);
    const raw = `${timestamp} ${cookie.value} https://stitch.google.com`;
    const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(raw));
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    return `SAPISIDHASH ${timestamp}_${hex}`;
  }
  return "";
}

async function buildApiHeaders() {
  const cfg = await getAuthConfig();
  const headers = {
    "X-Goog-AuthUser": cfg.authUser || "0",
    Origin: "https://stitch.google.com",
    Referer: "https://stitch.google.com/",
  };
  if (cfg.apiKey) headers["X-Goog-Api-Key"] = cfg.apiKey;
  const authorization =
    cfg.manualAuthorization || cfg.capturedAuthorization || (await generateSapisidHash());
  if (authorization) headers.Authorization = authorization;
  return { headers, cfg };
}

async function uploadViaRest(file, projectId, endpoint) {
  const { headers } = await buildApiHeaders();
  const form = new FormData();
  form.append("file", new Blob([file.arrayBuffer], { type: file.mimeType }), file.fileName);
  if (projectId) form.append("projectId", projectId);
  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    credentials: "include",
    body: form,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.slice(0, 160)}`);
  try {
    return JSON.parse(text);
  } catch (_) {
    return { responseText: text.slice(0, 160) };
  }
}

async function uploadViaGraphQL(file, projectId, endpoint) {
  const { headers } = await buildApiHeaders();
  headers["Content-Type"] = "application/json";
  const isText = /\.(md|markdown|txt)$/i.test(file.fileName) || file.mimeType.startsWith("text/");
  const bytes = new Uint8Array(file.arrayBuffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const base64 = btoa(binary);
  const textData = isText ? new TextDecoder("utf-8").decode(file.arrayBuffer) : undefined;
  const payload = {
    operationName: "UploadProjectAsset",
    variables: {
      input: {
        projectId: projectId || null,
        fileName: file.fileName,
        mimeType: file.mimeType,
        ...(isText ? { textData } : { base64Data: base64 }),
      },
    },
    query:
      "mutation UploadProjectAsset($input: UploadProjectAssetInput!) { uploadProjectAsset(input: $input) { assetId url status } }",
  };
  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.errors)
    throw new Error(
      `HTTP ${response.status}: ${JSON.stringify(data.errors || data).slice(0, 160)}`
    );
  return data;
}

async function uploadFiles({ mode = "rest", endpoint, projectId, files = [] }) {
  const state = await getPublicAuthState();
  const target = endpoint || (mode === "graphql" ? state.graphqlEndpoint : state.apiEndpoint);
  if (!/^https:\/\//i.test(target))
    return { success: false, error: "API Endpoint 必须是 HTTPS 地址", results: [] };
  const results = [];
  for (const file of files) {
    try {
      const data =
        mode === "graphql"
          ? await uploadViaGraphQL(file, projectId, target)
          : await uploadViaRest(file, projectId, target);
      results.push({ fileName: file.fileName, status: "success", summary: "HTTP 请求成功", data });
    } catch (err) {
      results.push({ fileName: file.fileName, status: "error", error: safeError(err) });
    }
  }
  return { success: true, results };
}
