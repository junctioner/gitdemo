// 默认配置（可在 Popup 中覆盖，或由嗅探器自动更新）
let authState = {
  apiEndpoint: "https://stitch.google.com/api/v1/assets/upload", // 实际端点会自动从网络请求中捕获更新
  graphqlEndpoint: "https://stitch.google.com/graphql",
  authorization: "",
  apiKey: "",
  authUser: "0",
  capturedHeaders: {}
};

// 初始化加载本地存储的配置
browser.storage.local.get(["stitchAuthConfig"]).then((res) => {
  if (res.stitchAuthConfig) {
    authState = { ...authState, ...res.stitchAuthConfig };
  }
});

// 1. 自动嗅探 Stitch 页面的请求头（捕获 SAPISIDHASH / Bearer Token / X-Goog-Api-Key）
browser.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    if (!details.requestHeaders) return;

    let updated = false;
    const headersMap = {};

    for (const h of details.requestHeaders) {
      const name = h.name.toLowerCase();
      headersMap[h.name] = h.value;

      if (name === "authorization" && h.value) {
        authState.authorization = h.value;
        updated = true;
      }
      if (name === "x-goog-api-key" && h.value) {
        authState.apiKey = h.value;
        updated = true;
      }
      if (name === "x-goog-authuser" && h.value) {
        authState.authUser = h.value;
      }
    }

    // 记录疑似上传或 GraphQL 端点供参考
    if (details.url.includes("graphql")) {
      authState.graphqlEndpoint = details.url;
      updated = true;
    } else if (details.url.includes("upload") || details.url.includes("media") || details.url.includes("assets")) {
      authState.apiEndpoint = details.url;
      updated = true;
    }

    if (updated) {
      authState.capturedHeaders = headersMap;
      browser.storage.local.set({ stitchAuthConfig: authState });
    }
  },
  {
    urls: [
      "https://stitch.google.com/*",
      "https://clients6.google.com/*",
      "https://*.googleapis.com/*"
    ]
  },
  ["requestHeaders"]
);

// 2. 动态生成 SAPISIDHASH（当仅有 Cookie 无现成 Header 时的兜底方案）
async function generateSapisidHash(origin = "https://stitch.google.com") {
  const cookie = await browser.cookies.get({
    url: origin,
    name: "SAPISID"
  }) || await browser.cookies.get({
    url: origin,
    name: "__Secure-3PAPISID"
  });

  if (!cookie || !cookie.value) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const raw = `${timestamp} ${cookie.value} ${origin}`;
  const msgBuffer = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest("SHA-1", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

  return `SAPISIDHASH ${timestamp}_${hashHex}`;
}

// 3. 构建通用鉴权请求头
async function buildHeaders(customConfig = {}) {
  const cfg = { ...authState, ...customConfig };
  const headers = {
    "X-Goog-AuthUser": cfg.authUser || "0",
    "Origin": "https://stitch.google.com",
    "Referer": "https://stitch.google.com/"
  };

  if (cfg.apiKey) {
    headers["X-Goog-Api-Key"] = cfg.apiKey;
  }

  if (cfg.authorization) {
    headers["Authorization"] = cfg.authorization;
  } else {
    // 尝试用当前 Session Cookie 自动签发 SAPISIDHASH
    const sapisidAuth = await generateSapisidHash();
    if (sapisidAuth) {
      headers["Authorization"] = sapisidAuth;
    }
  }

  return headers;
}

// 4. REST API 上传（支持大文件 Markdown / 图片二进制流）
async function uploadViaRest({ fileName, mimeType, arrayBuffer, projectId, customEndpoint }) {
  const endpoint = customEndpoint || authState.apiEndpoint;
  const headers = await buildHeaders();

  const blob = new Blob([arrayBuffer], { type: mimeType });
  const formData = new FormData();
  formData.append("file", blob, fileName);
  if (projectId) {
    formData.append("projectId", projectId);
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers, // 注意：不要手动设置 Content-Type，让浏览器自动生成 multipart boundary
    credentials: "include", // 携带 Firefox 当前的 Session Cookie
    body: formData
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text.slice(0, 300)}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    return { rawResponse: text };
  }
}

// 5. GraphQL API 上传（适用于将 Markdown 文本或 Base64 图片直接写入项目上下文/Prompt）
async function uploadViaGraphQL({ fileName, mimeType, contentBase64, textContent, projectId, customEndpoint }) {
  const endpoint = customEndpoint || authState.graphqlEndpoint;
  const headers = await buildHeaders();
  headers["Content-Type"] = "application/json";

  // 构造通用的 GraphQL Mutation 载荷（可根据实际抓包的 operationName 调整）
  const isMarkdown = fileName.endsWith(".md") || mimeType.includes("markdown") || mimeType.includes("text");

  const payload = {
    operationName: "UploadProjectAsset",
    variables: {
      input: {
        projectId: projectId || null,
        fileName: fileName,
        mimeType: mimeType,
        // 文本类（MD）可直接传 utf8 文本，图片传 base64
        textData: isMarkdown ? textContent : undefined,
        base64Data: !isMarkdown ? contentBase64 : undefined
      }
    },
    query: `
      mutation UploadProjectAsset($input: UploadProjectAssetInput!) {
        uploadProjectAsset(input: $input) {
          assetId
          url
          status
        }
      }
    `
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok || data.errors) {
    throw new Error(JSON.stringify(data.errors || data));
  }
  return data;
}

// 监听来自 Popup 的指令
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_AUTH_STATE") {
    sendResponse({ success: true, authState });
    return false;
  }

  if (message.type === "SAVE_AUTH_CONFIG") {
    authState = { ...authState, ...message.config };
    browser.storage.local.set({ stitchAuthConfig: authState }).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === "UPLOAD_FILES") {
    (async () => {
      const results = [];
      for (const file of message.files) {
        try {
          let res;
          if (message.mode === "graphql") {
            res = await uploadViaGraphQL({
              ...file,
              projectId: message.projectId,
              customEndpoint: message.endpoint
            });
          } else {
            res = await uploadViaRest({
              ...file,
              projectId: message.projectId,
              customEndpoint: message.endpoint
            });
          }
          results.push({ fileName: file.fileName, status: "success", data: res });
        } catch (err) {
          results.push({ fileName: file.fileName, status: "error", error: err.message });
        }
      }
      sendResponse({ success: true, results });
    })();
    return true; // 保持异步消息通道开启
  }
});
