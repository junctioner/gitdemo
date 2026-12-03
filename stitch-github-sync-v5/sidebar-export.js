/* Stitch project asset selection and export to GitHub. */
async function fetchStitchData() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || !isStitchUrl(tab.url)) {
    setStatus("The current tab is not Stitch", true);
    return null;
  }
  await browser.scripting
    .executeScript({ target: { tabId: tab.id }, files: ["/content.js"] })
    .catch(() => {});
  const r = await browser.tabs.sendMessage(tab.id, { action: "EXTRACT_FROM_STITCH" });
  if (!r || !r.success) {
    setStatus(r?.error || "Extraction failed", true);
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

function isAllowedStitchAssetUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" &&
      (host === "storage.googleapis.com" ||
       host === "googleusercontent.com" ||
       host.endsWith(".googleusercontent.com"));
  } catch (_) {
    return false;
  }
}

async function fetchExportAsset(url) {
  const maxFileBytes = 25 * 1024 * 1024;
  if (!isAllowedStitchAssetUrl(url)) {
    throw new Error("The asset URL is not from an approved Google download host");
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  let reader;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("Failed to download asset: HTTP " + response.status);
    const declaredSize = Number(response.headers.get("content-length") || 0);
    if (Number.isFinite(declaredSize) && declaredSize > maxFileBytes) {
      await response.body?.cancel?.();
      throw new Error("File exceeds the extension's 25 MB per-file export limit");
    }

    // Enforce the limit while receiving bytes, including chunked responses without Content-Length.
    if (response.body && typeof response.body.getReader === "function") {
      reader = response.body.getReader();
      const chunks = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxFileBytes) {
          await reader.cancel("Export file exceeds 25 MB");
          throw new Error("File exceeds the extension's 25 MB per-file export limit");
        }
        chunks.push(value);
      }
      const result = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return result.buffer;
    }

    // Compatibility fallback for browsers without a readable response stream.
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxFileBytes) {
      throw new Error("File exceeds the extension's 25 MB per-file export limit");
    }
    return buffer;
  } catch (error) {
    if (error && error.name === "AbortError") throw new Error("Asset download timed out after 30 seconds");
    throw error;
  } finally {
    if (reader) {
      try { reader.releaseLock(); } catch (_) {}
    }
    clearTimeout(timeoutId);
  }
}

function uniqueExportItems(items) {
  const used = new Set();
  return items.map((item) => {
    const original = item.fileName || "stitch-export";
    const dot = original.lastIndexOf(".");
    const stem = dot > 0 ? original.slice(0, dot) : original;
    const extension = dot > 0 ? original.slice(dot) : "";
    let candidate = original;
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) {
      candidate = stem + " (" + suffix++ + ")" + extension;
    }
    used.add(candidate.toLowerCase());
    return { ...item, fileName: candidate };
  });
}

function updateExportProgress(completed, total) {
  const progress = $("exportProgress");
  const text = $("exportProgressText");
  if (!progress || !text) return;
  progress.max = Math.max(1, total || 1);
  progress.value = Math.min(completed || 0, progress.max);
  text.textContent = total
    ? "Exporting… " + Math.round((completed / total) * 100) + "% (" + completed + "/" + total + ")"
    : "";
  progress.hidden = !total;
  text.hidden = !total;
}

async function exportSelectedProjectItems() {
  const selected = uniqueExportItems(projectExportItems.filter((item) => item.selected));
  if (!selected.length) return setStatus("Select Stitch assets to export first", true);
  const config = await getConfig();
  if (!config) return;
  if (!config.token) return setStatus("A Personal Access Token is required to export to GitHub", true);
  const rawDirectory = ($("exportPath").value.trim() || "stitch-exports").replace(/^\/+|\/+$/g, "");
  const directoryParts = rawDirectory.split("/").filter(Boolean);
  if (directoryParts.some((part) => part === "." || part === ".." || part.includes("\\") || /[\x00-\x1f]/.test(part))) {
    return setStatus("Destination folder contains an invalid path segment", true);
  }
  const directory = directoryParts.join("/");
  const button = $("exportToGithubBtn");
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Exporting…";
  let succeeded = 0;
  updateExportProgress(0, selected.length);
  try {
    for (let index = 0; index < selected.length; index++) {
      const item = selected[index];
      const path = (directory ? directory + "/" : "") + item.fileName;
      try {
        let base64Content;
        if (item.kind === "text") {
          const textBytes = new TextEncoder().encode(item.content || "");
          if (textBytes.byteLength > 25 * 1024 * 1024) {
            throw new Error("File exceeds the extension's 25 MB per-file export limit");
          }
          base64Content = bytesToBase64(textBytes.buffer);
        } else {
          const buffer = await fetchExportAsset(item.url);
          base64Content = bytesToBase64(buffer);
        }
        const result = await browser.runtime.sendMessage({
          action: "GITHUB_PUSH_FILE",
          payload: { ...config, path, base64Content, message: "Export Stitch artifact: " + path },
        });
        if (!result || !result.success) throw new Error(result?.error || "Failed to write to GitHub");
        succeeded++;
        apiLog("Exported successfully: " + path);
      } catch (error) {
        apiLog("Export failed: " + path + " · " + (error.message || String(error)));
      }
      updateExportProgress(index + 1, selected.length);
    }
    setStatus("Export complete: " + succeeded + " / " + selected.length + " items", succeeded === selected.length ? false : true);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
    updateExportProgress(0, 0);
  }
}

$("exportToGithubBtn").addEventListener("click", exportSelectedProjectItems);
let exportListRequested = false;
$("refreshProjectExportBtn").addEventListener("click", async () => {
  // 点击刷新时再检查当前活动标签页；仅当输入框和已保存配置均为空时才自动提取。
  const projectId = await resolveProjectId();
  if (!projectId) {
    const message =
      "This tab is not a Stitch project page. Open a Stitch project page or enter the Project ID manually";
    if ($("authStatus")) $("authStatus").textContent = message;
    $("screensStatus").textContent = message;
    $("exportItemsStatus").textContent = message;
    return;
  }

  exportListRequested = true;
  $("refreshProjectExportBtn").textContent = "Refresh list";
  await refreshProjectScreens();
});
$("selectAllExportCheckbox").addEventListener("change", () => {
  const shouldSelectAll = $("selectAllExportCheckbox").checked;
  projectExportItems.forEach((item) => { item.selected = shouldSelectAll; });
  renderExportItems();
});

