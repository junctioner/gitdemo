# Stitch GitHub Sync v5

Firefox 扩展：整合原 `stitch-github-sync-v4` 与 `stitch-api-uploader`。

## 功能

- GitHub 私有仓库文件树读取、文件下载并尝试注入当前 Stitch 页面。
- 从 Stitch Code View / iframe srcdoc 提取内容，推送到 GitHub 或保存本地。
- 使用 Google Stitch BatchCreateScreens REST 接口，通过 API Key 上传 HTML 与图片；Markdown / TXT / JSON 自动包装为 HTML 文档。
- 新增 Firefox 原生侧边栏工作台；旧版 Popup 页面文件保留作兼容参考；当前 manifest 注册的入口为 Firefox 原生侧边栏。

## 安装（Firefox）

1. 打开 `about:debugging#/runtime/this-firefox`。
2. 选择“临时载入附加组件”，选择本目录的 `manifest.json`。
3. 从 Firefox 侧边栏菜单选择 “Stitch GitHub Sync v5” 打开工作台。也可从工具栏扩展菜单中进入侧边栏。
4. 侧边栏可与 Stitch 标签页并排使用；左侧或右侧位置由 Firefox 浏览器的侧边栏位置设置决定。

## 侧边栏实现

- 使用 Firefox WebExtension `sidebar_action`，页面为根目录 `sidebar.html`。
- 侧边栏统一加载根目录 `sidebar.js`；该文件合并同步业务逻辑与侧边栏交互逻辑，并复用现有后台消息协议。
- 所有新增文件都放在 `stitch-github-sync-v5/` 根目录，没有新建项目子目录。

## GitHub 配置

填写 GitHub Personal Access Token、Owner、Repo、Branch。私有仓库访问需要适当的 `repo` 权限。Token 保存在浏览器扩展本地存储中，请勿在共享设备上使用。

## Stitch API 上传

- 当前上传地址为 `https://stitch.googleapis.com/v1/projects/{projectId}/screens:batchCreate`，请求结构参考 Google Labs 的 `@google/stitch-sdk` 当前实现。
- 注意：SDK 源码将 BatchCreateScreens 标注为 private REST endpoint；这不是公开稳定 API 的兼容性承诺，Google 可能调整。实际上传前应先用少量文件验证。
- 支持 HTML、PNG、JPG、JPEG、WEBP；Markdown、TXT、JSON 会先包装成 HTML 文档再上传。
- 在扩展的 API 上传区域填写 Stitch API Key 和目标 Project ID。API Key 存在 Firefox 扩展本地存储，不会回显，也不会从网页 Cookie 中捕获。
- GitHub 文件列表勾选文件后，可直接点击“上传 GitHub 选中文件到 Stitch”；也可选择本地文件上传。
- 目标项目 ID 需要从 Stitch 项目链接或项目设置中获取。API Key 与 Project ID 必须属于同一个有访问权限的 Google 账号 / 项目。

## 权限说明

- `storage`: 保存 GitHub 与 API 配置。
- `activeTab`, `scripting`: 与当前 Stitch 标签页交互。
- `downloads`: 导出文件到本地。
- `sidebar_action`: 注册 Firefox 侧边栏页面。
- `host_permissions`: 访问 GitHub API、Stitch 与 Google API 域名。

## 已知限制

Stitch 页面 DOM 和文件注入方式可能变化；注入事件发送成功不代表页面一定接受文件。API 上传使用 SDK 公开的 BatchCreateScreens 上传结构，但实际权限、项目归属和账号配额仍需用用户自己的 API Key 验证。

## 代码格式化（Prettier）

本项目使用 Prettier 统一 JavaScript、JSON、HTML、CSS 和 Markdown 的排版。

### 环境要求

先安装 Node.js（建议使用当前长期支持版 LTS），在本目录执行：

```bash
npm install
```

### 格式化全部代码

```bash
npm run format
```

### 只检查格式，不修改文件

```bash
npm run format:check
```

### VS Code 自动格式化

1. 安装 VS Code 扩展 **Prettier - Code formatter**。
2. 打开本项目目录。
3. 在设置中将 Prettier 设为默认格式化程序。
4. 开启保存时格式化（Format On Save）。

项目根目录的 `.prettierrc.json` 是统一规则来源；`.prettierignore` 用于排除不需要格式化的文件。
