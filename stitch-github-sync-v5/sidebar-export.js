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

async function exportSelectedProjectItems() {
  const selected = projectExportItems.filter((item) => item.selected);
  if (!selected.length) return setStatus("Select Stitch assets to export first", true);
  const config = await getConfig();
  if (!config) return;
  if (!config.token) return setStatus("A Personal Access Token is required to export to GitHub", true);
  const directory = ($("exportPath").value.trim() || "stitch-exports").replace(/^\/+|\/+$/g, "");
  const button = $("exportToGithubBtn");
  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = "Exporting…";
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
          if (!response.ok) throw new Error("Failed to download asset: HTTP " + response.status);
          base64Content = bytesToBase64(await response.arrayBuffer());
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
    }
    setStatus("Export complete: " + succeeded + " / " + selected.length + " items", succeeded === selected.length ? false : true);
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

