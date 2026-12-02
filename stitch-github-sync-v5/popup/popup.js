const $ = (id) => document.getElementById(id);
const statusEl = $("statusBar");
function setStatus(msg, error = false) {
  statusEl.textContent = msg;
  statusEl.className = error ? "status error" : "status";
}
function isStitchUrl(url) {
  return Boolean(url && url.startsWith("https://stitch.google.com/"));
}
function withTimeout(p, ms, msg) {
  return Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error(msg)), ms))]);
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
$("sendToStitchBtn").addEventListener("click", async () => {
  const button = $("sendToStitchBtn");
  if (button.disabled) return;
  button.disabled = true;
  try {
    setStatus("正在检查 GitHub 配置…");
    const c = await getConfig();
    if (!c) return;
    const items = checkedItems();
    if (!items.length) {
      setStatus("请先勾选要注入的文件", true);
      return;
    }
    setStatus("正在查找当前 Stitch 标签页…");
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab || !isStitchUrl(tab.url)) {
      setStatus("请先切换到 https://stitch.google.com/ 的页面，再点击注入", true);
      return;
    }
    const files = [];
    for (let i = 0; i < items.length; i++) {
      setStatus("正在下载文件 " + (i + 1) + "/" + items.length + "：" + items[i].path);
      const r = await withTimeout(
        browser.runtime.sendMessage({ action: "GITHUB_GET_FILE", payload: { ...c, ...items[i] } }),
        60000,
        "下载超时：" + items[i].path
      );
      if (!r?.success) throw new Error(r?.error || "下载失败：" + items[i].path);
      files.push(r);
    }
    setStatus("正在连接 Stitch 页面…");
    const message = { action: "INJECT_FILES_TO_STITCH", files };
    let result;
    try {
      result = await withTimeout(
        browser.tabs.sendMessage(tab.id, message),
        20000,
        "Stitch 页面响应超时"
      );
    } catch (firstError) {
      setStatus("正在初始化 Stitch 页面脚本…");
      await browser.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      result = await withTimeout(
        browser.tabs.sendMessage(tab.id, message),
        20000,
        "Stitch 页面脚本已加载，但仍未响应"
      );
    }
    if (!result?.success) throw new Error(result?.error || "Stitch 页面未能接收文件");
    setStatus("已发送 " + files.length + " 个文件：" + result.info);
  } catch (e) {
    setStatus("注入失败：" + (e?.message || String(e)), true);
  } finally {
    button.disabled = false;
  }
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
    (r.hasCapturedAuthorization ? "已捕获会话认证" : "未捕获 Authorization") +
    (r.hasApiKey ? " · API Key 已捕获" : "") +
    ". 凭证不会显示在界面中。";
  $("endpointInput").value = $("apiMode").value === "graphql" ? r.graphqlEndpoint : r.apiEndpoint;
}
$("apiMode").addEventListener("change", () => {
  $("endpointInput").value =
    $("apiMode").value === "graphql" ? apiState.graphqlEndpoint || "" : apiState.apiEndpoint || "";
});
$("saveApiBtn").addEventListener("click", async () => {
  const r = await browser.runtime.sendMessage({
    action: "API_SAVE_CONFIG",
    payload: {
      mode: $("apiMode").value,
      endpoint: $("endpointInput").value.trim(),
      authorization: $("tokenInput").value,
      projectId: $("projectIdInput").value.trim(),
    },
  });
  if (r.success) {
    $("tokenInput").value = "";
    apiLog("API 配置已保存（手动凭证不会回显）");
    await refreshApiState();
  } else apiLog("保存失败");
});
function apiLog(msg) {
  $("apiLog").textContent =
    "[" + new Date().toLocaleTimeString() + "] " + msg + "\n" + $("apiLog").textContent;
}
function readApiFile(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () =>
      resolve({
        fileName: file.name,
        mimeType:
          file.type ||
          (/\.(md|markdown|txt)$/i.test(file.name) ? "text/markdown" : "application/octet-stream"),
        arrayBuffer: fr.result,
      });
    fr.onerror = () => reject(fr.error);
    fr.readAsArrayBuffer(file);
  });
}
$("apiUploadBtn").addEventListener("click", async () => {
  const selected = Array.from($("apiFileInput").files);
  if (!selected.length) return apiLog("请先选择文件");
  const mode = $("apiMode").value,
    endpoint = $("endpointInput").value.trim(),
    projectId = $("projectIdInput").value.trim();
  try {
    apiLog("读取 " + selected.length + " 个文件…");
    const files = await Promise.all(selected.map(readApiFile));
    const total = files.reduce((n, f) => n + f.arrayBuffer.byteLength, 0);
    if (mode === "graphql" && total > 12 * 1024 * 1024)
      return apiLog("GraphQL Base64 模式文件总量超过 12 MB，请改用 REST");
    apiLog("开始逐个上传（" + (total / 1048576).toFixed(2) + " MB）…");
    const r = await browser.runtime.sendMessage({
      action: "API_UPLOAD_FILES",
      payload: { mode, endpoint, projectId, files },
    });
    for (const item of r.results || [])
      apiLog(
        (item.status === "success" ? "成功 " : "失败 ") +
          item.fileName +
          (item.error ? ": " + item.error : "")
      );
    await refreshApiState();
  } catch (e) {
    apiLog("执行失败：" + e.message);
  }
});
