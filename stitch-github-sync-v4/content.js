if (!window.__stitchGitHubSyncLoaded) {
  window.__stitchGitHubSyncLoaded = true;

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "INJECT_FILES_TO_STITCH") {
      injectFilesToStitch(message.files || [])
        .then(info => sendResponse({ success: true, info }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;
    }

    if (message.action === "EXTRACT_FROM_STITCH") {
      try {
        const extracted = extractGeneratedContent();
        sendResponse(extracted);
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      return true;
    }
  });
}

// 将 Base64 文件列表转换为 File 对象并注入 Stitch 页面
async function injectFilesToStitch(files) {
  if (!files.length) {
    throw new Error("没有可注入的文件");
  }

  const dataTransfer = new DataTransfer();
  for (const file of files) {
    const binaryStr = atob(file.base64Content);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const fileObj = new File([bytes], file.name, { type: guessMimeType(file.name) });
    dataTransfer.items.add(fileObj);
  }

  // 1. 优先尝试直接写入页面的 file input（若存在）
  const fileInput = document.querySelector('input[type="file"]');
  if (fileInput) {
    fileInput.files = dataTransfer.files;
    fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    return "已通过文件选择器注入";
  }

  // 2. 向输入框或页面派发拖拽与粘贴事件
  const target =
    document.querySelector("textarea") ||
    document.querySelector('[contenteditable="true"]') ||
    document.body;

  target.focus();

  for (const type of ["dragenter", "dragover", "drop"]) {
    target.dispatchEvent(
      new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        dataTransfer
      })
    );
  }

  target.dispatchEvent(
    new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: dataTransfer
    })
  );

  return "已通过拖拽与粘贴事件注入";
}

// 从 Stitch 页面提取生成的 HTML / React / CSS 代码
function extractGeneratedContent() {
  const codeBlocks = Array.from(document.querySelectorAll("pre code, code"));
  codeBlocks.sort((a, b) => b.innerText.length - a.innerText.length);

  if (codeBlocks.length > 0 && codeBlocks[0].innerText.trim().length > 50) {
    const codeText = codeBlocks[0].innerText;
    const isReact = codeText.includes("import React") || codeText.includes("export default");
    return {
      success: true,
      suggestedFilename: isReact ? "StitchDesign.tsx" : "stitch-design.html",
      content: codeText
    };
  }

  const previewIframe = document.querySelector("iframe");
  if (previewIframe && previewIframe.srcdoc) {
    return {
      success: true,
      suggestedFilename: "stitch-preview.html",
      content: previewIframe.srcdoc
    };
  }

  return {
    success: false,
    error: "未检测到已生成的代码。请先在 Stitch 中生成并打开代码视图（Code View）。"
  };
}

function guessMimeType(filename) {
  const ext = filename.split(".").pop().toLowerCase();
  const map = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    svg: "image/svg+xml",
    md: "text/markdown",
    txt: "text/plain",
    json: "application/json",
    html: "text/html",
    css: "text/css",
    js: "application/javascript",
    ts: "text/plain",
    tsx: "text/plain",
    pdf: "application/pdf",
    zip: "application/zip"
  };
  return map[ext] || "application/octet-stream";
}
