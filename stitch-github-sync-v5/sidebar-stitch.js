/* Stitch API settings, project assets, upload queue, and sidebar controls. */
let apiState = {};
const SAVED_API_KEY_MASK = "••••••••••••";
const MAX_UPLOAD_FILE_BYTES = 25 * 1024 * 1024;
let queueUploadInProgress = false;
let queueUploadBaseCompleted = 0;
let queueUploadTotal = 0;

function updateUploadProgress(completed, total, label = "") {
  const progress = $("uploadProgress");
  const text = $("uploadProgressText");
  if (!progress || !text) return;
  progress.max = Math.max(1, total || 1);
  progress.value = Math.min(completed || 0, progress.max);
  const percent = total ? Math.round((completed / total) * 100) : 0;
  text.textContent = "Uploading… · " + (label ? label + " · " : "") + percent + "% (" + (completed || 0) + "/" + (total || 0) + ")";
  progress.hidden = !total;
  text.hidden = !total;
}

browser.runtime.onMessage.addListener((message) => {
  if (!message || message.action !== "API_UPLOAD_PROGRESS") return undefined;
  const payload = message.payload || {};
  const completed = queueUploadInProgress
    ? queueUploadBaseCompleted + (payload.completed || 0)
    : (payload.completed || 0);
  const total = queueUploadInProgress ? queueUploadTotal : (payload.total || 0);
  updateUploadProgress(completed, total, payload.fileName || "Uploading…");
  return undefined;
});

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
    (r.hasApiKey ? "API Key saved" : "API Key not configured") +
    (r.projectId ? " · Project ID saved" : " · Project ID not configured");
  if (r.projectId && !$("projectIdInput").value) {
    $("projectIdInput").value = r.projectId;
  } else if (!r.projectId && !$("projectIdInput").value.trim()) {
    await resolveProjectId();
  }
  // Display only a fixed mask; the real saved secret is never read back into the page.
  // Focusing the field clears the mask so a replacement key can be entered safely.
  const apiKeyInput = $("apiKeyInput");
  apiKeyInput.placeholder = "Enter a new key to replace the saved key";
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
  $("exportItemsCount").textContent = selectedCount + " / " + projectExportItems.length + " selected";
  if (!projectExportItems.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "No exportable assets. Check whether the project contains downloadable Screens or text materials";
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
    checkbox.setAttribute("aria-label", "Select all assets under " + title + " ");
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
    const title = items[0].title.replace(/ · (HTML|Screenshot)$/, "") || "Untitled Screen";
    const screenFolder = createFolder(title, items, { open: true });
    items.forEach((item) => appendLeaf(screenFolder.children, item));
    screensFolder.children.append(screenFolder.folder);
  });
  root.append(screensFolder.folder);

  const docsFolder = createFolder("Design reference materials", referenceItems, { open: true });
  referenceItems.forEach((item) => appendLeaf(docsFolder.children, item));
  root.append(docsFolder.folder);
}

function renderReferenceDocs(docs) {
  const container = $("referenceDocsList");
  container.replaceChildren();
  $("referenceDocsCount").textContent = docs.length + " items";
  if (!docs.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "No design reference text nodes found in the project";
    container.append(empty);
    return;
  }
  for (const doc of docs) {
    const card = document.createElement("article");
    card.className = "reference-doc-card";
    const title = document.createElement("div");
    title.className = "reference-doc-title";
    title.textContent = doc.title || "Design reference materials";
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
    empty.textContent = "No Screens found in this project. If an upload just succeeded, refresh later; the Stitch backend list may be delayed.";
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
    title.textContent = screen.title || "Untitled Screen";
    const meta = document.createElement("div");
    meta.className = "screen-meta";
    meta.textContent =
      (screen.deviceType ? screen.deviceType + " · " : "") +
      "Screen ID: " + (screen.screenId || "Unknown");
    info.append(title, meta);
    const links = document.createElement("div");
    links.className = "screen-links";
    const projectLink = document.createElement("a");
    projectLink.href = "https://stitch.withgoogle.com/";
    projectLink.target = "_blank";
    projectLink.rel = "noopener noreferrer";
    projectLink.textContent = "Open Stitch";
    links.append(projectLink);
    if (isHttpsUrl(previewUrl)) {
      const previewLink = document.createElement("a");
      previewLink.href = previewUrl;
      previewLink.target = "_blank";
      previewLink.rel = "noopener noreferrer";
      previewLink.textContent = "View preview image";
      links.append(previewLink);
    }
    if (isHttpsUrl(screen.htmlUrl || "")) {
      const htmlLink = document.createElement("a");
      htmlLink.href = screen.htmlUrl;
      htmlLink.target = "_blank";
      htmlLink.rel = "noopener noreferrer";
      htmlLink.textContent = "View HTML";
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
    $("screensStatus").textContent = "Enter and save the Stitch Project ID first";
    $("exportItemsStatus").textContent = "Enter and save the Stitch Project ID first";
    return;
  }
  const button = $("refreshProjectExportBtn") || $("refreshScreensBtn");
  button.disabled = true;
  button.textContent = "Reading…";
  $("screensStatus").textContent = "Reading Stitch project Screens…";
  try {
    const result = await browser.runtime.sendMessage({
      action: "API_LIST_SCREENS",
      payload: { projectId },
    });
    if (!result || !result.success) throw new Error(result?.error || "Failed to read Screens");
    renderProjectScreens(result.screens || []);
    renderReferenceDocs(result.referenceDocs || []);
    projectExportItems = [];
    (result.screens || []).forEach((screen) => {
      const base = safeExportName(screen.title || screen.screenId || "screen");
      if (screen.htmlUrl) projectExportItems.push({
        id: "screen-html:" + screen.screenId, kind: "url", kindLabel: "Screen HTML",
        title: (screen.title || "Untitled Screen") + " · HTML",
        fileName: base + ".html", url: screen.htmlUrl, selected: false,
      });
      if (screen.screenshotUrl) projectExportItems.push({
        id: "screen-image:" + screen.screenId, kind: "url", kindLabel: "Screen screenshot",
        title: (screen.title || "Untitled Screen") + " · Screenshot",
        fileName: base + ".png", url: screen.screenshotUrl, selected: false,
      });
    });
    (result.referenceDocs || []).forEach((doc, index) => {
      const base = safeExportName(doc.title || "Design reference materials");
      projectExportItems.push({
        id: "reference:" + (doc.id || index), kind: "text", kindLabel: "Design reference materials",
        title: doc.title || "Design reference materials", fileName: base + ".md",
        content: doc.content || "", selected: false,
      });
    });
    renderExportItems();
    $("exportItemsStatus").textContent =
      "Project " + projectId + " · " + projectExportItems.length + " exportable files (" +
      (result.screens || []).length + " Screens, " + (result.referenceDocs || []).length + " text materials)";
    $("screensStatus").textContent =
      "Project " + projectId + " · " + (result.referenceDocs || []).length + " design reference materials · " + (result.screens || []).length + " Screens";
    apiLog("Refreshed project Screens: " + (result.screens || []).length);
  } catch (error) {
    $("screensStatus").textContent = "Read failed: " + (error.message || String(error));
    $("exportItemsStatus").textContent = "Read failed: " + (error.message || String(error));
    apiLog("Failed to read Stitch project assets: " + (error.message || String(error)));
  } finally {
    button.disabled = false;
    button.textContent = exportListRequested ? "Refresh list" : "Load list";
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
  if (!r || !r.success) return apiLog("Failed to save API settings");
  // Refresh the fixed mask after saving; never display or retrieve the real secret.
  apiLog("API settings saved; key is masked");
  await refreshApiState();
  $("stitchConnectionArea").classList.remove("open");
  const stitchToggle = document.querySelector('[data-open="stitchConnectionArea"]');
  stitchToggle?.setAttribute("aria-expanded", "false");
  if (stitchToggle) stitchToggle.title = "Show Stitch connection settings";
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

function normalizeUploadFile(fileName, mimeType, arrayBuffer, title, clientId = "") {
  const lower = fileName.toLowerCase();
  if (/\.(md|markdown|txt|json)$/i.test(lower)) {
    const text = new TextDecoder("utf-8").decode(arrayBuffer);
    const html = textDocumentToHtml(text, title || fileName);
    return {
      clientId,
      fileName: fileName.replace(/\.(md|markdown|txt|json)$/i, ".html"),
      title: title || fileName,
      mimeType: "text/html",
      arrayBuffer: new TextEncoder().encode(html).buffer,
    };
  }
  if (!/\.(html?|png|jpe?g|webp)$/i.test(lower)) {
    throw new Error("Unsupported file type: " + fileName);
  }
  return {
    clientId,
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
  if (!files.length) {
    apiLog("No design reference materials to import");
    return { success: false, results: [] };
  }
  if (!apiState.hasApiKey) {
    apiLog("Enter and save the Stitch API Key first");
    return { success: false, results: [] };
  }
  const projectId = await resolveProjectId();
  if (!projectId) {
    apiLog("Project ID not found. Open a Stitch project page or enter the Project ID manually");
    return { success: false, results: [] };
  }

  apiLog("Starting import of " + files.length + " files as design context…");
  const result = await browser.runtime.sendMessage({
    action: "API_UPLOAD_DESIGN_CONTEXT",
    payload: { projectId, files },
  });
  for (const item of (result && result.results) || []) {
    apiLog(
      (item.status === "success" ? "Design context imported: " : "Failed to import design context: ") +
      item.fileName +
      (item.instanceId ? " · Text node ID: " + item.instanceId : "") +
      (item.error ? " · " + item.error : "")
    );
  }
  const results = (result && result.results) || [];
  if (!result || !result.success) {
    apiLog(sourceLabel + "Not all design context files were imported" + (result && result.error ? " · " + result.error : ""));
  } else {
    apiLog(sourceLabel + "Design context import complete. Materials are saved as canvas text nodes; no HTML Screen is created");
  }
  if (results.some((item) => item.status === "success")) await refreshProjectScreens();
  return result || { success: false, results: [] };
}


async function uploadPreparedFiles(files, sourceLabel) {
  if (!files.length) return { success: false, results: [] };
  if (!apiState.hasApiKey) {
    apiLog("Enter and save the Stitch API Key first");
    return { success: false, results: [] };
  }
  const projectId = await resolveProjectId();
  if (!projectId) {
    apiLog("Project ID not found. Open a Stitch project page or enter the Project ID manually");
    return { success: false, results: [] };
  }

  apiLog("Starting upload of " + files.length + " files to Stitch…");
  const result = await browser.runtime.sendMessage({
    action: "API_UPLOAD_FILES",
    payload: { projectId, files },
  });
  for (const item of (result && result.results) || []) {
    apiLog(
      (item.status === "success" ? "Success: " : "Failed: ") +
      item.fileName +
      (item.screenId ? " · Screen ID: " + item.screenId : "") +
      (item.error ? " · " + item.error : "")
    );
  }
  if (!result || !result.success) apiLog(sourceLabel + "Not all files were uploaded");
  else apiLog(sourceLabel + "Upload complete");
  await refreshApiState();
  if (((result && result.results) || []).some((item) => item.status === "success")) {
    await refreshProjectScreens();
  }
  return result || { success: false, results: [] };
}

function getDefaultUploadType(fileName) {
  const name = String(fileName || "").toLowerCase();
  if (/\.(md|markdown|txt|json)$/.test(name)) return "context";
  if (/\.(html?|png|jpe?g|webp)$/.test(name)) return "screen";
  return "unsupported";
}
const uploadTypeLabels = { context: "Design context", screen: "Screen", unsupported: "Unsupported" };
let pendingUploads = [];
function renderPendingUploads() {
  const root = $("pendingUploadList");
  root.replaceChildren();
  $("pendingUploadCount").textContent = pendingUploads.length + " files";
  if (!pendingUploads.length) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "Select GitHub files to add them here";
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
    const size = document.createElement("span");
    size.className = "pending-upload-size";
    size.textContent = item.size ? formatBytes(item.size) : "";
    size.title = item.size > MAX_UPLOAD_FILE_BYTES ? "File exceeds the 25 MB upload limit" : "";
    if (item.size > MAX_UPLOAD_FILE_BYTES) size.classList.add("is-too-large");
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
    remove.textContent = "Remove";
    remove.addEventListener("click", () => { pendingUploads.splice(index, 1); renderPendingUploads(); });
    row.append(name, size, select, remove);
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
  apiLog("Added to upload queue; total: " + pendingUploads.length + " files");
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

async function downloadPendingGithubFiles(items) {
  const githubItems = items.filter((item) => item.source === "github" && !item.arrayBuffer);
  if (!githubItems.length) return { items, failures: [] };

  const config = await getConfig();
  if (!config) throw new Error("Invalid GitHub settings. Cannot download queued files");

  apiLog("Reading files from GitHub: " + githubItems.length + " files (2 at a time)…");
  const outcomes = await mapWithConcurrency(githubItems, 2, async (item) => {
    try {
      if (item.size > MAX_UPLOAD_FILE_BYTES) {
        throw new Error("File exceeds the extension's 25 MB per-file upload limit");
      }
      const result = await browser.runtime.sendMessage({
        action: "GITHUB_GET_FILE",
        payload: { ...config, path: item.githubPath, sha: item.githubSha || "" },
      });
      if (!result || !result.success) {
        throw new Error(result?.error || "Download failed");
      }
      return {
        key: item.key,
        arrayBuffer: base64ToArrayBuffer(result.base64Content),
        mimeType: result.mimeType || "",
      };
    } catch (error) {
      return { key: item.key, fileName: item.fileName, error: error.message || String(error) };
    }
  });

  const downloadedByKey = new Map(outcomes.filter((item) => item.arrayBuffer).map((item) => [item.key, item]));
  const failures = outcomes.filter((item) => item.error);
  const readyItems = items.map((item) => {
    const downloaded = downloadedByKey.get(item.key);
    return downloaded ? { ...item, arrayBuffer: downloaded.arrayBuffer, mimeType: downloaded.mimeType } : item;
  });
  for (const failure of failures) {
    apiLog("GitHub download failed (will retry next time): " + failure.fileName + " · " + failure.error);
  }
  return { items: readyItems, failures };
}

async function uploadPendingFiles() {
  if (!pendingUploads.length) return apiLog("Upload queue is empty");
  if (!apiState.hasApiKey) return apiLog("Enter and save the Stitch API Key first");
  const projectId = await resolveProjectId();
  if (!projectId) return apiLog("Project ID not found. Open a Stitch project page or enter the Project ID manually");

  const supportedItems = pendingUploads.filter((item) => item.uploadType === "context" || item.uploadType === "screen");
  const unsupported = pendingUploads.filter((item) => item.uploadType === "unsupported");
  const oversized = supportedItems.filter((item) => item.size > MAX_UPLOAD_FILE_BYTES);
  oversized.forEach((item) => apiLog("Skipped oversized file (25 MB limit): " + item.fileName));
  if (unsupported.length) apiLog("Skipped unsupported files: " + unsupported.map((x) => x.fileName).join("、"));
  if (!supportedItems.length) return apiLog("No supported files to upload");

  const uploadableItems = supportedItems.filter((item) => item.size <= MAX_UPLOAD_FILE_BYTES);
  if (!uploadableItems.length) return apiLog("No supported files within the 25 MB upload limit");
  const button = $("uploadPendingBtn");
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Downloading and uploading…";
  queueUploadInProgress = true;
  queueUploadBaseCompleted = 0;
  queueUploadTotal = uploadableItems.length;
  updateUploadProgress(0, uploadableItems.length, "Uploading…");
  try {
    const completedKeys = new Set();
    const batchSize = 2;
    for (let offset = 0; offset < uploadableItems.length; offset += batchSize) {
      const batch = uploadableItems.slice(offset, offset + batchSize);
      apiLog("Processing upload batch " + (Math.floor(offset / batchSize) + 1) + "…");
      const downloadResult = await downloadPendingGithubFiles(batch);
      const readyItems = downloadResult.items.filter((item) => item.arrayBuffer || item.source !== "github");

      const contextItems = readyItems.filter((item) => item.uploadType === "context");
      const screenItems = readyItems.filter((item) => item.uploadType === "screen");

      if (contextItems.length) {
        queueUploadBaseCompleted = offset;
        const result = await uploadDesignContextFiles(contextItems.map((item) => ({
          clientId: item.key,
          fileName: item.fileName,
          textContent: new TextDecoder("utf-8", { fatal: true }).decode(item.arrayBuffer),
        })), "Upload queue");
        for (const item of (result && result.results) || []) {
          if (item.status === "success" && item.clientId) completedKeys.add(item.clientId);
        }
      }

      if (screenItems.length) {
        queueUploadBaseCompleted = offset + contextItems.length;
        const prepared = screenItems.map((item) =>
          normalizeUploadFile(item.fileName, item.mimeType || "", item.arrayBuffer, item.title || item.fileName, item.key)
        );
        const result = await uploadPreparedFiles(prepared, "Upload queue");
        for (const item of (result && result.results) || []) {
          if (item.status === "success" && item.clientId) completedKeys.add(item.clientId);
        }
      }
      updateUploadProgress(Math.min(offset + batch.length, uploadableItems.length), uploadableItems.length, "Uploading…");
      // Each batch is released before downloading the next one to limit peak memory use.
    }

    if (completedKeys.size) {
      pendingUploads = pendingUploads.filter((item) => !completedKeys.has(item.key));
      apiLog("Removed " + completedKeys.size + " successfully uploaded file(s) from the queue");
    }
    renderPendingUploads();
    if (pendingUploads.length) {
      apiLog("Upload finished. " + pendingUploads.length + " file(s) remain in the queue. Failed downloads or uploads can be retried");
    } else {
      apiLog("Upload queue is empty");
    }
  } catch (error) {
    apiLog("Failed to process upload queue. Files not confirmed successful remain queued: " + (error.message || String(error)));
  } finally {
    queueUploadInProgress = false;
    queueUploadBaseCompleted = 0;
    queueUploadTotal = 0;
    button.disabled = false;
    button.textContent = originalText;
    updateUploadProgress(0, 0);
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
        trigger.title = (isVisible ? "Hide " : "Show ") + service + " connection settings";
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
      toggleExecutionLogItem.textContent = executionLogVisible ? "Hide activity log" : "Show activity log";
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
