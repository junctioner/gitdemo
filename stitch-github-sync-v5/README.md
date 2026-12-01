# Stitch GitHub Sync v5

Firefox 扩展：整合原 `stitch-github-sync-v4` 与 `stitch-api-uploader`。

## 功能
- GitHub 私有仓库文件树读取、文件下载并尝试注入当前 Stitch 页面。
- 从 Stitch Code View / iframe srcdoc 提取内容，推送到 GitHub 或保存本地。
- 自动观察 Stitch / Google API 请求，记录捕获到的认证信息（不向 Popup 回显令牌）。
- REST multipart 上传 Markdown 与图片；GraphQL JSON/Base64 上传作为可配置实验模式。
- API Endpoint、Project ID 和手动 Authorization 可配置。

## 安装（Firefox）
1. 打开 `about:debugging#/runtime/this-firefox`。
2. 选择“临时载入附加组件”。
3. 选择本目录的 `manifest.json`。
4. 打开 Stitch 页面后，重新打开扩展 Popup 使用功能。

## GitHub 配置
填写 GitHub Personal Access Token、Owner、Repo、Branch。私有仓库访问需要适当的 `repo` 权限。Token 保存在浏览器扩展本地存储中，请勿在共享设备上使用。

## API 上传配置与重要限制
- 自动捕获仅用于从 Stitch 当前网络请求中观察 Authorization、X-Goog-Api-Key、X-Goog-AuthUser 和候选端点。
- 默认 REST 地址、GraphQL 地址及 `UploadProjectAsset` Mutation 是原型候选值，不代表 Google Stitch 官方稳定 API，也未保证当前可用。应以浏览器开发者工具中真实请求的 URL、方法、请求头、载荷和响应为准。
- 优先使用 REST Multipart。GraphQL 会将图片编码为 Base64，Popup 对其设置 12 MB 总量保护。
- 若自定义 API 域名不在 manifest 的 `host_permissions` 中，需要将对应 HTTPS 域名加入权限列表并重新加载扩展。
- 自动捕获或 Cookie 签名是否能用于实际上传取决于 Stitch 当前认证机制、Cookie 属性和接口策略；不要将 Cookie 或令牌分享给他人。
- 扩展不会将 Authorization / Cookie 写入日志，也不会在 Popup 中显示捕获到的完整令牌。手动凭证保存于扩展本地存储。

## 权限说明
- `storage`: 保存 GitHub 与 API 配置。
- `activeTab`, `scripting`: 与当前 Stitch 标签页交互。
- `downloads`: 导出文件到本地。
- `cookies`: 尝试读取 Stitch 会话 Cookie 生成兼容认证头。
- `webRequest`: 观察 Stitch/Google API 请求头以捕获会话认证与候选端点。
- `host_permissions`: 访问 GitHub API、Stitch 与 Google API 域名。

## 已知限制
- Stitch 页面 DOM、文件注入方式和私有 API 可能变化；注入成功发送事件不代表页面一定接受文件。
- GitHub Blob API 对超大文件有服务端限制。
- API 上传接口需要根据真实请求验证字段名、认证、CSRF、项目 ID 及响应格式。
- Firefox 临时扩展在浏览器重启后需重新载入；正式发布需签名打包。
