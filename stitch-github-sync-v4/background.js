browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case "GITHUB_GET_TREE":
      getRepoTree(message.payload).then(sendResponse);
      return true;
    case "GITHUB_GET_FILE":
      getFileContent(message.payload).then(sendResponse);
      return true;
    case "GITHUB_PUSH_FILE":
      pushFileToRepo(message.payload).then(sendResponse);
      return true;
    case "SAVE_TO_LOCAL":
      saveToLocalDisk(message.payload).then(sendResponse);
      return true;
  }
});

// 1. 获取私有仓库文件列表（包含每个文件的 sha 和 size）
async function getRepoTree({ token, owner, repo, branch = "main" }) {
  try {
    const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json"
      }
    });
    if (!res.ok) throw new Error(`GitHub API 错误: ${res.status}`);
    const data = await res.json();
    const files = (data.tree || []).filter(item => item.type === "blob");
    return { success: true, files };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// 2. 通过 Git Blobs API 获取单个文件内容（支持最大 100MB 文件）
async function getFileContent({ token, owner, repo, path, sha, branch = "main" }) {
  try {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json"
    };

    let fileSha = sha;

    if (!fileSha) {
      const treeRes = await getRepoTree({ token, owner, repo, branch });
      if (!treeRes.success) throw new Error(treeRes.error);
      const matched = treeRes.files.find(f => f.path === path);
      if (!matched) throw new Error(`未在仓库中找到文件: ${path}`);
      fileSha = matched.sha;
    }

    const blobUrl = `https://api.github.com/repos/${owner}/${repo}/git/blobs/${fileSha}`;
    const res = await fetch(blobUrl, { headers });
    if (!res.ok) throw new Error(`获取文件 Blob 失败 (${res.status}): ${path}`);

    const data = await res.json();
    if (!data.content) {
      throw new Error(`文件内容为空或超过 GitHub API 100MB 上限: ${path}`);
    }

    const fileName = path.split("/").pop();
    return {
      success: true,
      name: fileName,
      path: path,
      base64Content: data.content.replace(/\n/g, "")
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// 3. 上传/更新文件到 GitHub 私有仓库
async function pushFileToRepo({ token, owner, repo, path, content, message, branch = "main" }) {
  try {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodedPath}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json"
    };

    let sha = null;
    const checkRes = await fetch(`${url}?ref=${branch}`, { headers });
    if (checkRes.ok) {
      const existingData = await checkRes.json();
      sha = existingData.sha;
    }

    const base64Content = btoa(unescape(encodeURIComponent(content)));

    const body = {
      message: message || `Sync from Stitch: ${path}`,
      content: base64Content,
      branch: branch
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(url, {
      method: "PUT",
      headers,
      body: JSON.stringify(body)
    });

    if (!putRes.ok) {
      const errData = await putRes.json();
      throw new Error(errData.message || `上传失败: ${putRes.status}`);
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// 4. 保存到本地磁盘
async function saveToLocalDisk({ filename, content }) {
  try {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    await browser.downloads.download({
      url: url,
      filename: filename,
      saveAs: true
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
