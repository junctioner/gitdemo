if (!window.__stitchGitHubSyncLoaded) {
  window.__stitchGitHubSyncLoaded = true;
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "INJECT_FILES_TO_STITCH") {
      injectFilesToStitch(message.files || [])
        .then((info) => sendResponse({ success: true, info }))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true;
    }
    if (message.action === "EXTRACT_FROM_STITCH") {
      try {
        sendResponse(extractGeneratedContent());
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      return true;
    }
  });
}

async function injectFilesToStitch(files) {
  if (!files.length) throw new Error("No files to inject");
  const transfer = new DataTransfer();
  for (const file of files) {
    const binary = atob(file.base64Content);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    transfer.items.add(new File([bytes], file.name, { type: guessMimeType(file.name) }));
  }
  const input = document.querySelector('input[type="file"]');
  if (input) {
    input.files = transfer.files;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return "Injected through the file picker";
  }
  const target = document.querySelector("textarea, [contenteditable=true]") || document.body;
  target.focus();
  for (const type of ["dragenter", "dragover", "drop"]) {
    target.dispatchEvent(
      new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer })
    );
  }
  target.dispatchEvent(
    new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer })
  );
  return "Drag-and-drop and paste events dispatched; acceptance depends on the current Stitch UI";
}

function extractGeneratedContent() {
  const blocks = Array.from(document.querySelectorAll("pre code, code"));
  blocks.sort((a, b) => b.innerText.length - a.innerText.length);
  if (blocks.length && blocks[0].innerText.trim().length > 50) {
    const content = blocks[0].innerText;
    const react = content.includes("import React") || content.includes("export default");
    return {
      success: true,
      suggestedFilename: react ? "StitchDesign.tsx" : "stitch-design.html",
      content,
    };
  }
  const frame = document.querySelector("iframe");
  if (frame && frame.srcdoc)
    return { success: true, suggestedFilename: "stitch-preview.html", content: frame.srcdoc };
  return { success: false, error: "No code detected. Generate content in Stitch and open Code View first." };
}

function guessMimeType(filename) {
  const ext = filename.split(".").pop().toLowerCase();
  return (
    {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      gif: "image/gif",
      svg: "image/svg+xml",
      md: "text/markdown",
      markdown: "text/markdown",
      txt: "text/plain",
      json: "application/json",
      html: "text/html",
      css: "text/css",
      js: "application/javascript",
      ts: "text/plain",
      tsx: "text/plain",
      pdf: "application/pdf",
      zip: "application/zip",
    }[ext] || "application/octet-stream"
  );
}
