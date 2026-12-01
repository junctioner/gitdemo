const authStatusEl = document.getElementById("authStatus");
const apiModeEl = document.getElementById("apiMode");
const endpointInput = document.getElementById("endpointInput");
const tokenInput = document.getElementById("tokenInput");
const projectIdInput = document.getElementById("projectIdInput");
const fileInput = document.getElementById("fileInput");
const logEl = document.getElementById("log");

function appendLog(msg) {
  const time = new Date().toLocaleTimeString();
  logEl.textContent = `[${time}] ${msg}\n` + logEl.textContent;
}

// 初始化回显已捕获的凭证状态
browser.runtime.sendMessage({ type: "GET_AUTH_STATE" }).then((res) => {
  if (!res || !res.authState) return;
  const { authorization, apiEndpoint, graphqlEndpoint } = res.authState;

  if (authorization) {
    authStatusEl.textContent = `已捕获凭证 (${authorization.slice(0, 18)}...)`;
    authStatusEl.classList.remove("status-warn");
    tokenInput.value = authorization;
  } else {
    authStatusEl.textContent = "未检测到活跃 Header，将使用 Cookie 自动签发";
  }

  endpointInput.value = apiModeEl.value === "graphql" ? graphqlEndpoint : apiEndpoint;
});

// 切换模式时自动更新默认端点
apiModeEl.addEventListener("change", () => {
  browser.runtime.sendMessage({ type: "GET_AUTH_STATE" }).then((res) => {
    if (!res || !res.authState) return;
    endpointInput.value =
      apiModeEl.value === "graphql"
        ? res.authState.graphqlEndpoint
        : res.authState.apiEndpoint;
  });
});

// 保存手动修改的配置
document.getElementById("saveBtn").addEventListener("click", () => {
  const config = {
    authorization: tokenInput.value.trim(),
  };
  if (apiModeEl.value === "graphql") {
    config.graphqlEndpoint = endpointInput.value.trim();
  } else {
    config.apiEndpoint = endpointInput.value.trim();
  }

  browser.runtime.sendMessage({ type: "SAVE_AUTH_CONFIG", config }).then(() => {
    appendLog("配置已保存。");
  });
});

// 读取文件为 ArrayBuffer / Text / Base64
function readFilePayload(file) {
  return new Promise((resolve, reject) => {
    const isMarkdown =
      file.name.toLowerCase().endsWith(".md") ||
      file.type === "text/markdown" ||
      file.type === "text/plain";

    const reader = new FileReader();
    reader.onload = () => {
      const arrayBuffer = reader.result;
      let textContent = "";
      let contentBase64 = "";

      if (isMarkdown) {
        textContent = new TextDecoder("utf-8").decode(arrayBuffer);
      } else {
        // 分块转 Base64，避免大图片导致栈溢出
        const bytes = new Uint8Array(arrayBuffer);
        let binary = "";
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
        }
        contentBase64 = btoa(binary);
      }

      resolve({
        fileName: file.name,
        mimeType: file.type || (isMarkdown ? "text/markdown" : "application/octet-stream"),
        arrayBuffer,
        textContent,
        contentBase64
      });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

// 触发上传
document.getElementById("uploadBtn").addEventListener("click", async () => {
  const files = Array.from(fileInput.files);
  if (files.length === 0) {
    appendLog("请先选择至少一个 .md 或图片文件。");
    return;
  }

  appendLog(`开始读取 ${files.length} 个文件...`);

  try {
    const preparedFiles = await Promise.all(files.map(readFilePayload));
    appendLog(`正在向 ${endpointInput.value} 发送请求...`);

    const response = await browser.runtime.sendMessage({
      type: "UPLOAD_FILES",
      mode: apiModeEl.value,
      endpoint: endpointInput.value.trim(),
      projectId: projectIdInput.value.trim(),
      files: preparedFiles
    });

    if (response && response.results) {
      for (const item of response.results) {
        if (item.status === "success") {
          appendLog(`✅ [${item.fileName}] 上传成功: ${JSON.stringify(item.data)}`);
        } else {
          appendLog(`❌ [${item.fileName}] 失败: ${item.error}`);
        }
      }
    }
  } catch (err) {
    appendLog(`❌ 执行异常: ${err.message}`);
  }
});
