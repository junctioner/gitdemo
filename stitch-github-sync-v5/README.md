# Stitch GitHub Sync v5

Firefox 扩展：整合原 `stitch-github-sync-v4` 与 `stitch-api-uploader`。

## 功能

- GitHub 私有仓库文件树读取、文件下载并尝试注入当前 Stitch 页面。
- 从 Stitch Code View / iframe srcdoc 提取内容，推送到 GitHub 或保存本地。
- 自动观察 Stitch / Google API 请求；认证信息不会向界面回显。
- REST multipart 上传 Markdown 与图片；GraphQL JSON/Base64 上传作为可配置实验模式。
- 新增 Firefox 原生侧边栏工作台；工具栏 Popup 仍保留。

## 安装（Firefox）

1. 打开 `about:debugging#/runtime/this-firefox`。
2. 选择“临时载入附加组件”，选择本目录的 `manifest.json`。
3. 从 Firefox 侧边栏菜单选择 “Stitch GitHub Sync v5” 打开工作台。也可从工具栏扩展菜单中进入侧边栏。
4. 侧边栏可与 Stitch 标签页并排使用；左侧或右侧位置由 Firefox 浏览器的侧边栏位置设置决定。

## 侧边栏实现

- 使用 Firefox WebExtension `sidebar_action`，页面为根目录 `sidebar.html`。
- 侧边栏复用 `popup.js` 与现有后台消息协议，不重复实现同步逻辑。
- 所有新增文件都放在 `stitch-github-sync-v5/` 根目录，没有新建项目子目录。

## GitHub 配置

填写 GitHub Personal Access Token、Owner、Repo、Branch。私有仓库访问需要适当的 `repo` 权限。Token 保存在浏览器扩展本地存储中，请勿在共享设备上使用。

## API 上传重要限制

默认 REST 地址、GraphQL 地址及 `UploadProjectAsset` Mutation 是原型候选值，不代表 Google Stitch 官方稳定 API，也未保证当前可用。应以浏览器开发者工具中真实请求为准。自定义 API 域名需加入 `host_permissions`。不要分享 Cookie 或令牌。

## 权限说明

- `storage`: 保存 GitHub 与 API 配置。
- `activeTab`, `scripting`: 与当前 Stitch 标签页交互。
- `downloads`: 导出文件到本地。
- `cookies`: 尝试读取 Stitch 会话 Cookie。
- `webRequest`: 观察 Stitch/Google API 请求头。
- `sidebar_action`: 注册 Firefox 侧边栏页面。
- `host_permissions`: 访问 GitHub API、Stitch 与 Google API 域名。

## 已知限制

Stitch 页面 DOM、文件注入方式和私有 API 可能变化；注入事件发送成功不代表页面一定接受文件。API 上传接口仍需依据真实请求验证。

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
