const statusEl = document.getElementById("statusBar");

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.className = isError ? "status error" : "status";
}

function isStitchUrl(url) {
  return Boolean(url && url.startsWith("https://stitch.google.com/"));
}

function withTimeout(promise, ms, errMsg) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(errMsg)), ms))
  ]);
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getCheckedItems() {
  return Array.from(document.querySelectorAll("#fileList input[type='checkbox']:checked"))
    .map(box => ({
      path: box.value,
      sha: box.dataset.sha || ""
    }));
}

function renderFileList(files, selectedPaths = []) {
  const listEl = document.getElementById("fileList");
  listEl.innerHTML = "";

  if (!files || files.length === 0) {
    listEl.innerHTML = `<p class="hint">点击“刷新文件列表”加载私有仓库文件</p>`;
    return;
  }

  const selectedSet = new Set(selectedPaths);
  files.forEach((file, idx) => {
    const div = document.createElement("div");
    div.className = "file-item";
    const inputId = `f_${file.sha || idx}`;
    const checkedAttr = selectedSet.has(file.path) ? "checked" : "";
    const sizeText = formatBytes(file.size);

    div.innerHTML = `
      <input type="checkbox" value="${file.path}" data-sha="${file.sha || ""}" id="${inputId}" ${checkedAttr}>
      <label for="${inputId}" title="${file.path}">${file.path}</label>
      <span class="file-size">${sizeText}</span>
    `;

    const checkbox = div.querySelector("input[type='checkbox']");
    checkbox.addEventListener("change", async () => {
      const currentPaths = getCheckedItems().map(i => i.path);
      await browser.storage.local.set({ selectedFiles: currentPaths });
    });

    listEl.appendChild(div);
  });
}

// 初始化加载已保存的配置、文件列表、勾选状态与导出路径
document.addEventListener("DOMContentLoaded", async () => {
  const data = await browser.storage.local.get([
    "ghToken",
    "ghOwner",
    "ghRepo",
    "ghBranch",
    "cachedFiles",
    "selectedFiles",
    "exportPath"
  ]);

  if (data.ghToken) document.getElementById("ghToken").value = data.ghToken;
  if (data.ghOwner) document.getElementById("ghOwner").value = data.ghOwner;
  if (data.ghRepo) document.getElementById("ghRepo").value = data.ghRepo;
  if (data.ghBranch) document.getElementById("ghBranch").value = data.ghBranch;
  if (data.exportPath) document.getElementById("exportPath").value = data.exportPath;
  if (!data.ghToken) document.getElementById("configSection").open = true;

  if (Array.isArray(data.cachedFiles) && data.cachedFiles.length > 0) {
    renderFileList(data.cachedFiles, data.selectedFiles || []);
    const count = (data.selectedFiles || []).length;
    setStatus(`已恢复 ${data.cachedFiles.length} 个文件（已选 ${count} 项）`);
  }
});

// 实时保存导出路径输入
document.getElementById("exportPath").addEventListener("input", async (e) => {
  await browser.storage.local.set({ exportPath: e.target.value });
});

// 保存配置
document.getElementById("saveConfigBtn").addEventListener("click", async () => {
  const config = {
    ghToken: document.getElementById("ghToken").value.trim(),
    ghOwner: document.getElementById("ghOwner").value.trim(),
    ghRepo: document.getElementById("ghRepo").value.trim(),
    ghBranch: document.getElementById("ghBranch").value.trim() || "main"
  };
  await browser.storage.local.set(config);
  setStatus("GitHub 配置已保存");
});

// 加载仓库文件树并缓存
document.getElementById("loadFilesBtn").addEventListener("click", async () => {
  const config = await getConfig();
  if (!config) return;

  setStatus("正在读取仓库文件...");
  const res = await browser.runtime.sendMessage({
    action: "GITHUB_GET_TREE",
    payload: config
  });

  if (!res.success) return setStatus(res.error, true);

  const previousSelected = getCheckedItems().map(i => i.path);
  renderFileList(res.files, previousSelected);
  await browser.storage.local.set({
    cachedFiles: res.files,
    selectedFiles: previousSelected
  });
  setStatus(`共加载 ${res.files.length} 个文件`);
});

// 1. 将选中的 GitHub 文件上传到当前打开的 Stitch 标签页
document.getElementById("sendToStitchBtn").addEventListener("click", async () => {
  const config = await getConfig();
  if (!config) return;

  const selectedItems = getCheckedItems();
  if (selectedItems.length === 0) return setStatus("请先勾选至少一个文件", true);

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || !isStitchUrl(tab.url)) {
    return setStatus("请先切换到打开的 https://stitch.google.com/ 页面标签页！", true);
  }

  try {
    const downloadedFiles = [];

    for (let i = 0; i < selectedItems.length; i++) {
      const item = selectedItems[i];
      setStatus(`正在下载 (${i + 1}/${selectedItems.length}): ${item.path}...`);

      const fileRes = await withTimeout(
        browser.runtime.sendMessage({
          action: "GITHUB_GET_FILE",
          payload: { ...config, path: item.path, sha: item.sha }
        }),
        60000,
        `下载文件超时 (60s): ${item.path}`
      );

      if (!fileRes || !fileRes.success) {
        throw new Error(fileRes?.error || `下载失败: ${item.path}`);
      }
      downloadedFiles.push(fileRes);
    }

    setStatus(`已下载 ${downloadedFiles.length} 个文件，正在注入 Stitch...`);

    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["/content.js"]
    }).catch(() => {});

    const injectRes = await withTimeout(
      browser.tabs.sendMessage(tab.id, {
        action: "INJECT_FILES_TO_STITCH",
        files: downloadedFiles
      }),
      20000,
      "向 Stitch 页面注入文件超时"
    );

    if (injectRes && injectRes.success) {
      setStatus(`成功将 ${downloadedFiles.length} 个文件注入 Stitch！`);
    } else {
      throw new Error(injectRes?.error || "注入 Stitch 失败");
    }
  } catch (err) {
    setStatus(`上传中断: ${err.message}`, true);
  }
});

// 2A. 提取 Stitch 内容并上传到 GitHub 私有仓库
document.getElementById("exportToGithubBtn").addEventListener("click", async () => {
  const config = await getConfig();
  if (!config) return;

  const extracted = await fetchStitchData();
  if (!extracted) return;

  const path = document.getElementById("exportPath").value.trim() || `stitch-exports/${extracted.suggestedFilename}`;
  setStatus("正在推送到 GitHub 私有仓库...");

  const pushRes = await browser.runtime.sendMessage({
    action: "GITHUB_PUSH_FILE",
    payload: {
      ...config,
      path,
      content: extracted.content,
      message: `Add Stitch generated design: ${path}`
    }
  });

  if (pushRes.success) {
    setStatus(`成功推送到 GitHub: ${path}`);
  } else {
    setStatus(pushRes.error, true);
  }
});

// 2B. 提取 Stitch 内容并保存到本地磁盘
document.getElementById("exportToLocalBtn").addEventListener("click", async () => {
  const extracted = await fetchStitchData();
  if (!extracted) return;

  const rawPath = document.getElementById("exportPath").value.trim();
  const filename = rawPath ? rawPath.split("/").pop() : extracted.suggestedFilename;

  const saveRes = await browser.runtime.sendMessage({
    action: "SAVE_TO_LOCAL",
    payload: { filename, content: extracted.content }
  });

  if (saveRes.success) {
    setStatus(`已触发本地下载: ${filename}`);
  } else {
    setStatus(saveRes.error, true);
  }
});

// 辅助函数：从当前 Stitch 标签页抓取数据
async function fetchStitchData() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || !isStitchUrl(tab.url)) {
    setStatus("当前标签页不是 https://stitch.google.com/ 页面！", true);
    return null;
  }

  await browser.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["/content.js"]
  }).catch(() => {});

  const res = await browser.tabs.sendMessage(tab.id, { action: "EXTRACT_FROM_STITCH" });
  if (!res || !res.success) {
    setStatus(res?.error || "提取 Stitch 生成内容失败", true);
    return null;
  }
  return res;
}

async function getConfig() {
  const config = {
    token: document.getElementById("ghToken").value.trim(),
    owner: document.getElementById("ghOwner").value.trim(),
    repo: document.getElementById("ghRepo").value.trim(),
    branch: document.getElementById("ghBranch").value.trim() || "main"
  };
  if (!config.token || !config.owner || !config.repo) {
    setStatus("请先填写完整的 GitHub Token、Owner 和 Repo", true);
    return null;
  }
  return config;
}
