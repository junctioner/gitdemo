const $ = (id) => document.getElementById(id);
const statusEl = $("statusBar");
function setStatus(msg, error = false) {
  statusEl.textContent = msg;
  statusEl.className = error ? "status error" : "status";
}
function isStitchUrl(url) {
  return Boolean(url && url.startsWith("https://stitch.google.com/"));
}
function formatBytes(n) {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  return (n / 1048576).toFixed(2) + " MB";
}

let availableRepos = [];
let activeRepoIndex = -1;
let ownerValid = false,
  repoValid = false,
  ownerValidationSeq = 0,
  repoValidationSeq = 0,
  ownerLoadTimer = null;
function setFieldStatus(id, message, error = false) {
  const el = $(id);
  if (el) {
    el.textContent = message;
    el.className = error ? "field-status error" : "field-status";
  }
}
function updateDependencyState() {
  $("ghRepo").disabled = !ownerValid;
  $("loadReposBtn").disabled = !ownerValid;
  $("ghBranch").disabled = !repoValid;
}
function clearRepoState() {
  repoValid = false;
  availableRepos = [];
  $("ghRepo").value = "";
  $("ghBranch").value = "";
  $("branchOptions").replaceChildren();
  closeRepoOptions();
  setFieldStatus("repoStatus", "等待加载仓库列表");
  setFieldStatus("branchStatus", "选择仓库后自动加载分支");
  updateDependencyState();
}
function closeRepoOptions() {
  const input = $("ghRepo"),
    list = $("repoOptions");
  if (!input || !list) return;
  list.hidden = true;
  input.setAttribute("aria-expanded", "false");
  activeRepoIndex = -1;
}
function renderRepoOptions(query = "") {
  const input = $("ghRepo"),
    list = $("repoOptions");
  if (!input || !list) return;
  const q = query.trim().toLowerCase();
  const matches = availableRepos.filter(
    (r) =>
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.full_name.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
  );
  list.textContent = "";
  if (!matches.length) {
    const empty = document.createElement("div");
    empty.className = "repo-empty";
    empty.textContent = "没有匹配的仓库";
    list.append(empty);
  } else
    matches.slice(0, 100).forEach((r) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "repo-option";
      option.setAttribute("role", "option");
      const name = document.createElement("span");
      name.className = "repo-option-name";
      name.textContent = r.full_name;
      const meta = document.createElement("small");
      meta.textContent = (r.private ? "私有" : "公开") + " · " + (r.default_branch || "main");
      option.append(name, meta);
      option.addEventListener("mousedown", (e) => e.preventDefault());
      option.addEventListener("click", () => selectRepo(r));
      list.append(option);
    });
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
  activeRepoIndex = -1;
}
async function loadRepositories({ restoreSelection = false } = {}) {
  const owner = $("ghOwner").value.trim(),
    token = $("ghToken").value.trim(),
    seq = ownerValidationSeq;
  if (!owner) return;
  const button = $("loadReposBtn");
  button.disabled = true;
  button.textContent = "加载中…";
  setFieldStatus("repoStatus", token ? "正在加载 Owner 可访问的仓库…" : "正在加载公开仓库…");
  try {
    const result = await browser.runtime.sendMessage({
      action: "GITHUB_LIST_REPOS",
      payload: { token, owner },
    });
    if (seq !== ownerValidationSeq) return;
    if (!result?.success) throw new Error(result?.error || "仓库列表读取失败");
    availableRepos = result.repos || [];
    ownerValid = true;
    setFieldStatus("ownerStatus", "✓ Owner 有效：" + owner);
    setFieldStatus(
      "repoStatus",
      "已加载 " +
        availableRepos.length +
        (token ? " 个可访问仓库" : " 个公开仓库") +
        "；可输入关键字过滤"
    );
    updateDependencyState();
    if (restoreSelection) {
      closeRepoOptions();
      const savedRepo = $("ghRepo").value.trim();
      if (savedRepo) {
        const match = availableRepos.find(
          (r) =>
            r.name.toLowerCase() === savedRepo.toLowerCase() ||
            r.full_name.toLowerCase() === savedRepo.toLowerCase()
        );
        if (match)
          await validateRepo(match.name, $("ghBranch").value.trim() || match.default_branch);
        else {
          $("ghRepo").value = "";
          $("ghBranch").value = "";
          setFieldStatus("repoStatus", "已保存的仓库不在当前可访问列表中，请重新选择", true);
        }
      }
    } else renderRepoOptions($("ghRepo").value);
  } catch (error) {
    if (seq === ownerValidationSeq) {
      ownerValid = false;
      availableRepos = [];
      setFieldStatus("ownerStatus", error.message, true);
      setFieldStatus("repoStatus", "Owner 无效或仓库列表无法访问", true);
      updateDependencyState();
    }
  } finally {
    if (seq === ownerValidationSeq) {
      button.disabled = !ownerValid;
      button.textContent = "重新加载";
    }
  }
}
function scheduleOwnerLoad() {
  clearTimeout(ownerLoadTimer);
  const owner = $("ghOwner").value.trim();
  ownerValidationSeq++;
  repoValidationSeq++;
  ownerValid = false;
  clearRepoState();
  if (!owner) {
    setFieldStatus("ownerStatus", "请输入 Owner");
    updateDependencyState();
    return;
  }
  setFieldStatus("ownerStatus", "Owner 已变化，正在准备加载仓库…");
  ownerLoadTimer = setTimeout(loadRepositories, 450);
}
async function validateRepo(repoName, defaultBranch = "") {
  const seq = ++repoValidationSeq,
    owner = $("ghOwner").value.trim(),
    token = $("ghToken").value.trim();
  repoValid = false;
  updateDependencyState();
  if (!ownerValid || !repoName) return false;
  setFieldStatus("repoStatus", "正在验证仓库…");
  const r = await browser.runtime.sendMessage({
    action: "GITHUB_VALIDATE_REPO",
    payload: { owner, repo: repoName, token },
  });
  if (seq !== repoValidationSeq) return false;
  if (!r?.success) {
    setFieldStatus("repoStatus", r?.error || "仓库验证失败", true);
    return false;
  }
  repoValid = true;
  $("ghRepo").value = r.repo.name;
  $("ghBranch").value = defaultBranch || r.repo.default_branch || "";
  setFieldStatus("repoStatus", "✓ 已选择：" + r.repo.full_name);
  setFieldStatus("branchStatus", "正在加载分支…");
  updateDependencyState();
  const branches = await browser.runtime.sendMessage({
    action: "GITHUB_LIST_BRANCHES",
    payload: { owner, repo: r.repo.name, token },
  });
  if (seq !== repoValidationSeq) return false;
  if (!branches?.success) {
    setFieldStatus("branchStatus", branches?.error || "分支加载失败", true);
    return true;
  }
  const data = $("branchOptions");
  data.replaceChildren();
  branches.branches.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    data.append(option);
  });
  setFieldStatus(
    "branchStatus",
    "✓ 已加载 " + branches.branches.length + " 个分支；输入关键字可筛选"
  );
  return true;
}
function selectRepo(repo) {
  $("ghRepo").value = repo.name;
  closeRepoOptions();
  validateRepo(repo.name, repo.default_branch);
}
function initRepoPicker() {
  const input = $("ghRepo"),
    button = $("loadReposBtn"),
    list = $("repoOptions");
  if (!input || !button || !list) return;
  button.addEventListener("click", loadRepositories);
  input.addEventListener("focus", () => {
    if (ownerValid) renderRepoOptions(input.value);
  });
  input.addEventListener("input", () => {
    repoValid = false;
    repoValidationSeq++;
    $("ghBranch").value = "";
    $("branchOptions").replaceChildren();
    updateDependencyState();
    setFieldStatus("repoStatus", "选择列表中的仓库，自动加载分支");
    if (ownerValid) renderRepoOptions(input.value);
  });
  input.addEventListener("keydown", (event) => {
    const options = Array.from(list.querySelectorAll(".repo-option"));
    if (event.key === "ArrowDown" && options.length) {
      event.preventDefault();
      activeRepoIndex = Math.min(activeRepoIndex + 1, options.length - 1);
      options.forEach((el, i) => el.classList.toggle("active", i === activeRepoIndex));
    } else if (event.key === "ArrowUp" && options.length) {
      event.preventDefault();
      activeRepoIndex = Math.max(activeRepoIndex - 1, 0);
      options.forEach((el, i) => el.classList.toggle("active", i === activeRepoIndex));
    } else if (event.key === "Enter" && activeRepoIndex >= 0 && options[activeRepoIndex]) {
      event.preventDefault();
      options[activeRepoIndex].click();
    } else if (event.key === "Escape") closeRepoOptions();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".repo-picker")) closeRepoOptions();
  });
  $("ghOwner").addEventListener("input", scheduleOwnerLoad);
  $("ghToken").addEventListener("input", () => {
    scheduleOwnerLoad();
  });
}

function checkedItems() {
  return Array.from(document.querySelectorAll("#fileList input:checked")).map((x) => ({
    path: x.value,
    sha: x.dataset.sha || "",
  }));
}
function renderFiles(files, selected = []) {
  const root = $("fileList");
  root.textContent = "";
  if (!files.length) {
    root.innerHTML = '<p class="hint">仓库中没有文件</p>';
    return;
  }
  files.forEach((f, i) => {
    const row = document.createElement("div");
    row.className = "file-item";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = f.path;
    cb.dataset.sha = f.sha || "";
    cb.id = "file_" + i;
    cb.checked = selected.includes(f.path);
    const label = document.createElement("label");
    label.htmlFor = cb.id;
    label.textContent = f.path;
    label.title = f.path;
    const size = document.createElement("span");
    size.className = "file-size";
    size.textContent = formatBytes(f.size || 0);
    row.append(cb, label, size);
    root.append(row);
  });
}
async function getConfig() {
  const config = {
    token: $("ghToken").value.trim(),
    owner: $("ghOwner").value.trim(),
    repo: $("ghRepo").value.trim(),
    branch: $("ghBranch").value.trim() || "main",
  };
  if (!config.owner || !config.repo) {
    setStatus("请填写 Owner 和 Repo", true);
    return null;
  }
  if (!ownerValid || !repoValid) {
    setStatus("请先选择有效 Owner 和仓库", true);
    return null;
  }
  return config;
}
document.addEventListener("DOMContentLoaded", async () => {
  const d = await browser.storage.local.get([
    "ghToken",
    "ghOwner",
    "ghRepo",
    "ghBranch",
    "cachedFiles",
    "selectedFiles",
    "exportPath",
  ]);
  for (const k of ["ghToken", "ghOwner", "ghRepo", "ghBranch", "exportPath"])
    if (d[k]) $(k).value = d[k];
  initRepoPicker();
  updateDependencyState();
  if (d.ghOwner) {
    loadRepositories({ restoreSelection: true });
  }
  if (!d.ghToken) $("configSection").open = true;
  if (d.cachedFiles) renderFiles(d.cachedFiles, d.selectedFiles || []);
  $("exportPath").addEventListener("input", (e) =>
    browser.storage.local.set({ exportPath: e.target.value })
  );
  await refreshApiState();
});
$("saveConfigBtn").addEventListener("click", async () => {
  if (!ownerValid || !repoValid) return setStatus("请先选择有效 Owner 和仓库", true);
  const c = {
    ghToken: $("ghToken").value.trim(),
    ghOwner: $("ghOwner").value.trim(),
    ghRepo: $("ghRepo").value.trim(),
    ghBranch: $("ghBranch").value.trim() || "main",
  };
  await browser.storage.local.set(c);
  setStatus("GitHub 配置已保存");
});
$("loadFilesBtn").addEventListener("click", async () => {
  const c = await getConfig();
  if (!c) return;
  setStatus("正在读取仓库文件…");
  const r = await browser.runtime.sendMessage({ action: "GITHUB_GET_TREE", payload: c });
  if (!r.success) return setStatus(r.error, true);
  const selected = checkedItems().map((x) => x.path);
  renderFiles(r.files, selected);
  await browser.storage.local.set({ cachedFiles: r.files, selectedFiles: selected });
  setStatus("已加载 " + r.files.length + " 个文件");
});
async function fetchStitchData() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || !isStitchUrl(tab.url)) {
    setStatus("当前标签页不是 Stitch", true);
    return null;
  }
  await browser.scripting
    .executeScript({ target: { tabId: tab.id }, files: ["/content.js"] })
    .catch(() => {});
  const r = await browser.tabs.sendMessage(tab.id, { action: "EXTRACT_FROM_STITCH" });
  if (!r || !r.success) {
    setStatus(r?.error || "提取失败", true);
    return null;
  }
  return r;
}
$("exportToGithubBtn").addEventListener("click", async () => {
  const c = await getConfig();
  if (!c) return;
  const d = await fetchStitchData();
  if (!d) return;
  const path = $("exportPath").value.trim() || "stitch-exports/" + d.suggestedFilename;
  setStatus("正在推送…");
  const r = await browser.runtime.sendMessage({
    action: "GITHUB_PUSH_FILE",
    payload: { ...c, path, content: d.content, message: "Add Stitch design: " + path },
  });
  setStatus(r.success ? "已推送：" + path : r.error, !r.success);
});
$("exportToLocalBtn").addEventListener("click", async () => {
  const d = await fetchStitchData();
  if (!d) return;
  const path = $("exportPath").value.trim();
  const filename = path ? path.split("/").pop() : d.suggestedFilename;
  const r = await browser.runtime.sendMessage({
    action: "SAVE_TO_LOCAL",
    payload: { filename, content: d.content },
  });
  setStatus(r.success ? "已启动下载：" + filename : r.error, !r.success);
});

let apiState = {};

async function refreshApiState() {
  const r = await browser.runtime.sendMessage({ action: "API_GET_STATE" });
  if (!r || !r.success) return;
  apiState = r;
  $("authStatus").textContent =
    (r.hasApiKey ? "API Key 已保存" : "尚未配置 API Key") +
    (r.projectId ? " · Project ID 已保存" : " · 尚未配置 Project ID");
  if (r.projectId && !$("projectIdInput").value) {
    $("projectIdInput").value = r.projectId;
  }
  // Never read the saved secret back into the page. The placeholder communicates
  // that a key exists while allowing the user to enter a replacement key.
  $("apiKeyInput").placeholder = r.hasApiKey
    ? "API Key 已保存；输入新 Key 可替换"
    : "输入 Google Stitch API Key";
}

function isHttpsUrl(value) {
  return typeof value === "string" && value.startsWith("https://");
}

function renderReferenceDocs(docs) {
  const container = $("referenceDocsList");
  container.replaceChildren();
  $("referenceDocsCount").textContent = docs.length + " 项";
  if (!docs.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "项目中暂未查询到设计参考文本节点";
    container.append(empty);
    return;
  }
  for (const doc of docs) {
    const card = document.createElement("article");
    card.className = "reference-doc-card";
    const title = document.createElement("div");
    title.className = "reference-doc-title";
    title.textContent = doc.title || "设计参考资料";
    const meta = document.createElement("div");
    meta.className = "reference-doc-meta";
    meta.textContent = (doc.type || "TEXT_INSTANCE") + (doc.id ? " · ID: " + doc.id : "");
    card.append(title, meta);
    if (doc.content) {
      const preview = document.createElement("div");
      preview.className = "reference-doc-preview";
      preview.textContent = doc.content.slice(0, 700);
      card.append(preview);
    }
    container.append(card);
  }
}

function renderProjectScreens(screens) {
  const container = $("screensList");
  container.replaceChildren();
  if (!screens.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "当前项目暂未查询到 Screens。若刚上传成功，可稍后刷新；Stitch 后端列表可能存在同步延迟。";
    container.append(empty);
    return;
  }
  for (const screen of screens) {
    const card = document.createElement("article");
    card.className = "screen-card";
    const previewUrl = screen.screenshotUrl || "";
    if (isHttpsUrl(previewUrl)) {
      const image = document.createElement("img");
      image.className = "screen-preview";
      image.src = previewUrl;
      image.alt = screen.title || "Screen preview";
      image.loading = "lazy";
      card.append(image);
    }
    const info = document.createElement("div");
    info.className = "screen-info";
    const title = document.createElement("div");
    title.className = "screen-title";
    title.textContent = screen.title || "未命名 Screen";
    const meta = document.createElement("div");
    meta.className = "screen-meta";
    meta.textContent =
      (screen.deviceType ? screen.deviceType + " · " : "") +
      "Screen ID: " + (screen.screenId || "未知");
    info.append(title, meta);
    const links = document.createElement("div");
    links.className = "screen-links";
    const projectLink = document.createElement("a");
    projectLink.href = "https://stitch.withgoogle.com/";
    projectLink.target = "_blank";
    projectLink.rel = "noopener noreferrer";
    projectLink.textContent = "打开 Stitch";
    links.append(projectLink);
    if (isHttpsUrl(previewUrl)) {
      const previewLink = document.createElement("a");
      previewLink.href = previewUrl;
      previewLink.target = "_blank";
      previewLink.rel = "noopener noreferrer";
      previewLink.textContent = "查看预览图";
      links.append(previewLink);
    }
    if (isHttpsUrl(screen.htmlUrl || "")) {
      const htmlLink = document.createElement("a");
      htmlLink.href = screen.htmlUrl;
      htmlLink.target = "_blank";
      htmlLink.rel = "noopener noreferrer";
      htmlLink.textContent = "查看 HTML";
      links.append(htmlLink);
    }
    info.append(links);
    card.append(info);
    container.append(card);
  }
}

async function refreshProjectScreens() {
  const projectId = $("projectIdInput").value.trim() || apiState.projectId || "";
  if (!projectId) {
    $("screensStatus").textContent = "请先填写并保存 Stitch Project ID";
    return;
  }
  const button = $("refreshScreensBtn");
  button.disabled = true;
  button.textContent = "读取中…";
  $("screensStatus").textContent = "正在读取 Stitch 项目屏幕列表…";
  try {
    const result = await browser.runtime.sendMessage({
      action: "API_LIST_SCREENS",
      payload: { projectId },
    });
    if (!result || !result.success) throw new Error(result?.error || "读取 Screens 失败");
    renderProjectScreens(result.screens || []);
    renderReferenceDocs(result.referenceDocs || []);
    $("screensStatus").textContent =
      "项目 " + projectId + " · " + (result.referenceDocs || []).length + " 份设计参考资料 · " + (result.screens || []).length + " 个 Screens";
    apiLog("已刷新项目屏幕列表，共 " + (result.screens || []).length + " 个");
  } catch (error) {
    $("screensStatus").textContent = "读取失败：" + (error.message || String(error));
    apiLog("读取 Stitch Screens 失败：" + (error.message || String(error)));
  } finally {
    button.disabled = false;
    button.textContent = "刷新列表";
  }
}

function apiLog(message) {
  $("apiLog").textContent =
    "[" + new Date().toLocaleTimeString() + "] " + message + "\n" + $("apiLog").textContent;
}

$("saveApiBtn").addEventListener("click", async () => {
  const r = await browser.runtime.sendMessage({
    action: "API_SAVE_CONFIG",
    payload: {
      apiKey: $("apiKeyInput").value.trim(),
      projectId: $("projectIdInput").value.trim(),
    },
  });
  if (!r || !r.success) return apiLog("API 配置保存失败");
  // Keep the just-entered value in the password field (masked by the browser).
  // On a later popup opening, only the saved-state placeholder is shown.
  $("apiKeyInput").placeholder = r.hasApiKey
    ? "API Key 已保存；输入新 Key 可替换"
    : "输入 Google Stitch API Key";
  apiLog("API 配置已保存；当前输入保持掩码显示");
  await refreshApiState();
});

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function textDocumentToHtml(text, title) {
  return (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escapeHtml(title) +
    "</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#202124;line-height:1.6}main{max-width:960px;margin:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.7 ui-monospace,Consolas,monospace}</style></head><body><main><h1>" +
    escapeHtml(title) +
    "</h1><pre>" +
    escapeHtml(text) +
    "</pre></main></body></html>"
  );
}

function normalizeUploadFile(fileName, mimeType, arrayBuffer, title) {
  const lower = fileName.toLowerCase();
  if (/\.(md|markdown|txt|json)$/i.test(lower)) {
    const text = new TextDecoder("utf-8").decode(arrayBuffer);
    const html = textDocumentToHtml(text, title || fileName);
    return {
      fileName: fileName.replace(/\.(md|markdown|txt|json)$/i, ".html"),
      title: title || fileName,
      mimeType: "text/html",
      arrayBuffer: new TextEncoder().encode(html).buffer,
    };
  }
  if (!/\.(html?|png|jpe?g|webp)$/i.test(lower)) {
    throw new Error("不支持的文件类型：" + fileName);
  }
  return {
    fileName,
    title: title || fileName,
    mimeType: mimeType || (/\.(html?)$/i.test(lower) ? "text/html" : "application/octet-stream"),
    arrayBuffer,
  };
}

function base64ToArrayBuffer(base64) {
  const binary = atob(String(base64 || "").replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function uploadDesignContextFiles(files, sourceLabel) {
  if (!files.length) return apiLog("没有可导入的设计参考资料");
  if (!apiState.hasApiKey) return apiLog("请先填写并保存 Stitch API Key");
  const projectId = $("projectIdInput").value.trim() || apiState.projectId;
  if (!projectId) return apiLog("请先填写 Stitch Project ID");
  apiLog("开始将 " + files.length + " 份资料作为设计上下文导入项目…");
  const result = await browser.runtime.sendMessage({
    action: "API_UPLOAD_DESIGN_CONTEXT",
    payload: { projectId, files },
  });
  for (const item of result.results || []) {
    apiLog(
      (item.status === "success" ? "设计上下文已导入 " : "设计上下文导入失败 ") +
      item.fileName +
      (item.instanceId ? " · 文本节点 ID: " + item.instanceId : "") +
      (item.error ? " · " + item.error : "")
    );
  }
  if (!result.success) {
    apiLog(sourceLabel + "设计上下文未全部导入" + (result.error ? " · " + result.error : ""));
  } else {
    apiLog(sourceLabel + "设计上下文导入完成；资料作为画布文本节点保存，不会创建 HTML Screen");
  }
  await refreshProjectScreens();
}

function getDefaultUploadType(fileName) {
  const name = String(fileName || "").toLowerCase();
  if (/\\.(md|markdown|txt|json)$/.test(name)) return "context";
  if (/\\.(html?|png|jpe?g|webp)$/.test(name)) return "screen";
  return "unsupported";
}

async function uploadFilesByExtension(files, sourceLabel) {
  if (!files.length) return apiLog("没有选择文件");
  const contextFiles = [];
  const screenFiles = [];
  const unsupported = [];

  for (const file of files) {
    const type = getDefaultUploadType(file.fileName);
    if (type === "context") {
      contextFiles.push({
        fileName: file.fileName,
        base64Content: arrayBufferToBase64(file.arrayBuffer),
      });
    } else if (type === "screen") {
      try {
        screenFiles.push(
          normalizeUploadFile(file.fileName, file.mimeType || "", file.arrayBuffer, file.title || file.fileName)
        );
      } catch (error) {
        unsupported.push(file.fileName + "（" + error.message + "）");
      }
    } else {
      unsupported.push(file.fileName);
    }
  }

  apiLog(sourceLabel + "自动识别：设计上下文 " + contextFiles.length + " 份，Screen " + screenFiles.length + " 个，跳过 " + unsupported.length + " 个");
  if (unsupported.length) apiLog("未识别/暂不支持的文件已跳过：" + unsupported.join("、"));

  if (contextFiles.length) await uploadDesignContextFiles(contextFiles, sourceLabel);
  if (screenFiles.length) await uploadPreparedFiles(screenFiles, sourceLabel);
  if (!contextFiles.length && !screenFiles.length) apiLog("没有可自动上传的受支持文件");
}

async function uploadPreparedFiles(files, sourceLabel) {
  if (!files.length) return apiLog("没有选择文件");
  if (!apiState.hasApiKey) return apiLog("请先填写并保存 Stitch API Key");
  const projectId = $("projectIdInput").value.trim() || apiState.projectId;
  if (!projectId) return apiLog("请先填写 Stitch Project ID");
  apiLog("开始上传 " + files.length + " 个文件到「随手记 App」…");
  const r = await browser.runtime.sendMessage({
    action: "API_UPLOAD_FILES",
    payload: { projectId, files },
  });
  for (const item of r.results || []) {
    apiLog(
      (item.status === "success" ? "成功 " : "失败 ") +
      item.fileName +
      (item.screenId ? " · Screen ID: " + item.screenId : "") +
      (item.error ? " · " + item.error : "")
    );
  }
  if (!r.success) apiLog(sourceLabel + "上传未全部成功");
  else apiLog(sourceLabel + "上传完成");
  await refreshApiState();
  if (r.success) await refreshProjectScreens();
}

$("apiUploadGithubAutoBtn").addEventListener("click", async () => {
  try {
    const config = await getConfig();
    if (!config) return;
    const selected = checkedItems();
    if (!selected.length) return apiLog("请先在 GitHub 文件列表中勾选要上传的文件");
    const files = [];
    for (let i = 0; i < selected.length; i++) {
      apiLog("从 GitHub 读取 " + (i + 1) + "/" + selected.length + "：" + selected[i].path);
      const result = await browser.runtime.sendMessage({
        action: "GITHUB_GET_FILE",
        payload: { ...config, ...selected[i] },
      });
      if (!result || !result.success) {
        throw new Error(result?.error || "读取失败：" + selected[i].path);
      }
      files.push({
        fileName: result.name || selected[i].path.split("/").pop(),
        title: selected[i].path,
        mimeType: "",
        arrayBuffer: base64ToArrayBuffer(result.base64Content),
      });
    }
    await uploadFilesByExtension(files, "GitHub 文件");
  } catch (error) {
    apiLog("GitHub 自动上传失败：" + (error.message || String(error)));
  }
});

$("apiUploadGithubBtn").addEventListener("click", async () => {
  try {
    const config = await getConfig();
    if (!config) return;
    const selected = checkedItems();
    if (!selected.length) return apiLog("请先在 GitHub 文件列表中勾选要上传的资料");
    const files = [];
    for (let i = 0; i < selected.length; i++) {
      apiLog("从 GitHub 读取 " + (i + 1) + "/" + selected.length + "：" + selected[i].path);
      const result = await browser.runtime.sendMessage({
        action: "GITHUB_GET_FILE",
        payload: { ...config, ...selected[i] },
      });
      if (!result || !result.success) {
        throw new Error(result && result.error ? result.error : "读取失败：" + selected[i].path);
      }
      const buffer = base64ToArrayBuffer(result.base64Content);
      files.push(
        normalizeUploadFile(
          result.name || selected[i].path.split("/").pop(),
          "",
          buffer,
          selected[i].path
        )
      );
    }
    await uploadPreparedFiles(files, "GitHub 资料");
  } catch (error) {
    apiLog("GitHub 上传失败：" + (error.message || String(error)));
  }
});

function readLocalUploadFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(normalizeUploadFile(file.name, file.type, reader.result, file.name));
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

$("apiUploadGithubContextBtn").addEventListener("click", async () => {
  try {
    const config = await getConfig();
    if (!config) return;
    const selected = checkedItems();
    if (!selected.length) return apiLog("请先在 GitHub 文件列表中勾选 Markdown / TXT / JSON 资料");
    const eligible = selected.filter((item) => /\.(md|markdown|txt|json)$/i.test(item.path));
    const skipped = selected.filter((item) => !/\.(md|markdown|txt|json)$/i.test(item.path));
    if (skipped.length) apiLog("以下非文本文档已跳过：" + skipped.map((item) => item.path).join("、"));
    if (!eligible.length) return apiLog("所选文件中没有 MD / TXT / JSON 资料");
    const files = [];
    for (let i = 0; i < eligible.length; i++) {
      apiLog("读取设计参考资料 " + (i + 1) + "/" + eligible.length + "：" + eligible[i].path);
      const file = await browser.runtime.sendMessage({
        action: "GITHUB_GET_FILE",
        payload: { ...config, ...eligible[i] },
      });
      if (!file || !file.success) throw new Error(file?.error || "读取失败：" + eligible[i].path);
      files.push({
        fileName: eligible[i].path,
        base64Content: file.base64Content,
      });
    }
    await uploadDesignContextFiles(files, "GitHub 资料");
  } catch (error) {
    apiLog("GitHub 设计上下文导入失败：" + (error.message || String(error)));
  }
});

$("uploadLocalDesignContextBtn").addEventListener("click", async () => {
  try {
    const selected = Array.from($("designContextFileInput").files);
    if (!selected.length) return apiLog("请先选择本地 MD / TXT / JSON 资料");
    const files = await Promise.all(selected.map(async (file) => ({
      fileName: file.name,
      base64Content: arrayBufferToBase64(await file.arrayBuffer()),
    })));
    await uploadDesignContextFiles(files, "本地资料");
  } catch (error) {
    apiLog("本地设计上下文导入失败：" + (error.message || String(error)));
  }
});

$("apiUploadAutoBtn").addEventListener("click", async () => {
  try {
    const selected = Array.from($("apiFileInput").files);
    if (!selected.length) return apiLog("请先选择本地文件");
    const files = await Promise.all(selected.map(async (file) => ({
      fileName: file.name,
      title: file.name,
      mimeType: file.type,
      arrayBuffer: await file.arrayBuffer(),
    })));
    await uploadFilesByExtension(files, "本地文件");
  } catch (error) {
    apiLog("本地文件自动上传失败：" + (error.message || String(error)));
  }
});

$("apiUploadBtn").addEventListener("click", async () => {
  try {
    const selected = Array.from($("apiFileInput").files);
    if (!selected.length) return apiLog("请先选择本地文件");
    const files = await Promise.all(selected.map(readLocalUploadFile));
    await uploadPreparedFiles(files, "本地文件");
  } catch (error) {
    apiLog("本地文件上传失败：" + (error.message || String(error)));
  }
});

$("refreshScreensBtn").addEventListener("click", refreshProjectScreens);
document.addEventListener("DOMContentLoaded", async () => {
  await refreshApiState();
  if (apiState.hasApiKey && apiState.projectId) {
    await refreshProjectScreens();
  }
});
