/* GitHub connection settings, repository picker, and repository file selection. */
const $ = (id) => document.getElementById(id);
const statusEl = $("statusBar");
function setStatus(msg, error = false) {
  statusEl.textContent = msg;
  statusEl.className = error ? "status error" : "status";
}
function isStitchUrl(url) {
  return Boolean(url && url.startsWith("https://stitch.google.com/"));
}

// 仅在 Project ID 未配置时，从当前活动的 Stitch 标签页 URL 提取Project ID。
async function resolveProjectId() {
  const input = $("projectIdInput");
  const existing = input.value.trim() || String(apiState.projectId || "").trim();
  if (existing) {
    if (!input.value.trim()) input.value = existing;
    return existing;
  }

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab || !isStitchUrl(tab.url)) {
      if ($("authStatus")) {
        $("authStatus").textContent =
          "This tab is not a Stitch project page. Open a Stitch project page or enter the Project ID manually";
      }
      return "";
    }

    const url = new URL(tab.url);
    const queryId = url.searchParams.get("projectId") || url.searchParams.get("project");
    const pathParts = url.pathname.split("/").filter(Boolean);
    const projectsIndex = pathParts.findIndex((part) => part.toLowerCase() === "projects");
    const pathId = projectsIndex >= 0 ? pathParts[projectsIndex + 1] : "";
    const projectId = String(queryId || pathId || "").trim();
    if (!projectId) {
      if ($("authStatus")) {
        $("authStatus").textContent =
          "Stitch Project ID not detected. Open a specific project page or enter the Project ID manually";
      }
      return "";
    }

    input.value = projectId;
    if ($("authStatus")) {
      $("authStatus").textContent =
        (apiState.hasApiKey ? "API Key saved" : "API Key not configured") +
        " · Project ID detected from the current Stitch page";
    }
    return projectId;
  } catch (error) {
    console.warn("Failed to get Project ID from the current Stitch page: ", error);
    return "";
  }
}
function formatBytes(n) {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  return (n / 1048576).toFixed(2) + " MB";
}

let availableRepos = [];
let activeRepoIndex = -1;
let ownerValid = false,
  repoValid = false,
  ownerValidationSeq = 0,
  repoValidationSeq = 0,
  ownerLoadTimer = null;
function setFieldStatus(id, message, error = false) {
  const el = $(id);
  if (el) {
    el.textContent = message;
    el.className = error ? "field-status error" : "field-status";
  }
}
function updateDependencyState() {
  $("ghRepo").disabled = !ownerValid;
  $("loadReposBtn").disabled = !ownerValid;
  $("ghBranch").disabled = !repoValid;
}
function clearRepoState() {
  repoValid = false;
  availableRepos = [];
  $("ghRepo").value = "";
  $("ghBranch").value = "";
  $("branchOptions").replaceChildren();
  closeRepoOptions();
  setFieldStatus("repoStatus", "Waiting to load repository list");
  setFieldStatus("branchStatus", "Branches load automatically after selecting a repository");
  updateDependencyState();
}
function closeRepoOptions() {
  const input = $("ghRepo"),
    list = $("repoOptions");
  if (!input || !list) return;
  list.hidden = true;
  input.setAttribute("aria-expanded", "false");
  activeRepoIndex = -1;
}
function renderRepoOptions(query = "") {
  const input = $("ghRepo"),
    list = $("repoOptions");
  if (!input || !list) return;
  const q = query.trim().toLowerCase();
  const matches = availableRepos.filter(
    (r) =>
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.full_name.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
  );
  list.textContent = "";
  if (!matches.length) {
    const empty = document.createElement("div");
    empty.className = "repo-empty";
    empty.textContent = "No matching repositories";
    list.append(empty);
  } else
    matches.slice(0, 100).forEach((r) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "repo-option";
      option.setAttribute("role", "option");
      const name = document.createElement("span");
      name.className = "repo-option-name";
      name.textContent = r.full_name;
      const meta = document.createElement("small");
      meta.textContent = (r.private ? "Private" : "Public") + " · " + (r.default_branch || "main");
      option.append(name, meta);
      option.addEventListener("mousedown", (e) => e.preventDefault());
      option.addEventListener("click", () => selectRepo(r));
      list.append(option);
    });
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
  activeRepoIndex = -1;
}
async function loadRepositories({ restoreSelection = false } = {}) {
  const owner = $("ghOwner").value.trim(),
    token = $("ghToken").value.trim(),
    seq = ownerValidationSeq;
  if (!owner) return;
  const button = $("loadReposBtn");
  button.disabled = true;
  button.textContent = "Loading…";
  setFieldStatus("repoStatus", token ? "Loading repositories accessible to this Owner…" : "Loading public repositories…");
  try {
    const result = await browser.runtime.sendMessage({
      action: "GITHUB_LIST_REPOS",
      payload: { token, owner },
    });
    if (seq !== ownerValidationSeq) return;
    if (!result?.success) throw new Error(result?.error || "Failed to load repository list");
    availableRepos = result.repos || [];
    ownerValid = true;
    setFieldStatus("ownerStatus", "✓ Valid Owner: " + owner);
    setFieldStatus(
      "repoStatus",
      "Loaded " +
        availableRepos.length +
        (token ? " accessible repositories" : " public repositories") +
        "; enter a keyword to filter" +
        (result.truncated ? " · " + result.warning : "")
    );
    updateDependencyState();
    if (restoreSelection) {
      closeRepoOptions();
      const savedRepo = $("ghRepo").value.trim();
      if (savedRepo) {
        const match = availableRepos.find(
          (r) =>
            r.name.toLowerCase() === savedRepo.toLowerCase() ||
            r.full_name.toLowerCase() === savedRepo.toLowerCase()
        );
        if (match)
          await validateRepo(match.name, $("ghBranch").value.trim() || match.default_branch);
        else {
          $("ghRepo").value = "";
          $("ghBranch").value = "";
          setFieldStatus("repoStatus", "The saved repository is not in the accessible list. Please select it again", true);
        }
      }
    } else renderRepoOptions($("ghRepo").value);
  } catch (error) {
    if (seq === ownerValidationSeq) {
      ownerValid = false;
      availableRepos = [];
      setFieldStatus("ownerStatus", error.message, true);
      setFieldStatus("repoStatus", "Invalid Owner or repository list is inaccessible", true);
      updateDependencyState();
    }
  } finally {
    if (seq === ownerValidationSeq) {
      button.disabled = !ownerValid;
      button.textContent = "Reload";
    }
  }
}
function scheduleOwnerLoad() {
  clearTimeout(ownerLoadTimer);
  const owner = $("ghOwner").value.trim();
  ownerValidationSeq++;
  repoValidationSeq++;
  ownerValid = false;
  clearRepoState();
  if (!owner) {
    setFieldStatus("ownerStatus", "Enter an Owner");
    updateDependencyState();
    return;
  }
  setFieldStatus("ownerStatus", "Owner changed. Preparing to load repositories…");
  ownerLoadTimer = setTimeout(loadRepositories, 450);
}
async function validateRepo(repoName, defaultBranch = "") {
  const seq = ++repoValidationSeq,
    owner = $("ghOwner").value.trim(),
    token = $("ghToken").value.trim();
  repoValid = false;
  updateDependencyState();
  if (!ownerValid || !repoName) return false;
  setFieldStatus("repoStatus", "Validating repository…");
  const r = await browser.runtime.sendMessage({
    action: "GITHUB_VALIDATE_REPO",
    payload: { owner, repo: repoName, token },
  });
  if (seq !== repoValidationSeq) return false;
  if (!r?.success) {
    setFieldStatus("repoStatus", r?.error || "Repository validation failed", true);
    return false;
  }
  repoValid = true;
  $("ghRepo").value = r.repo.name;
  $("ghBranch").value = defaultBranch || r.repo.default_branch || "";
  updateConnectionStatus();
  setFieldStatus("repoStatus", "✓ Selected: " + r.repo.full_name);
  setFieldStatus("branchStatus", "Loading branches…");
  updateDependencyState();
  const branches = await browser.runtime.sendMessage({
    action: "GITHUB_LIST_BRANCHES",
    payload: { owner, repo: r.repo.name, token },
  });
  if (seq !== repoValidationSeq) return false;
  if (!branches?.success) {
    setFieldStatus("branchStatus", branches?.error || "Failed to load branches", true);
    return true;
  }
  const data = $("branchOptions");
  data.replaceChildren();
  branches.branches.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    data.append(option);
  });
  setFieldStatus(
    "branchStatus",
    "✓ Loaded " + branches.branches.length + " branches loaded; enter a keyword to filter" +
      (branches.truncated ? " · " + branches.warning : ""),
    Boolean(branches.truncated)
  );
  return true;
}
function selectRepo(repo) {
  $("ghRepo").value = repo.name;
  closeRepoOptions();
  validateRepo(repo.name, repo.default_branch);
}
function initRepoPicker() {
  const input = $("ghRepo"),
    button = $("loadReposBtn"),
    list = $("repoOptions");
  if (!input || !button || !list) return;
  button.addEventListener("click", loadRepositories);
  input.addEventListener("focus", () => {
    if (ownerValid) renderRepoOptions(input.value);
  });
  input.addEventListener("input", () => {
    repoValid = false;
    repoValidationSeq++;
    $("ghBranch").value = "";
    $("branchOptions").replaceChildren();
    updateDependencyState();
    setFieldStatus("repoStatus", "Select a repository from the list to load its branches");
    if (ownerValid) renderRepoOptions(input.value);
  });
  input.addEventListener("keydown", (event) => {
    const options = Array.from(list.querySelectorAll(".repo-option"));
    if (event.key === "ArrowDown" && options.length) {
      event.preventDefault();
      activeRepoIndex = Math.min(activeRepoIndex + 1, options.length - 1);
      options.forEach((el, i) => el.classList.toggle("active", i === activeRepoIndex));
    } else if (event.key === "ArrowUp" && options.length) {
      event.preventDefault();
      activeRepoIndex = Math.max(activeRepoIndex - 1, 0);
      options.forEach((el, i) => el.classList.toggle("active", i === activeRepoIndex));
    } else if (event.key === "Enter" && activeRepoIndex >= 0 && options[activeRepoIndex]) {
      event.preventDefault();
      options[activeRepoIndex].click();
    } else if (event.key === "Escape") closeRepoOptions();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".repo-picker")) closeRepoOptions();
  });
  $("ghOwner").addEventListener("input", scheduleOwnerLoad);
  $("ghToken").addEventListener("input", () => {
    scheduleOwnerLoad();
  });
}

function checkedItems() {
  return Array.from(document.querySelectorAll("#fileList input:checked")).map((x) => ({
    path: x.value,
    sha: x.dataset.sha || "",
  }));
}
const githubFileLoadTokens = new Map();

function handleGithubFileSelection(checkbox) {
  const path = checkbox.value;
  const key = "github:" + path;
  const token = (githubFileLoadTokens.get(path) || 0) + 1;
  githubFileLoadTokens.set(path, token);

  if (!checkbox.checked) {
    pendingUploads = pendingUploads.filter((item) => item.key !== key);
    renderPendingUploads();
    apiLog("Removed from upload queue: " + path);
    return;
  }

  // Selection is metadata-only. File content is fetched in one upload phase later.
  if (!pendingUploads.some((item) => item.key === key)) {
    pendingUploads.push({
      fileName: path,
      title: path,
      size: Number(checkbox.dataset.size || 0),
      mimeType: "",
      arrayBuffer: null,
      githubPath: path,
      githubSha: checkbox.dataset.sha || "",
      key,
      source: "github",
      uploadType: getDefaultUploadType(path),
    });
  }
  renderPendingUploads();
  apiLog("Added to upload queue (not downloaded yet): " + path);
}

function renderFiles(files, selected = []) {
  const root = $("fileList");
  root.textContent = "";
  if (!files.length) {
    root.innerHTML = '<p class="hint">No files in this repository</p>';
    return;
  }
  files.forEach((f, i) => {
    const row = document.createElement("div");
    row.className = "file-item";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = f.path;
    cb.dataset.sha = f.sha || "";
    cb.dataset.size = String(f.size || 0);
    cb.id = "file_" + i;
    cb.checked = selected.includes(f.path);
    cb.addEventListener("change", () => handleGithubFileSelection(cb));
    const label = document.createElement("label");
    label.htmlFor = cb.id;
    label.textContent = f.path;
    label.title = f.path;
    const size = document.createElement("span");
    size.className = "file-size";
    size.textContent = formatBytes(f.size || 0);
    row.append(cb, label, size);
    root.append(row);
  });
}
async function getConfig() {
  const config = {
    token: $("ghToken").value.trim(),
    owner: $("ghOwner").value.trim(),
    repo: $("ghRepo").value.trim(),
    branch: $("ghBranch").value.trim() || "main",
  };
  if (!config.owner || !config.repo) {
    setStatus("Enter Owner and Repo", true);
    return null;
  }
  if (!ownerValid || !repoValid) {
    setStatus("Select a valid Owner and repository first", true);
    return null;
  }
  return config;
}
document.addEventListener("DOMContentLoaded", async () => {
  const d = await browser.storage.local.get([
    "ghToken",
    "ghOwner",
    "ghRepo",
    "ghBranch",
    "cachedFiles",
    "exportPath",
  ]);
  for (const k of ["ghToken", "ghOwner", "ghRepo", "ghBranch", "exportPath"])
    if (d[k]) $(k).value = d[k];
  initRepoPicker();
  updateDependencyState();
  if (d.ghOwner) {
    loadRepositories({ restoreSelection: true });
  }
  updateConnectionStatus();
  if (d.cachedFiles) renderFiles(d.cachedFiles, []);
  $("exportPath").addEventListener("input", (e) =>
    browser.storage.local.set({ exportPath: e.target.value })
  );
  await refreshApiState();
});
$("saveConfigBtn").addEventListener("click", async () => {
  if (!ownerValid || !repoValid) return setStatus("Select a valid Owner and repository first", true);
  const c = {
    ghToken: $("ghToken").value.trim(),
    ghOwner: $("ghOwner").value.trim(),
    ghRepo: $("ghRepo").value.trim(),
    ghBranch: $("ghBranch").value.trim() || "main",
  };
  await browser.storage.local.set(c);
  updateConnectionStatus();
  $("githubConnectionArea").classList.remove("open");
  const githubToggle = document.querySelector('[data-open="githubConnectionArea"]');
  githubToggle?.setAttribute("aria-expanded", "false");
  if (githubToggle) githubToggle.title = "Show GitHub connection settings";
  setStatus("GitHub settings saved");
});
$("loadFilesBtn").addEventListener("click", async () => {
  const c = await getConfig();
  if (!c) return;
  setStatus("Reading repository files…");
  const r = await browser.runtime.sendMessage({ action: "GITHUB_GET_TREE", payload: c });
  if (!r || !r.success) return setStatus(r?.error || "Failed to read repository files", true);
  const selected = checkedItems().map((x) => x.path);
  renderFiles(r.files || [], selected);
  await browser.storage.local.set({ cachedFiles: r.files || [], selectedFiles: selected });
  setStatus(
    "Loaded " + (r.files || []).length + " files" + (r.truncated ? " · " + r.warning : ""),
    Boolean(r.truncated)
  );
});
