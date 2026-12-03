/* UI language selection, translation dictionary, and dynamic DOM translation. */
/* UI localization: browser language by default, with a persistent manual override. */
let selectedUiLanguage = "auto";
let currentUiLanguage = (navigator.languages?.[0] || navigator.language || "en").toLowerCase().startsWith("zh") ? "zh" : "en";
const I18N = {
  " · Project ID detected from the current Stitch page": " · 已从当前 Stitch 页面获取 Project ID",
  " · Project ID not configured": " · 尚未配置 Project ID",
  " · Project ID saved": " · Project ID 已保存",
  " · Text node ID: ": " · 文本节点 ID: ",
  " accessible repositories": " 个可访问仓库",
  " branches loaded; enter a keyword to filter": " 个分支；输入关键字可筛选",
  " connection settings": " 连接配置",
  " exportable files (": " 个可导出文件（",
  " files as design context…": " 份资料作为设计上下文导入项目…",
  " files to Stitch…": " 个文件到「随手记 App」…",
  " items": " 项",
  " public repositories": " 个公开仓库",
  " Screens": " 个 Screens",
  " Screens, ": " 个 Screens，",
  " Select all": " 全选",
  " selected": " 项已选",
  " text materials)": " 份文本资料）",
  "; enter a keyword to filter": "；可输入关键字过滤",
  ". Use HTML, PNG, JPG, or WEBP; convert Markdown to HTML first.": "。请使用 HTML、PNG、JPG 或 WEBP；Markdown 请先转换为 HTML。",
  "⚙ Settings": "⚙ 配置",
  "✓ Selected: ": "✓ 已选择：",
  "✓ Valid Owner: ": "✓ Owner 有效：",
  "0 files": "0 个文件",
  "0 items": "0 项",
  "1. Exportable Stitch project assets": "1. Stitch 项目可导出产物",
  "1. GitHub repository files": "1. GitHub 仓库文件",
  "2. Files queued for upload": "2. 待上传文件",
  "2. GitHub destination": "2. GitHub 保存位置",
  "A Personal Access Token is required to export to GitHub": "导出到 GitHub 需要填写 Personal Access Token",
  "Activity log": "执行日志",
  "Added to upload queue (not downloaded yet): ": "已加入待上传列表（尚未下载）：",
  "Added to upload queue; total: ": "已加入待上传列表；当前共 ",
  "API Key not configured": "尚未配置 API Key",
  "API Key saved": "API Key 已保存",
  "API settings saved; key is masked": "API 配置已保存；Key 以掩码显示",
  "Auto-detect from a Stitch project page or enter manually": "可从 Stitch 项目页自动获取，也可手动输入",
  "Branch (loads automatically after selecting a repository)": "分支（选择仓库后自动加载）",
  "Branches load automatically after selecting a repository": "选择仓库后自动加载分支",
  "call failed": "调用失败",
  "Close": "关闭",
  "Close GitHub connection settings": "关闭 GitHub 连接配置",
  "Close Stitch connection settings": "关闭 Stitch 连接配置",
  "Configure GitHub and refresh the file list first": "请先配置 GitHub 并刷新文件列表",
  "Design context": "设计上下文",
  "Design context import complete. Materials are saved as canvas text nodes; no HTML Screen is created": "设计上下文导入完成；资料作为画布文本节点保存，不会创建 HTML Screen",
  "Design context imported: ": "设计上下文已导入 ",
  "Design context supports Markdown, TXT, and JSON only": "设计上下文仅支持 Markdown、TXT、JSON 资料",
  "Design reference materials": "设计参考资料",
  "Design reference materials (canvas text nodes)": "设计参考资料（画布文本节点）",
  "Destination folder": "目标目录",
  "Download failed": "下载失败",
  "Downloading and uploading…": "正在下载并上传…",
  "Drag-and-drop and paste events dispatched; acceptance depends on the current Stitch UI": "已派发拖拽与粘贴事件；页面是否接受取决于 Stitch 当前界面实现",
  "e.g. designs/stitch-export": "例如 designs/stitch-export",
  "Enter a new key to replace the saved key": "输入新 Key 可替换已保存的 Key",
  "Enter an Owner": "请输入 Owner",
  "Enter an Owner first": "请先填写 Owner",
  "Enter and save the Stitch API Key first": "请先填写并保存 Stitch API Key",
  "Enter and save the Stitch Project ID first": "请先填写并保存 Stitch Project ID",
  "Enter Google Stitch API Key": "输入 Google Stitch API Key",
  "Enter Owner and Repo": "请填写 Owner 和 Repo",
  "Enter Owner and repository name": "请填写 Owner 和仓库名称",
  "Enter repository name or keyword": "输入仓库名或关键字",
  "Enter the Stitch Project ID first": "请先填写 Stitch Project ID",
  "Export complete: ": "导出完成：成功 ",
  "Export failed: ": "导出失败：",
  "Export selected assets to GitHub": "导出所选产物到 GitHub",
  "Export Stitch assets to GitHub": "Stitch 产物导出 GitHub",
  "Exported successfully: ": "导出成功：",
  "Exporting…": "正在导出…",
  "Extraction failed": "提取失败",
  "Failed to check target file: HTTP ": "检查目标文件失败: HTTP ",
  "Failed to download asset: HTTP ": "下载产物失败：HTTP ",
  "Failed to download or upload queued files. Files remain in the queue: ": "下载或上传待处理文件失败，文件仍保留在列表中：",
  "Failed to get Project ID from the current Stitch page: ": "从当前 Stitch 页面获取 Project ID 失败：",
  "Failed to import design context: ": "设计上下文导入失败 ",
  "Failed to load branches": "分支加载失败",
  "Failed to load repository list": "仓库列表读取失败",
  "Failed to read Screens": "读取 Screens 失败",
  "Failed to read Stitch project assets: ": "读取 Stitch 项目产物失败：",
  "Failed to save API settings": "API 配置保存失败",
  "Failed to write to GitHub": "GitHub 写入失败",
  "Failed: ": "失败 ",
  "File content is empty": "文件内容为空",
  "File is empty or exceeds the GitHub Blob API limit: ": "文件为空或超过 GitHub Blob API 限制: ",
  "File not found: ": "未找到文件: ",
  "Follow browser": "跟随浏览器",
  "GitHub connection": "GitHub 连接配置",
  "GitHub files retrieved. Starting upload to Stitch…": "GitHub 文件读取完成，开始上传 Stitch…",
  "GitHub settings saved": "GitHub 配置已保存",
  "GitHub username or organization": "GitHub 用户名或组织名",
  "Hide ": "隐藏 ",
  "Hide activity log": "隐藏执行日志",
  "Import GitHub files to Stitch": "GitHub 文件导入 Stitch",
  "Imported materials will appear here": "导入后会显示在这里",
  "Injected through the file picker": "已通过文件选择器注入",
  "Interface language": "界面语言",
  "Invalid file data format: ": "文件数据格式无效：",
  "Invalid GitHub settings. Cannot download queued files": "GitHub 配置无效，无法下载待上传文件",
  "Invalid Owner or repository list is inaccessible": "Owner 无效或仓库列表无法访问",
  "Load list": "加载列表",
  "Load repositories": "加载仓库",
  "Load repositories you have permission to access": "填写后可加载有权限访问的仓库",
  "Loaded ": "已加载 ",
  "Loading branches…": "正在加载分支…",
  "Loading public repositories…": "正在加载公开仓库…",
  "Loading repositories accessible to this Owner…": "正在加载 Owner 可访问的仓库…",
  "Loading…": "加载中…",
  "Markdown, TXT, and JSON files are imported as design context; HTML and images are uploaded as Screens. File types are detected by extension and can be changed individually in the upload queue.": "Markdown、TXT、JSON 等资料作为设计上下文导入；HTML 与图片作为 Screen 上传。文件类型会按扩展名自动识别，也可以在待上传列表中逐项调整。",
  "No code detected. Generate content in Stitch and open Code View first.": "未检测到代码。请先在 Stitch 中生成并打开 Code View。",
  "No design reference materials to import": "没有可导入的设计参考资料",
  "No design reference text nodes found in the project": "项目中暂未查询到设计参考文本节点",
  "No exportable assets. Check whether the project contains downloadable Screens or text materials": "没有可导出的产物；请检查项目是否包含可下载的 Screens 或文本资料",
  "No files in this repository": "仓库中没有文件",
  "No files to inject": "没有可注入的文件",
  "No files to upload": "没有可上传的文件",
  "No matching repositories": "没有匹配的仓库",
  "No materials to import": "没有可导入的资料",
  "No Screens found in this project. If an upload just succeeded, refresh later; the Stitch backend list may be delayed.": "当前项目暂未查询到 Screens。若刚上传成功，可稍后刷新；Stitch 后端列表可能存在同步延迟。",
  "No supported files to upload": "没有可上传的受支持文件",
  "Not all design context files were imported": "设计上下文未全部导入",
  "Not all files were uploaded": "上传未全部成功",
  "Not loaded": "尚未加载",
  "Open Stitch": "打开 Stitch",
  "Owner / Organization (loads repositories automatically)": "Owner / 组织（输入后自动加载仓库）",
  "Owner changed. Preparing to load repositories…": "Owner 已变化，正在准备加载仓库…",
  "Personal Access Token (optional; public repositories only if empty)": "Personal Access Token（可选；为空时只加载公开仓库）",
  "Private": "私有",
  "Project ": "项目 ",
  "Project assets have not been loaded. Click “Load list” to retrieve them": "尚未加载项目产物，点击“加载列表”读取",
  "Project ID not found. Open a Stitch project page or enter the Project ID manually": "未获取到 Project ID，请打开 Stitch 项目页面，或手动输入 Project ID",
  "Public": "公开",
  "Read failed: ": "读取失败：",
  "Reading API settings…": "正在读取 API 配置…",
  "Reading files from GitHub: ": "开始从 GitHub 批量读取 ",
  "Reading repository files…": "正在读取仓库文件…",
  "Reading Stitch project Screens…": "正在读取 Stitch 项目屏幕列表…",
  "Reading…": "读取中…",
  "Refresh files": "刷新文件",
  "Refresh list": "刷新列表",
  "Refresh the Stitch project asset list": "请刷新 Stitch 项目产物列表",
  "Reload": "重新加载",
  "Remove": "移除",
  "Removed from upload queue: ": "已从待上传列表移除：",
  "Repository (available after loading Owner)": "仓库（Owner 加载后启用）",
  "Repository does not belong to this Owner": "仓库不属于当前 Owner",
  "Repository list loads when Owner changes": "Owner 变化时自动加载仓库列表",
  "Repository validation failed": "仓库验证失败",
  "Save GitHub settings": "保存 GitHub 配置",
  "Save Stitch settings": "保存 Stitch 配置",
  "Screen HTML and screenshots can be exported separately; design references are exported as text files.": "Screens 可分别导出 HTML 和截图；设计参考资料按文本文件导出。",
  "Screen screenshot": "Screen 截图",
  "Select a repository from the list to load its branches": "选择列表中的仓库，自动加载分支",
  "Select a valid Owner and repository first": "请先选择有效 Owner 和仓库",
  "Select all": "全选",
  "Select all assets under ": "选择 ",
  "Select GitHub files to add them here": "请从 GitHub 勾选文件后加入，或从 GitHub 勾选文件",
  "Select or enter a branch": "选择或输入分支",
  "Select repository files to add to the upload queue. Markdown, text, JSON, HTML, and images are supported.": "选择仓库中的资料，加入待上传清单；支持 Markdown、文本、JSON、HTML 和图片。",
  "Select Stitch assets to export first": "请先勾选要导出的 Stitch 产物",
  "Selected assets are named by type and saved here. Defaults to stitch-exports if left empty.": "所选产物会按类型生成文件名并保存到此目录；留空时使用 stitch-exports。",
  "Selected GitHub files are added to this list": "勾选 GitHub 文件后，会自动加入列表",
  "Show ": "显示 ",
  "Show activity log": "显示执行日志",
  "Show GitHub connection settings": "显示 GitHub 连接配置",
  "Show Stitch connection settings": "显示 Stitch 连接配置",
  "Simplified Chinese": "简体中文",
  "Skipped unsupported files: ": "跳过不支持的文件：",
  "Starting import of ": "开始将 ",
  "Starting upload of ": "开始上传 ",
  "Stitch connection": "Stitch 连接配置",
  "Stitch Project ID": "Stitch Project ID",
  "Stitch Project ID not detected. Open a specific project page or enter the Project ID manually": "未检测到 Stitch 项目 ID，请打开具体项目页面，或手动输入 Project ID",
  "Success: ": "成功 ",
  "Sync activity": "同步操作记录",
  "Sync direction": "同步方向",
  "The current tab is not Stitch": "当前标签页不是 Stitch",
  "The saved repository is not in the accessible list. Please select it again": "已保存的仓库不在当前可访问列表中，请重新选择",
  "This tab is not a Stitch project page. Open a Stitch project page or enter the Project ID manually": "当前页面不是 Stitch 项目页面，请打开 Stitch 项目页面，或手动输入 Project ID",
  "Two-way workspace for project files and UI designs": "项目资料与界面设计双向同步工作台",
  "Unknown": "未知",
  "Unrecognized data returned by Stitch MCP: ": "Stitch MCP 返回了无法识别的数据：",
  "Unsupported": "不支持",
  "Unsupported file type: ": "不支持的文件类型：",
  "Untitled Screen": "未命名 Screen",
  "Upload complete": "上传完成",
  "Upload queue": "待上传列表",
  "Upload queue is empty": "待上传列表为空",
  "Upload selected files to Stitch": "上传所选文件到 Stitch",
  "Validate the Owner first": "请先验证 Owner",
  "Validate the repository first": "请先验证仓库",
  "Validating repository…": "正在验证仓库…",
  "View HTML": "查看 HTML",
  "View preview image": "查看预览图",
  "Waiting for an action…": "等待操作…",
  "Waiting to load repository list": "等待加载仓库列表",
  "Asset download timed out after 30 seconds": "产物下载在 30 秒后超时",
  "File exceeds the extension's 25 MB per-file export limit": "文件超过扩展设定的单文件 25 MB 导出上限",
  "File exceeds the extension's 25 MB per-file upload limit": "文件超过扩展设定的单文件 25 MB 上传上限",
  "The asset URL is not from an approved Google download host": "产物下载地址不属于允许的 Google 下载域名",
  "Uploading…": "正在上传…",
  "Exporting…": "正在导出…",
  "Skipped oversized file (25 MB limit): ": "跳过超大文件（25 MB 限制）：",
  "No supported files within the 25 MB upload limit": "没有符合 25 MB 上传限制的受支持文件",
  "Destination folder contains an invalid path segment": "目标目录包含无效路径片段",
};
function translateUiText(value) {
  if (currentUiLanguage !== "zh" || !value) return value;
  if (Object.prototype.hasOwnProperty.call(I18N, value)) return I18N[value];
  const patterns = [
    [/^✓ Valid Owner: (.*)$/, "✓ Owner 有效：$1"],
    [/^Select all assets under (.*) $/, "选择 $1 下的全部产物"],
    [/^✓ Selected: (.*)$/, "✓ 已选择：$1"],
    [/^Exported successfully: (.*)$/, "导出成功：$1"],
    [/^Design context imported: (.*)$/, "设计上下文已导入 $1"],
    [/^Failed to import design context: (.*)$/, "设计上下文导入失败 $1"],
    [/^Success: (.*)$/, "成功 $1"],
    [/^Failed: (.*)$/, "失败 $1"],
    [/^Skipped unsupported files: (.*)$/, "跳过不支持的文件：$1"],
    [/^Unsupported file type: (.*)\. Use HTML, PNG, JPG, or WEBP; convert Markdown to HTML first\.$/, "不支持的文件类型：$1。请使用 HTML、PNG、JPG 或 WEBP；Markdown 请先转换为 HTML。"],
    [/^Invalid file data format: (.*)$/, "文件数据格式无效：$1"],
    [/^File not found: (.*)$/, "未找到文件: $1"],
    [/^File is empty or exceeds the GitHub Blob API limit: (.*)$/, "文件为空或超过 GitHub Blob API 限制: $1"],
    [/^Failed to check target file: HTTP (\d+)$/, "检查目标文件失败: HTTP $1"],
    [/^Unrecognized data returned by Stitch MCP: (.*)$/, "Stitch MCP 返回了无法识别的数据：$1"],
    [/^Stitch (.+) call failed$/, "Stitch $1 调用失败"],
    [/^Read failed: (.*)$/, "读取失败：$1"],
    [/^Failed to read Stitch project assets: (.*)$/, "读取 Stitch 项目产物失败：$1"],
    [/^Export failed: (.*)$/, "导出失败：$1"],
    [/^Failed to download asset: HTTP (\d+)$/, "下载产物失败：HTTP $1"],
    [/^Failed to download or upload queued files\. Files remain in the queue: (.*)$/, "下载或上传待处理文件失败，文件仍保留在列表中：$1"],
    [/^Removed from upload queue: (.*)$/, "已从待上传列表移除：$1"],
    [/^Added to upload queue \(not downloaded yet\): (.*)$/, "已加入待上传列表（尚未下载）：$1"],
    [/^Starting upload of (\d+) files to Stitch…$/, "开始上传 $1 个文件到 Stitch…"],
    [/^Starting import of (\d+) files as design context…$/, "开始将 $1 份资料作为设计上下文导入项目…"],
    [/^Reading files from GitHub: (\d+) files…$/, "开始从 GitHub 批量读取 $1 个文件…"],
    [/^Reading (\d+) files from GitHub…$/, "开始从 GitHub 批量读取 $1 个文件…"],
    [/^Loaded (\d+) files$/, "已加载 $1 个文件"],
    [/^(\d+) files$/, "$1 个文件"],
    [/^(\d+) items$/, "$1 项"],
    [/^(\d+) \/ (\d+) items selected$/, "$1 / $2 项已选"],
    [/^(\d+) items selected$/, "$1 项已选"],
    [/^(\d+) branches loaded; enter a keyword to filter$/, "已加载 $1 个分支；输入关键字可筛选"],
    [/^Project (.+) · (\d+) exportable files \((\d+) Screens, (\d+) text materials\)$/, "项目 $1 · $2 个可导出文件（$3 个 Screens，$4 份文本资料）"],
    [/^Project (.+) · (\d+) design reference materials · (\d+) Screens$/, "项目 $1 · $2 份设计参考资料 · $3 个 Screens"],
    [/^Export complete: (\d+) \/ (\d+) items successful$/, "导出完成：成功 $1 / $2 项"],
    [/^Added to upload queue; total: (\d+) files$/, "已加入待上传列表；当前共 $1 个文件"],
    [/^Refreshed project Screens: (\d+)$/, "已刷新项目屏幕列表，共 $1 个"],
    [/^Request timed out after (\d+) seconds$/, "请求在 $1 秒后超时"],
    [/^Skipped oversized file \(25 MB limit\): (.*)$/, "跳过超大文件（25 MB 限制）：$1"],
    [/^Uploading… · (.*)$/, "正在上传… · $1"],
    [/^Exporting… (.*)$/, "正在导出… $1"],
    [/^Uploading… · (.*)$/, "正在上传… · $1"],
    [/^Loaded (\d+) files · GitHub truncated this repository tree; the displayed file list may be incomplete\. Load a smaller directory or use the GitHub web interface for the full tree\.$/, "已加载 $1 个文件；GitHub 截断了文件树，当前列表可能不完整，请缩小目录范围或在 GitHub 网页中查看完整列表。"],
    [/^Loaded (\d+) accessible repositories; enter a keyword to filter · Repository list reached the 2,000-repository safety limit$/, "已加载 $1 个可访问仓库；达到 2,000 个仓库的安全上限。"],
    [/^Loaded (\d+) public repositories; enter a keyword to filter · Repository list reached the 2,000-repository safety limit$/, "已加载 $1 个公开仓库；达到 2,000 个仓库的安全上限。"],
    [/^✓ Loaded (\d+) branches loaded; enter a keyword to filter · Branch list reached the 2,000-branch safety limit$/, "✓ 已加载 $1 个分支；达到 2,000 个分支的安全上限。"],
    [/^File exceeds the extension's 25 MB per-file upload limit: (.*)$/, "文件超过扩展设定的单文件 25 MB 上传上限：$1"],
    [/^File exceeds the extension's 25 MB per-file export limit$/, "文件超过扩展设定的单文件 25 MB 导出上限"],
    [/^Skipped oversized file \(25 MB limit\): (.*)$/, "跳过超大文件（25 MB 限制）：$1"]
  ];
  for (const [pattern, replacement] of patterns) {
    if (pattern.test(value)) return value.replace(pattern, replacement);
  }
  return value;
}
const originalTextNodes = new WeakMap();
const originalAttributes = new WeakMap();
const renderedTextNodes = new WeakMap();
const renderedAttributes = new WeakMap();

function translateTextNode(node) {
  const current = node.nodeValue;
  const lastRendered = renderedTextNodes.get(node);
  if (!originalTextNodes.has(node) || (lastRendered !== undefined && current !== lastRendered)) {
    originalTextNodes.set(node, current);
  }
  const translated = translateUiText(originalTextNodes.get(node));
  if (current !== translated) node.nodeValue = translated;
  renderedTextNodes.set(node, translated);
}
function translateAttribute(el, attr) {
  let values = originalAttributes.get(el);
  let rendered = renderedAttributes.get(el);
  if (!values) { values = {}; originalAttributes.set(el, values); }
  if (!rendered) { rendered = {}; renderedAttributes.set(el, rendered); }
  const current = el.getAttribute(attr) || "";
  if (!(attr in values) || (attr in rendered && current !== rendered[attr])) values[attr] = current;
  const translated = translateUiText(values[attr]);
  if (current !== translated) el.setAttribute(attr, translated);
  rendered[attr] = translated;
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
      translateAttribute(record.target, record.attributeName);
    } else record.addedNodes.forEach(translateNodeTree);
  }));
  observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label"]});
}

