/* UI localization: browser language by default, with a persistent manual override. */
let selectedUiLanguage = "auto";
let currentUiLanguage = (navigator.languages?.[0] || navigator.language || "en").toLowerCase().startsWith("zh") ? "zh" : "en";
const I18N = {
  "项目资料与界面设计双向同步工作台": "Two-way workspace for project files and UI designs",
  "⚙ 配置": "⚙ Settings",
  "界面语言": "Interface language",
  "跟随浏览器": "Follow browser",
  "简体中文": "简体中文",
  "GitHub 连接配置": "GitHub connection",
  "Stitch 连接配置": "Stitch connection",
  "隐藏执行日志": "Hide activity log",
  "显示执行日志": "Show activity log",
  "等待操作…": "Waiting for an action…",
  "Owner / 组织（输入后自动加载仓库）": "Owner / Organization (loads repositories automatically)",
  "Owner 变化时自动加载仓库列表": "Repository list loads when Owner changes",
  "Personal Access Token（可选；为空时只加载公开仓库）": "Personal Access Token (optional; public repositories only if empty)",
  "填写后可加载有权限访问的仓库": "Load repositories you have permission to access",
  "仓库（Owner 加载后启用）": "Repository (available after loading Owner)",
  "加载仓库": "Load repositories",
  "请先验证 Owner": "Validate the Owner first",
  "分支（选择仓库后自动加载）": "Branch (loads automatically after selecting a repository)",
  "请先验证仓库": "Validate the repository first",
  "保存 GitHub 配置": "Save GitHub settings",
  "正在读取 API 配置…": "Reading API settings…",
  "输入 Google Stitch API Key": "Enter Google Stitch API Key",
  "Stitch Project ID": "Stitch Project ID",
  "可从 Stitch 项目页自动获取，也可手动输入": "Auto-detect from a Stitch project page or enter manually",
  "保存 Stitch 配置": "Save Stitch settings",
  "GitHub 文件导入 Stitch": "Import GitHub files to Stitch",
  "刷新文件": "Refresh files",
  "1. GitHub 仓库文件": "1. GitHub repository files",
  "选择仓库中的资料，加入待上传清单；支持 Markdown、文本、JSON、HTML 和图片。": "Select repository files to add to the upload queue. Markdown, text, JSON, HTML, and images are supported.",
  "请先配置 GitHub 并刷新文件列表": "Configure GitHub and refresh the file list first",
  "2. 待上传文件": "2. Files queued for upload",
  "0 个文件": "0 files",
  "勾选 GitHub 文件后，会自动加入列表": "Selected GitHub files are added to this list",
  "上传所选文件到 Stitch": "Upload selected files to Stitch",
  "设计参考资料（画布文本节点）": "Design reference materials (canvas text nodes)",
  "尚未加载": "Not loaded",
  "导入后会显示在这里": "Imported materials will appear here",
  "Markdown、TXT、JSON 等资料作为设计上下文导入；HTML 与图片作为 Screen 上传。文件类型会按扩展名自动识别，也可以在待上传列表中逐项调整。": "Markdown, TXT, and JSON files are imported as design context; HTML and images are uploaded as Screens. File types are detected by extension and can be changed individually in the upload queue.",
  "Stitch 产物导出 GitHub": "Export Stitch assets to GitHub",
  "1. Stitch 项目可导出产物": "1. Exportable Stitch project assets",
  "加载列表": "Load list",
  "刷新列表": "Refresh list",
  "尚未加载项目产物，点击“加载列表”读取": "Project assets have not been loaded. Click “Load list” to retrieve them",
  "全选 / 反选": "Select all / invert",
  " 全选 / 反选": " Select all / invert",
  "0 项": "0 items",
  "请刷新 Stitch 项目产物列表": "Refresh the Stitch project asset list",
  "Screens 可分别导出 HTML 和截图；设计参考资料按文本文件导出。": "Screen HTML and screenshots can be exported separately; design references are exported as text files.",
  "2. GitHub 保存位置": "2. GitHub destination",
  "目标目录": "Destination folder",
  "所选产物会按类型生成文件名并保存到此目录；留空时使用 stitch-exports。": "Selected assets are named by type and saved here. Defaults to stitch-exports if left empty.",
  "导出所选产物到 GitHub": "Export selected assets to GitHub",
  "执行日志": "Activity log",
  "同步操作记录": "Sync activity",
  "关闭": "Close",
  "关闭 GitHub 连接配置": "Close GitHub connection settings",
  "关闭 Stitch 连接配置": "Close Stitch connection settings",
  "GitHub 用户名或组织名": "GitHub username or organization",
  "输入仓库名或关键字": "Enter repository name or keyword",
  "选择或输入分支": "Select or enter a branch",
  "同步方向": "Sync direction",
  "当前页面不是 Stitch 项目页面，请打开 Stitch 项目页面，或手动输入 Project ID": "This tab is not a Stitch project page. Open a Stitch project page or enter the Project ID manually",
  "未检测到 Stitch 项目 ID，请打开具体项目页面，或手动输入 Project ID": "Stitch Project ID not detected. Open a specific project page or enter the Project ID manually",
  "API Key 已保存": "API Key saved",
  "尚未配置 API Key": "API Key not configured",
  " · 已从当前 Stitch 页面获取 Project ID": " · Project ID detected from the current Stitch page",
  "等待加载仓库列表": "Waiting to load repository list",
  "选择仓库后自动加载分支": "Branches load automatically after selecting a repository",
  "没有匹配的仓库": "No matching repositories",
  "私有": "Private",
  "公开": "Public",
  "加载中…": "Loading…",
  "正在加载 Owner 可访问的仓库…": "Loading repositories accessible to this Owner…",
  "正在加载公开仓库…": "Loading public repositories…",
  "仓库列表读取失败": "Failed to load repository list",
  " 个可访问仓库": " accessible repositories",
  " 个公开仓库": " public repositories",
  "；可输入关键字过滤": "; enter a keyword to filter",
  "已保存的仓库不在当前可访问列表中，请重新选择": "The saved repository is not in the accessible list. Please select it again",
  "Owner 无效或仓库列表无法访问": "Invalid Owner or repository list is inaccessible",
  "重新加载": "Reload",
  "请输入 Owner": "Enter an Owner",
  "Owner 已变化，正在准备加载仓库…": "Owner changed. Preparing to load repositories…",
  "正在验证仓库…": "Validating repository…",
  "仓库验证失败": "Repository validation failed",
  "正在加载分支…": "Loading branches…",
  "分支加载失败": "Failed to load branches",
  " 个分支；输入关键字可筛选": " branches loaded; enter a keyword to filter",
  "选择列表中的仓库，自动加载分支": "Select a repository from the list to load its branches",
  "已从待上传列表移除：": "Removed from upload queue: ",
  "已加入待上传列表（尚未下载）：": "Added to upload queue (not downloaded yet): ",
  "仓库中没有文件": "No files in this repository",
  "请填写 Owner 和 Repo": "Enter Owner and Repo",
  "请先选择有效 Owner 和仓库": "Select a valid Owner and repository first",
  "显示 GitHub 连接配置": "Show GitHub connection settings",
  "GitHub 配置已保存": "GitHub settings saved",
  "正在读取仓库文件…": "Reading repository files…",
  "当前标签页不是 Stitch": "The current tab is not Stitch",
  "提取失败": "Extraction failed",
  "请先勾选要导出的 Stitch 产物": "Select Stitch assets to export first",
  "导出到 GitHub 需要填写 Personal Access Token": "A Personal Access Token is required to export to GitHub",
  "正在导出…": "Exporting…",
  "下载产物失败：HTTP ": "Failed to download asset: HTTP ",
  "GitHub 写入失败": "Failed to write to GitHub",
  "导出成功：": "Exported successfully: ",
  "导出失败：": "Export failed: ",
  "导出完成：成功 ": "Export complete: ",
  " 项": " items",
  "输入新 Key 可替换已保存的 Key": "Enter a new key to replace the saved key",
  " · Project ID 已保存": " · Project ID saved",
  " · 尚未配置 Project ID": " · Project ID not configured",
  " 项已选": " selected",
  "没有可导出的产物；请检查项目是否包含可下载的 Screens 或文本资料": "No exportable assets. Check whether the project contains downloadable Screens or text materials",
  "选择 ": "Select all assets under ",
  " 下的全部产物": " ",
  "未命名 Screen": "Untitled Screen",
  "设计参考资料": "Design reference materials",
  "项目中暂未查询到设计参考文本节点": "No design reference text nodes found in the project",
  "当前项目暂未查询到 Screens。若刚上传成功，可稍后刷新；Stitch 后端列表可能存在同步延迟。": "No Screens found in this project. If an upload just succeeded, refresh later; the Stitch backend list may be delayed.",
  "未知": "Unknown",
  "打开 Stitch": "Open Stitch",
  "查看预览图": "View preview image",
  "查看 HTML": "View HTML",
  "请先填写并保存 Stitch Project ID": "Enter and save the Stitch Project ID first",
  "读取中…": "Reading…",
  "正在读取 Stitch 项目屏幕列表…": "Reading Stitch project Screens…",
  "读取 Screens 失败": "Failed to read Screens",
  " 个 Screens，": " Screens, ",
  " 份文本资料）": " text materials)",
  "项目 ": "Project ",
  " 个可导出文件（": " exportable files (",
  "读取失败：": "Read failed: ",
  "读取 Stitch 项目产物失败：": "Failed to read Stitch project assets: ",
  "API 配置保存失败": "Failed to save API settings",
  "API 配置已保存；Key 以掩码显示": "API settings saved; key is masked",
  "显示 Stitch 连接配置": "Show Stitch connection settings",
  "不支持的文件类型：": "Unsupported file type: ",
  "没有可导入的设计参考资料": "No design reference materials to import",
  "请先填写并保存 Stitch API Key": "Enter and save the Stitch API Key first",
  "未获取到 Project ID，请打开 Stitch 项目页面，或手动输入 Project ID": "Project ID not found. Open a Stitch project page or enter the Project ID manually",
  "开始将 ": "Starting import of ",
  " 份资料作为设计上下文导入项目…": " files as design context…",
  "设计上下文已导入 ": "Design context imported: ",
  "设计上下文导入失败 ": "Failed to import design context: ",
  " · 文本节点 ID: ": " · Text node ID: ",
  "设计上下文未全部导入": "Not all design context files were imported",
  "设计上下文导入完成；资料作为画布文本节点保存，不会创建 HTML Screen": "Design context import complete. Materials are saved as canvas text nodes; no HTML Screen is created",
  "开始上传 ": "Starting upload of ",
  " 个文件到「随手记 App」…": " files to Stitch…",
  "成功 ": "Success: ",
  "失败 ": "Failed: ",
  "上传未全部成功": "Not all files were uploaded",
  "上传完成": "Upload complete",
  "设计上下文": "Design context",
  "不支持": "Unsupported",
  "请从 GitHub 勾选文件后加入，或从 GitHub 勾选文件": "Select GitHub files to add them here",
  "移除": "Remove",
  "已加入待上传列表；当前共 ": "Added to upload queue; total: ",
  "GitHub 配置无效，无法下载待上传文件": "Invalid GitHub settings. Cannot download queued files",
  "开始从 GitHub 批量读取 ": "Reading files from GitHub: ",
  "下载失败": "Download failed",
  "待上传列表为空": "Upload queue is empty",
  "跳过不支持的文件：": "Skipped unsupported files: ",
  "没有可上传的受支持文件": "No supported files to upload",
  "正在下载并上传…": "Downloading and uploading…",
  "GitHub 文件读取完成，开始上传 Stitch…": "GitHub files retrieved. Starting upload to Stitch…",
  "待上传列表": "Upload queue",
  "下载或上传待处理文件失败，文件仍保留在列表中：": "Failed to download or upload queued files. Files remain in the queue: ",
  "隐藏 ": "Hide ",
  "显示 ": "Show ",
  " 连接配置": " connection settings"
};
function translateUiText(value) {
  if (currentUiLanguage !== "en" || !value) return value;
  if (Object.prototype.hasOwnProperty.call(I18N, value)) return I18N[value];
  const patterns = [
    [/^✓ Owner 有效：(.*)$/, "✓ Valid Owner: $1"],
    [/^✓ 已选择：(.*)$/, "✓ Selected: $1"],
    [/^导出成功：(.*)$/, "Exported successfully: $1"],
    [/^设计上下文已导入 (.*)$/, "Design context imported: $1"],
    [/^设计上下文导入失败 (.*)$/, "Failed to import design context: $1"],
    [/^成功 (.*)$/, "Success: $1"],
    [/^失败 (.*)$/, "Failed: $1"],
    [/^跳过不支持的文件：(.*)$/, "Skipped unsupported files: $1"],
    [/^不支持的文件类型：(.*)。请使用 HTML、PNG、JPG 或 WEBP；Markdown 请先转换为 HTML。$/, "Unsupported file type: $1. Use HTML, PNG, JPG, or WEBP; convert Markdown to HTML first."],
    [/^文件数据格式无效：(.*)$/, "Invalid file data format: $1"],
    [/^未找到文件: (.*)$/, "File not found: $1"],
    [/^文件为空或超过 GitHub Blob API 限制: (.*)$/, "File is empty or exceeds the GitHub Blob API limit: $1"],
    [/^检查目标文件失败: HTTP (\d+)$/, "Failed to check target file: HTTP $1"],
    [/^Stitch MCP 返回了无法识别的数据：(.*)$/, "Unrecognized data returned by Stitch MCP: $1"],
    [/^Stitch (.+) 调用失败$/, "Stitch $1 call failed"],
    [/^读取失败：(.*)$/, "Read failed: $1"],
    [/^读取 Stitch 项目产物失败：(.*)$/, "Failed to read Stitch project assets: $1"],
    [/^导出失败：(.*)$/, "Export failed: $1"],
    [/^下载产物失败：HTTP (\d+)$/, "Failed to download asset: HTTP $1"],
    [/^下载或上传待处理文件失败，文件仍保留在列表中：(.*)$/, "Failed to download or upload queued files. Files remain in the queue: $1"],
    [/^已从待上传列表移除：(.*)$/, "Removed from upload queue: $1"],
    [/^已加入待上传列表（尚未下载）：(.*)$/, "Added to upload queue (not downloaded yet): $1"],
    [/^开始上传 (\d+) 个文件到「随手记 App」…$/, "Starting upload of $1 files to Stitch…"],
    [/^开始将 (\d+) 份资料作为设计上下文导入项目…$/, "Starting import of $1 files as design context…"],
    [/^开始从 GitHub 批量读取 (\d+) 个文件…$/, "Reading $1 files from GitHub…"],
    [/^已加载 (\d+) 个文件$/, "$1 files loaded"],
    [/^(\d+) 个文件$/, "$1 files"],
    [/^(\d+) 项$/, "$1 items"],
    [/^(\d+) \/ (\d+) 项已选$/, "$1 / $2 items selected"],
    [/^(\d+) 项已选$/, "$1 items selected"],
    [/^已加载 (\d+) 个分支；输入关键字可筛选$/, "$1 branches loaded; enter a keyword to filter"],
    [/^项目 (.+) · (\d+) 个可导出文件（(\d+) 个 Screens，(\d+) 份文本资料）$/, "Project $1 · $2 exportable files ($3 Screens, $4 text materials)"],
    [/^项目 (.+) · (\d+) 份设计参考资料 · (\d+) 个 Screens$/, "Project $1 · $2 design reference materials · $3 Screens"],
    [/^导出完成：成功 (\d+) \/ (\d+) 项$/, "Export complete: $1 / $2 items successful"]
  ];
  for (const [pattern, replacement] of patterns) if (pattern.test(value)) return value.replace(pattern, replacement);
  return value;
}
const originalTextNodes = new WeakMap();
const originalAttributes = new WeakMap();
Object.assign(I18N, {
  "。请使用 HTML、PNG、JPG 或 WEBP；Markdown 请先转换为 HTML。":". Use HTML, PNG, JPG, or WEBP; convert Markdown to HTML first.",
  "没有可上传的文件":"No files to upload",
  "没有可注入的文件":"No files to inject",
  "已通过文件选择器注入":"Injected through the file picker",
  "已派发拖拽与粘贴事件；页面是否接受取决于 Stitch 当前界面实现":"Drag-and-drop and paste events dispatched; acceptance depends on the current Stitch UI",
  "未检测到代码。请先在 Stitch 中生成并打开 Code View。":"No code detected. Generate content in Stitch and open Code View first."
});
Object.assign(I18N, {
  "例如 designs/stitch-export":"e.g. designs/stitch-export",
  "✓ Owner 有效：":"✓ Valid Owner: ", 
  "从当前 Stitch 页面获取 Project ID 失败：":"Failed to get Project ID from the current Stitch page: ",
  "✓ 已选择：":"✓ Selected: ",
  "已加载 ":"Loaded ",
  " 个 Screens":" Screens",
  "Screen 截图":"Screen screenshot",
  "项目中暂未查询到设计参考文本节点":"No design reference text nodes found in the project",
  "未找到文件: ":"File not found: ",
  "文件为空或超过 GitHub Blob API 限制: ":"File is empty or exceeds the GitHub Blob API limit: ",
  "检查目标文件失败: HTTP ":"Failed to check target file: HTTP ",
  "文件数据格式无效：":"Invalid file data format: ",
  "不支持的文件类型：":"Unsupported file type: ",
  "Stitch MCP 返回了无法识别的数据：":"Unrecognized data returned by Stitch MCP: ",
  "调用失败":"call failed",
  "请先填写 Owner":"Enter an Owner first",
  "请填写 Owner 和仓库名称":"Enter Owner and repository name",
  "仓库不属于当前 Owner":"Repository does not belong to this Owner",
  "请先填写并保存 Stitch API Key":"Enter and save the Stitch API Key first",
  "请先填写 Stitch Project ID":"Enter the Stitch Project ID first",
  "没有可导入的资料":"No materials to import",
  "设计上下文仅支持 Markdown、TXT、JSON 资料":"Design context supports Markdown, TXT, and JSON only",
  "文件内容为空":"File content is empty",
  "没有可上传的文件":"No files to upload"
});
function translateTextNode(node) {
  if (!originalTextNodes.has(node)) originalTextNodes.set(node, node.nodeValue);
  const original = originalTextNodes.get(node);
  const translated = translateUiText(original);
  if (node.nodeValue !== translated) node.nodeValue = translated;
}
function translateAttribute(el, attr) {
  let values = originalAttributes.get(el);
  if (!values) { values = {}; originalAttributes.set(el, values); }
  if (!(attr in values)) values[attr] = el.getAttribute(attr);
  const translated = translateUiText(values[attr]);
  if (el.getAttribute(attr) !== translated) el.setAttribute(attr, translated);
}
function translateNodeTree(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) translateTextNode(walker.currentNode);
  const elements = [root, ...root.querySelectorAll("*")];
  elements.forEach(el => ["placeholder","title","aria-label"].forEach(attr => {
    if (el.hasAttribute(attr)) translateAttribute(el, attr);
  }));
}
function applyUiLanguage() {
  document.documentElement.lang = currentUiLanguage === "zh" ? "zh-CN" : "en";
  translateNodeTree(document.body);
  const select = document.getElementById("languageSelect");
  if (select) select.value = selectedUiLanguage;
}
function initializeUiLanguage() {
  try { selectedUiLanguage = localStorage.getItem("uiLanguage") || "auto"; } catch (_) {}
  const getBrowserLanguage = () =>
    ((navigator.languages?.[0] || navigator.language || "en").toLowerCase().startsWith("zh") ? "zh" : "en");
  currentUiLanguage = selectedUiLanguage === "auto" ? getBrowserLanguage() : selectedUiLanguage;
  applyUiLanguage();
  const select = document.getElementById("languageSelect");
  if (select) select.addEventListener("change", () => {
    selectedUiLanguage = select.value;
    currentUiLanguage = selectedUiLanguage === "auto" ? getBrowserLanguage() : selectedUiLanguage;
    try { localStorage.setItem("uiLanguage", selectedUiLanguage); } catch (_) {}
    applyUiLanguage();
  });
  const observer = new MutationObserver(records => records.forEach(record => {
    if (record.type === "characterData") translateTextNode(record.target);
    else if (record.type === "attributes") {
      const value = record.target.getAttribute(record.attributeName) || "";
      if (/[\u4e00-\u9fff]/.test(value)) {
        let values = originalAttributes.get(record.target);
        if (!values) { values = {}; originalAttributes.set(record.target, values); }
        values[record.attributeName] = value;
        translateAttribute(record.target, record.attributeName);
      }
    } else record.addedNodes.forEach(translateNodeTree);
  }));
  observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label"]});
}

const $ = (id) => document.getElementById(id);
const statusEl = $("statusBar");
function setStatus(msg, error = false) {
  statusEl.textContent = msg;
  statusEl.className = error ? "status error" : "status";
}
function isStitchUrl(url) {
  return Boolean(url && url.startsWith("https://stitch.google.com/"));
}

// 仅在 Project ID 未配置时，从当前活动的 Stitch 标签页 URL 提取项目 ID。
async function resolveProjectId() {
  const input = $("projectIdInput");
  const existing = input.value.trim() || String(apiState.projectId || "").trim();
  if (existing) {
    if (!input.value.trim()) input.value = existing;
    return existing;
  }

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab || !isStitchUrl(tab.url)) {
      if ($("authStatus")) {
        $("authStatus").textContent =
          "当前页面不是 Stitch 项目页面，请打开 Stitch 项目页面，或手动输入 Project ID";
      }
      return "";
    }

    const url = new URL(tab.url);
    const queryId = url.searchParams.get("projectId") || url.searchParams.get("project");
    const pathParts = url.pathname.split("/").filter(Boolean);
    const projectsIndex = pathParts.findIndex((part) => part.toLowerCase() === "projects");
    const pathId = projectsIndex >= 0 ? pathParts[projectsIndex + 1] : "";
    const projectId = String(queryId || pathId || "").trim();
    if (!projectId) {
      if ($("authStatus")) {
        $("authStatus").textContent =
          "未检测到 Stitch 项目 ID，请打开具体项目页面，或手动输入 Project ID";
      }
      return "";
    }

    input.value = projectId;
    if ($("authStatus")) {
      $("authStatus").textContent =
        (apiState.hasApiKey ? "API Key 已保存" : "尚未配置 API Key") +
        " · 已从当前 Stitch 页面获取 Project ID";
    }
    return projectId;
  } catch (error) {
    console.warn("从当前 Stitch 页面获取 Project ID 失败：", error);
    return "";
  }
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
  updateConnectionStatus();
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
const githubFileLoadTokens = new Map();

function handleGithubFileSelection(checkbox) {
  const path = checkbox.value;
  const key = "github:" + path;
  const token = (githubFileLoadTokens.get(path) || 0) + 1;
  githubFileLoadTokens.set(path, token);

  if (!checkbox.checked) {
    pendingUploads = pendingUploads.filter((item) => item.key !== key);
    renderPendingUploads();
    apiLog("已从待上传列表移除：" + path);
    return;
  }

  // Selection is metadata-only. File content is fetched in one upload phase later.
  if (!pendingUploads.some((item) => item.key === key)) {
    pendingUploads.push({
      fileName: path,
      title: path,
      mimeType: "",
      arrayBuffer: null,
      githubPath: path,
      githubSha: checkbox.dataset.sha || "",
      key,
      source: "github",
      uploadType: getDefaultUploadType(path),
    });
  }
  renderPendingUploads();
  apiLog("已加入待上传列表（尚未下载）：" + path);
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
    cb.addEventListener("change", () => handleGithubFileSelection(cb));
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
    "exportPath",
  ]);
  for (const k of ["ghToken", "ghOwner", "ghRepo", "ghBranch", "exportPath"])
    if (d[k]) $(k).value = d[k];
  initRepoPicker();
  updateDependencyState();
  if (d.ghOwner) {
    loadRepositories({ restoreSelection: true });
  }
  updateConnectionStatus();
  if (d.cachedFiles) renderFiles(d.cachedFiles, []);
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
  updateConnectionStatus();
  $("githubConnectionArea").classList.remove("open");
  const githubToggle = document.querySelector('[data-open="githubConnectionArea"]');
  githubToggle?.setAttribute("aria-expanded", "false");
  if (githubToggle) githubToggle.title = "显示 GitHub 连接配置";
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
function safeExportName(value) {
  return String(value || "stitch-export")
    .replace(/[\\\/:*?"<>|\r\n]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 100) || "stitch-export";
}

function bytesToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function exportSelectedProjectItems() {
  const selected = projectExportItems.filter((item) => item.selected);
  if (!selected.length) return setStatus("请先勾选要导出的 Stitch 产物", true);
  const config = await getConfig();
  if (!config) return;
  if (!config.token) return setStatus("导出到 GitHub 需要填写 Personal Access Token", true);
  const directory = ($("exportPath").value.trim() || "stitch-exports").replace(/^\/+|\/+$/g, "");
  const button = $("exportToGithubBtn");
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "正在导出…";
  let succeeded = 0;
  try {
    for (const item of selected) {
      const path = (directory ? directory + "/" : "") + item.fileName;
      try {
        let base64Content;
        if (item.kind === "text") {
          base64Content = bytesToBase64(new TextEncoder().encode(item.content || "").buffer);
        } else {
          const response = await fetch(item.url);
          if (!response.ok) throw new Error("下载产物失败：HTTP " + response.status);
          base64Content = bytesToBase64(await response.arrayBuffer());
        }
        const result = await browser.runtime.sendMessage({
          action: "GITHUB_PUSH_FILE",
          payload: { ...config, path, base64Content, message: "Export Stitch artifact: " + path },
        });
        if (!result || !result.success) throw new Error(result?.error || "GitHub 写入失败");
        succeeded++;
        apiLog("导出成功：" + path);
      } catch (error) {
        apiLog("导出失败：" + path + " · " + (error.message || String(error)));
      }
    }
    setStatus("导出完成：成功 " + succeeded + " / " + selected.length + " 项", succeeded === selected.length ? false : true);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

$("exportToGithubBtn").addEventListener("click", exportSelectedProjectItems);
let exportListRequested = false;
$("refreshProjectExportBtn").addEventListener("click", async () => {
  // 点击刷新时再检查当前活动标签页；仅当输入框和已保存配置均为空时才自动提取。
  const projectId = await resolveProjectId();
  if (!projectId) {
    const message =
      "当前页面不是 Stitch 项目页面，请打开 Stitch 项目页面，或手动输入 Project ID";
    if ($("authStatus")) $("authStatus").textContent = message;
    $("screensStatus").textContent = message;
    $("exportItemsStatus").textContent = message;
    return;
  }

  exportListRequested = true;
  $("refreshProjectExportBtn").textContent = "刷新列表";
  await refreshProjectScreens();
});
$("selectAllExportCheckbox").addEventListener("change", () => {
  const shouldSelectAll = $("selectAllExportCheckbox").checked;
  projectExportItems.forEach((item) => { item.selected = shouldSelectAll; });
  renderExportItems();
});

let apiState = {};
const SAVED_API_KEY_MASK = "••••••••••••";

$("apiKeyInput").addEventListener("focus", () => {
  if ($("apiKeyInput").value === SAVED_API_KEY_MASK) {
    $("apiKeyInput").value = "";
  }
});
$("apiKeyInput").addEventListener("blur", () => {
  if (apiState.hasApiKey && !$("apiKeyInput").value.trim()) {
    $("apiKeyInput").value = SAVED_API_KEY_MASK;
  }
});

function updateConnectionStatus() {
}

async function refreshApiState() {
  const r = await browser.runtime.sendMessage({ action: "API_GET_STATE" });
  if (!r || !r.success) return;
  apiState = r;
  $("authStatus").textContent =
    (r.hasApiKey ? "API Key 已保存" : "尚未配置 API Key") +
    (r.projectId ? " · Project ID 已保存" : " · 尚未配置 Project ID");
  if (r.projectId && !$("projectIdInput").value) {
    $("projectIdInput").value = r.projectId;
  } else if (!r.projectId && !$("projectIdInput").value.trim()) {
    await resolveProjectId();
  }
  // Display only a fixed mask; the real saved secret is never read back into the page.
  // Focusing the field clears the mask so a replacement key can be entered safely.
  const apiKeyInput = $("apiKeyInput");
  apiKeyInput.placeholder = "输入新 Key 可替换已保存的 Key";
  apiKeyInput.value = r.hasApiKey ? SAVED_API_KEY_MASK : "";
  updateConnectionStatus();
}

function isHttpsUrl(value) {
  return typeof value === "string" && value.startsWith("https://");
}

let projectExportItems = [];

function renderExportItems() {
  const root = $("exportItemsList");
  if (!root) return;
  root.replaceChildren();
  const selectedCount = projectExportItems.filter((item) => item.selected).length;
  const selectAllCheckbox = $("selectAllExportCheckbox");
  if (selectAllCheckbox) {
    selectAllCheckbox.checked = projectExportItems.length > 0 && selectedCount === projectExportItems.length;
    selectAllCheckbox.indeterminate = selectedCount > 0 && selectedCount < projectExportItems.length;
    selectAllCheckbox.disabled = projectExportItems.length === 0;
  }
  $("exportItemsCount").textContent = selectedCount + " / " + projectExportItems.length + " 项已选";
  if (!projectExportItems.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "没有可导出的产物；请检查项目是否包含可下载的 Screens 或文本资料";
    root.append(empty);
    return;
  }

  const createFolder = (title, items, options = {}) => {
    const folder = document.createElement("details");
    folder.className = "export-tree-folder";
    if (options.open) folder.open = true;
    const summary = document.createElement("summary");
    summary.className = "export-tree-summary";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = items.length > 0 && items.every((item) => item.selected);
    checkbox.indeterminate = items.some((item) => item.selected) && !checkbox.checked;
    checkbox.setAttribute("aria-label", "选择 " + title + " 下的全部产物");
    checkbox.addEventListener("click", (event) => event.stopPropagation());
    checkbox.addEventListener("change", () => {
      items.forEach((item) => { item.selected = checkbox.checked; });
      renderExportItems();
    });
    const label = document.createElement("span");
    label.className = "export-tree-folder-name";
    label.textContent = title;
    const count = document.createElement("small");
    count.className = "export-tree-count";
    count.textContent = items.filter((item) => item.selected).length + " / " + items.length;
    summary.append(checkbox, label, count);
    folder.append(summary);
    const children = document.createElement("div");
    children.className = "export-tree-children";
    folder.append(children);
    return { folder, children };
  };

  const appendLeaf = (container, item) => {
    const row = document.createElement("div");
    row.className = "export-item export-tree-leaf";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(item.selected);
    checkbox.addEventListener("change", () => {
      item.selected = checkbox.checked;
      renderExportItems();
    });
    const label = document.createElement("label");
    const name = document.createElement("strong");
    name.textContent = item.title;
    const meta = document.createElement("small");
    meta.className = "export-item-meta";
    meta.textContent = item.kindLabel + " · " + item.fileName;
    label.append(name, meta);
    row.append(checkbox, label);
    container.append(row);
  };

  const screenItems = projectExportItems.filter((item) => item.id.startsWith("screen-html:") || item.id.startsWith("screen-image:"));
  const referenceItems = projectExportItems.filter((item) => item.id.startsWith("reference:"));
  const screensFolder = createFolder("Screens", screenItems, { open: true });
  const screenGroups = new Map();
  screenItems.forEach((item) => {
    const screenId = item.id.slice(item.id.indexOf(":") + 1);
    if (!screenGroups.has(screenId)) screenGroups.set(screenId, []);
    screenGroups.get(screenId).push(item);
  });
  screenGroups.forEach((items) => {
    const title = items[0].title.replace(/ · (HTML|截图)$/, "") || "未命名 Screen";
    const screenFolder = createFolder(title, items, { open: true });
    items.forEach((item) => appendLeaf(screenFolder.children, item));
    screensFolder.children.append(screenFolder.folder);
  });
  root.append(screensFolder.folder);

  const docsFolder = createFolder("设计参考资料", referenceItems, { open: true });
  referenceItems.forEach((item) => appendLeaf(docsFolder.children, item));
  root.append(docsFolder.folder);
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
  const projectId = await resolveProjectId();
  if (!projectId) {
    $("screensStatus").textContent = "请先填写并保存 Stitch Project ID";
    $("exportItemsStatus").textContent = "请先填写并保存 Stitch Project ID";
    return;
  }
  const button = $("refreshProjectExportBtn") || $("refreshScreensBtn");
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
    projectExportItems = [];
    (result.screens || []).forEach((screen) => {
      const base = safeExportName(screen.title || screen.screenId || "screen");
      if (screen.htmlUrl) projectExportItems.push({
        id: "screen-html:" + screen.screenId, kind: "url", kindLabel: "Screen HTML",
        title: (screen.title || "未命名 Screen") + " · HTML",
        fileName: base + ".html", url: screen.htmlUrl, selected: false,
      });
      if (screen.screenshotUrl) projectExportItems.push({
        id: "screen-image:" + screen.screenId, kind: "url", kindLabel: "Screen 截图",
        title: (screen.title || "未命名 Screen") + " · 截图",
        fileName: base + ".png", url: screen.screenshotUrl, selected: false,
      });
    });
    (result.referenceDocs || []).forEach((doc, index) => {
      const base = safeExportName(doc.title || "设计参考资料");
      projectExportItems.push({
        id: "reference:" + (doc.id || index), kind: "text", kindLabel: "设计参考资料",
        title: doc.title || "设计参考资料", fileName: base + ".md",
        content: doc.content || "", selected: false,
      });
    });
    renderExportItems();
    $("exportItemsStatus").textContent =
      "项目 " + projectId + " · " + projectExportItems.length + " 个可导出文件（" +
      (result.screens || []).length + " 个 Screens，" + (result.referenceDocs || []).length + " 份文本资料）";
    $("screensStatus").textContent =
      "项目 " + projectId + " · " + (result.referenceDocs || []).length + " 份设计参考资料 · " + (result.screens || []).length + " 个 Screens";
    apiLog("已刷新项目屏幕列表，共 " + (result.screens || []).length + " 个");
  } catch (error) {
    $("screensStatus").textContent = "读取失败：" + (error.message || String(error));
    $("exportItemsStatus").textContent = "读取失败：" + (error.message || String(error));
    apiLog("读取 Stitch 项目产物失败：" + (error.message || String(error)));
  } finally {
    button.disabled = false;
    button.textContent = exportListRequested ? "刷新列表" : "加载列表";
  }
}

function apiLog(message) {
  $("apiLog").textContent =
    "[" + new Date().toLocaleTimeString() + "] " + message + "\n" + $("apiLog").textContent;
}

$("saveApiBtn").addEventListener("click", async () => {
  const projectId = await resolveProjectId();
  const r = await browser.runtime.sendMessage({
    action: "API_SAVE_CONFIG",
    payload: {
      apiKey: $("apiKeyInput").value.trim() === SAVED_API_KEY_MASK
        ? ""
        : $("apiKeyInput").value.trim(),
      projectId,
    },
  });
  if (!r || !r.success) return apiLog("API 配置保存失败");
  // Refresh the fixed mask after saving; never display or retrieve the real secret.
  apiLog("API 配置已保存；Key 以掩码显示");
  await refreshApiState();
  $("stitchConnectionArea").classList.remove("open");
  const stitchToggle = document.querySelector('[data-open="stitchConnectionArea"]');
  stitchToggle?.setAttribute("aria-expanded", "false");
  if (stitchToggle) stitchToggle.title = "显示 Stitch 连接配置";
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
  const projectId = await resolveProjectId();
  if (!projectId) return apiLog("未获取到 Project ID，请打开 Stitch 项目页面，或手动输入 Project ID");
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
  return Boolean(result && result.success);
}


async function uploadPreparedFiles(files, sourceLabel) {
  if (!files.length) return false;
  if (!apiState.hasApiKey) { apiLog("请先填写并保存 Stitch API Key"); return false; }
  const projectId = await resolveProjectId();
  if (!projectId) { apiLog("未获取到 Project ID，请打开 Stitch 项目页面，或手动输入 Project ID"); return false; }
  apiLog("开始上传 " + files.length + " 个文件到「随手记 App」…");
  const result = await browser.runtime.sendMessage({
    action: "API_UPLOAD_FILES",
    payload: { projectId, files },
  });
  for (const item of result.results || []) {
    apiLog(
      (item.status === "success" ? "成功 " : "失败 ") +
      item.fileName +
      (item.screenId ? " · Screen ID: " + item.screenId : "") +
      (item.error ? " · " + item.error : "")
    );
  }
  if (!result.success) apiLog(sourceLabel + "上传未全部成功");
  else apiLog(sourceLabel + "上传完成");
  await refreshApiState();
  if (result.success) await refreshProjectScreens();
  return Boolean(result && result.success);
}

function getDefaultUploadType(fileName) {
  const name = String(fileName || "").toLowerCase();
  if (/\.(md|markdown|txt|json)$/.test(name)) return "context";
  if (/\.(html?|png|jpe?g|webp)$/.test(name)) return "screen";
  return "unsupported";
}
const uploadTypeLabels = { context: "设计上下文", screen: "Screen", unsupported: "不支持" };
let pendingUploads = [];
function renderPendingUploads() {
  const root = $("pendingUploadList");
  root.replaceChildren();
  $("pendingUploadCount").textContent = pendingUploads.length + " 个文件";
  if (!pendingUploads.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "请从 GitHub 勾选文件后加入，或从 GitHub 勾选文件";
    root.append(empty);
    return;
  }
  pendingUploads.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "pending-upload-item";
    const name = document.createElement("div");
    name.className = "pending-upload-name";
    name.textContent = item.fileName;
    name.title = item.fileName;
    const select = document.createElement("select");
    select.className = "pending-upload-type";
    for (const [value, label] of Object.entries(uploadTypeLabels)) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      select.append(option);
    }
    select.value = item.uploadType;

    select.addEventListener("change", () => { pendingUploads[index].uploadType = select.value; });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn-small";
    remove.textContent = "移除";
    remove.addEventListener("click", () => { pendingUploads.splice(index, 1); renderPendingUploads(); });
    row.append(name, select, remove);
    root.append(row);
  });
}
function addPendingFiles(files, source) {
  for (const file of files) {
    const key = source + ":" + file.fileName;
    if (pendingUploads.some((item) => item.key === key)) continue;
    pendingUploads.push({ ...file, key, source, uploadType: getDefaultUploadType(file.fileName) });
  }
  renderPendingUploads();
  apiLog("已加入待上传列表；当前共 " + pendingUploads.length + " 个文件");
}
async function downloadPendingGithubFiles(items) {
  const githubItems = items.filter((item) => item.source === "github" && !item.arrayBuffer);
  if (!githubItems.length) return items;

  const config = await getConfig();
  if (!config) throw new Error("GitHub 配置无效，无法下载待上传文件");

  apiLog("开始从 GitHub 批量读取 " + githubItems.length + " 个文件…");
  const results = await Promise.all(githubItems.map(async (item) => {
    const result = await browser.runtime.sendMessage({
      action: "GITHUB_GET_FILE",
      payload: { ...config, path: item.githubPath, sha: item.githubSha || "" },
    });
    if (!result || !result.success) {
      throw new Error(item.githubPath + "： " + (result?.error || "下载失败"));
    }
    return {
      key: item.key,
      arrayBuffer: base64ToArrayBuffer(result.base64Content),
      mimeType: result.mimeType || "",
    };
  }));

  const downloadedByKey = new Map(results.map((item) => [item.key, item]));
  return items.map((item) => {
    const downloaded = downloadedByKey.get(item.key);
    return downloaded ? { ...item, arrayBuffer: downloaded.arrayBuffer, mimeType: downloaded.mimeType } : item;
  });
}

async function uploadPendingFiles() {
  if (!pendingUploads.length) return apiLog("待上传列表为空");
  if (!apiState.hasApiKey) return apiLog("请先填写并保存 Stitch API Key");
  const projectId = await resolveProjectId();
  if (!projectId) return apiLog("未获取到 Project ID，请打开 Stitch 项目页面，或手动输入 Project ID");

  const supportedItems = pendingUploads.filter((item) => item.uploadType === "context" || item.uploadType === "screen");
  const unsupported = pendingUploads.filter((item) => item.uploadType === "unsupported");
  if (unsupported.length) apiLog("跳过不支持的文件：" + unsupported.map((x) => x.fileName).join("、"));
  if (!supportedItems.length) return apiLog("没有可上传的受支持文件");

  const button = $("uploadPendingBtn");
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "正在下载并上传…";
  try {
    // Fetch all selected GitHub files concurrently only after the upload button is pressed.
    const readyItems = await downloadPendingGithubFiles(supportedItems);
    apiLog("GitHub 文件读取完成，开始上传 Stitch…");

    const contextItems = readyItems.filter((item) => item.uploadType === "context");
    const screenItems = readyItems.filter((item) => item.uploadType === "screen");
    const completedKeys = [];

    if (contextItems.length) {
      const ok = await uploadDesignContextFiles(contextItems.map((item) => ({
        fileName: item.fileName,
        base64Content: arrayBufferToBase64(item.arrayBuffer),
      })), "待上传列表");
      if (ok) completedKeys.push(...contextItems.map((item) => item.key));
    }
    if (screenItems.length) {
      const prepared = screenItems.map((item) =>
        normalizeUploadFile(item.fileName, item.mimeType || "", item.arrayBuffer, item.title || item.fileName)
      );
      const ok = await uploadPreparedFiles(prepared, "待上传列表");
      if (ok) completedKeys.push(...screenItems.map((item) => item.key));
    }

    pendingUploads = pendingUploads.filter((item) => !completedKeys.includes(item.key));
    renderPendingUploads();
  } catch (error) {
    apiLog("下载或上传待处理文件失败，文件仍保留在列表中：" + (error.message || String(error)));
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

$("uploadPendingBtn").addEventListener("click", uploadPendingFiles);

$("refreshScreensBtn").addEventListener("click", refreshProjectScreens);
document.addEventListener("DOMContentLoaded", async () => {
  initializeUiLanguage();
  await refreshApiState();
});

/* Sidebar tab and connection-settings interactions. */

(() => {
  const tabs = [
    { button: document.getElementById("tabA"), panel: document.getElementById("viewA") },
    { button: document.getElementById("tabB"), panel: document.getElementById("viewB") }
  ];

  function setPanelVisibility(panel, visible) {
    panel.hidden = !visible;
    panel.style.setProperty("display", visible ? "block" : "none", "important");
    panel.setAttribute("aria-hidden", String(!visible));
  }

  function activate(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.button.setAttribute("aria-selected", String(active));
      tab.button.tabIndex = active ? 0 : -1;
      setPanelVisibility(tab.panel, active);
    });
  }

  tabs.forEach((tab, index) => {
    tab.button.addEventListener("click", () => activate(index));
    tab.button.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const next = event.key === "ArrowRight"
          ? (index + 1) % tabs.length
          : (index + tabs.length - 1) % tabs.length;
        activate(next);
        tabs[next].button.focus();
      }
    });
  });

  const connectionTargets = ["githubConnectionArea", "stitchConnectionArea"];
  function showConnectionConfig(targetId, visible = true) {
    connectionTargets.forEach(id => {
      const target = document.getElementById(id);
      const isVisible = id === targetId && visible;
      target?.classList.toggle("open", isVisible);
      const trigger = document.querySelector('[data-open="' + id + '"]');
      if (trigger) {
        trigger.setAttribute("aria-expanded", String(isVisible));
        const service = id === "githubConnectionArea" ? "GitHub" : "Stitch";
        trigger.title = (isVisible ? "隐藏 " : "显示 ") + service + " 连接配置";
      }
    });
  }

  const executionLogSection = $("executionLogSection");
  const toggleExecutionLogItem = $("toggleExecutionLogItem");
  const executionLogStorageKey = "showExecutionLog";
  let executionLogVisible = true;
  try {
    const savedVisibility = localStorage.getItem(executionLogStorageKey);
    if (savedVisibility !== null) executionLogVisible = savedVisibility !== "false";
  } catch (_) {}
  function setExecutionLogVisible(visible) {
    executionLogVisible = Boolean(visible);
    if (executionLogSection) executionLogSection.hidden = !executionLogVisible;
    if (toggleExecutionLogItem) {
      toggleExecutionLogItem.textContent = executionLogVisible ? "隐藏执行日志" : "显示执行日志";
      toggleExecutionLogItem.setAttribute("aria-pressed", String(executionLogVisible));
    }
    try {
      localStorage.setItem(executionLogStorageKey, String(executionLogVisible));
    } catch (_) {}
  }
  setExecutionLogVisible(executionLogVisible);

  document.querySelectorAll("[data-close-config]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      showConnectionConfig(button.dataset.closeConfig, false);
    });
  });

  document.querySelectorAll("[data-open]").forEach(button => {
    const targetId = button.dataset.open;
    showConnectionConfig("", false);
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const target = document.getElementById(targetId);
      showConnectionConfig(targetId, !target?.classList.contains("open"));
    });
  });

  const configMenuButton = $("headerConfigBtn");
  const configDropdown = $("headerConfigDropdown");
  if (configMenuButton && configDropdown) {
    configMenuButton.addEventListener("click", event => {
      event.stopPropagation();
      const willOpen = configDropdown.hidden;
      configDropdown.hidden = !willOpen;
      configMenuButton.setAttribute("aria-expanded", String(willOpen));
    });
    toggleExecutionLogItem?.addEventListener("click", event => {
      event.stopPropagation();
      setExecutionLogVisible(!executionLogVisible);
      configDropdown.hidden = true;
      configMenuButton.setAttribute("aria-expanded", "false");
    });
    configDropdown.querySelectorAll("[data-config-target]").forEach(item => {
      item.addEventListener("click", event => {
        event.stopPropagation();
        showConnectionConfig(item.dataset.configTarget, true);
        configDropdown.hidden = true;
        configMenuButton.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("click", event => {
      if (!event.target.closest(".header-config-menu")) {
        configDropdown.hidden = true;
        configMenuButton.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        configDropdown.hidden = true;
        configMenuButton.setAttribute("aria-expanded", "false");
      }
    });
  }

  ["ghOwner", "ghRepo", "ghBranch", "apiKeyInput", "projectIdInput"].forEach(id => {
    $(id).addEventListener("input", updateConnectionStatus);
  });

  activate(0);
})();
