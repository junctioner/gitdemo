# GitHub Stitch Sync

Firefox 扩展：在 GitHub 与 Google Stitch 之间同步项目资料和设计产物。

## 功能

- 读取 GitHub 仓库文件，并将选中的文件加入 Stitch 上传队列。
- 将 Markdown、TXT、JSON 作为设计上下文导入 Stitch；将 HTML 和图片作为 Screens 上传。
- 读取 Stitch 项目中的 Screens 和设计参考资料，并按选择导出到 GitHub。
- 支持 GitHub Owner、仓库、分支配置，以及 Stitch API Key、Project ID 配置。
- 支持中英文界面，默认根据浏览器语言选择，也可以手动指定。

## 安装（Firefox）

1. 打开 `about:debugging#/runtime/this-firefox`。
2. 选择“临时载入附加组件”，选择本目录的 `manifest.json`。
3. 从 Firefox 侧边栏菜单选择 “GitHub Stitch Sync” 打开工作台。
4. 侧边栏可与 Stitch 标签页并排使用；位置由 Firefox 浏览器的侧边栏设置决定。

## 代码结构

| 文件 | 职责 |
| --- | --- |
| `manifest.json` | 扩展元数据、权限、后台脚本、内容脚本和侧边栏入口配置 |
| `sidebar.html` | 侧边栏页面结构与语义标记，不内嵌样式或脚本 |
| `sidebar.css` | 侧边栏全部样式、布局和响应式规则 |
| `sidebar-i18n.js` | 界面语言检测、中英文翻译字典与动态 DOM 翻译 |
| `sidebar-github.js` | GitHub 配置、Owner/仓库/分支选择、仓库文件列表 |
| `sidebar-export.js` | Stitch 项目产物选择、下载与导出到 GitHub |
| `sidebar-stitch.js` | Stitch API 配置、Screens/设计资料列表、上传队列与侧边栏交互 |
| `background.js` | GitHub / Stitch API 请求、扩展配置存取和后台消息分发 |
| `content.js` | Stitch 页面中的文件注入与生成代码提取 |
| `icons/` | 扩展图标资源 |

侧边栏通过 `sidebar.css` 加载样式，并按依赖顺序加载四个经典脚本：语言翻译、GitHub 操作、Stitch 产物导出、Stitch 配置与上传队列。脚本共享侧边栏页面的全局作用域，避免引入打包工具；涉及 GitHub 和 Stitch 后台 API 的操作通过消息交给 `background.js`，需要访问 Stitch 页面 DOM 的操作由 `content.js` 执行。

## GitHub 配置

填写 GitHub Personal Access Token、Owner、Repository 和 Branch。访问私有仓库需要适当的 `repo` 权限。Token 保存在 Firefox 扩展本地存储中，请勿在共享设备上使用。

## Stitch API 上传与导出

- HTML、PNG、JPG、JPEG、WEBP 可作为 Screens 上传。
- Markdown、TXT、JSON 通过 Stitch MCP 的设计上下文能力导入。
- 可读取项目 Screens 与设计参考资料，并将选中的产物导出到 GitHub。
- Stitch API Key 和 Project ID 在扩展的 Stitch 连接配置中设置，保存在 Firefox 扩展本地存储中。
- 当前 Screens 上传使用 `screens:batchCreate` 请求结构。该接口兼容性和账号权限可能变化，建议先用少量文件验证。

## 权限说明

- `storage`：保存 GitHub 与 Stitch 配置。
- `activeTab`、`scripting`、`tabs`：与当前 Stitch 标签页交互。
- `downloads`：将内容保存到本地。
- `host_permissions`：访问 GitHub API、Stitch 与 Google API 域名。

## 稳定性与文件限制

- GitHub API 和 Stitch API 请求设置 30 秒超时；超时后会返回可读错误，避免界面无限等待。
- 仓库和分支列表采用分页读取，最多读取 2,000 条；达到上限时会显示提示。
- GitHub 递归文件树会检查 API 的 `truncated` 标记；如果 GitHub 截断了结果，界面会提示文件列表可能不完整。
- 单个上传或导出文件限制为 25 MB，用于控制浏览器扩展的内存占用；超限文件会保留在上传队列中并显示提示。
- 上传队列和 Stitch 产物导出显示当前进度；上传失败的文件不会自动从队列移除。
- 本地下载创建的 Blob URL 会在下载完成/中断后释放，并设有兜底释放时间。
- 导出 Stitch 产物时，只接受 HTTPS 的 Google Storage / Googleusercontent 下载地址，防止误请求非预期主机。

## 已知限制

Stitch 页面 DOM 和文件注入方式可能变化；注入事件发送成功不代表页面一定接受文件。Screens 上传接口的权限、项目归属和账号配额仍需使用用户自己的 API Key 验证。GitHub 仓库或分支超过 2,000 条时，当前列表只展示前 2,000 条；GitHub 递归文件树被截断时需要缩小目录范围后重新读取。

## 代码格式化（Prettier）

项目使用 Prettier 统一 JavaScript、JSON、HTML、CSS 和 Markdown 的排版。先安装 Node.js（建议使用当前长期支持版 LTS），在本目录执行：

```bash
npm install
npm run format
```

只检查格式、不修改文件：

```bash
npm run format:check
```

VS Code 可安装 **Prettier - Code formatter**，将其设为默认格式化程序，并开启保存时格式化。项目根目录的 `.prettierrc.json` 是统一规则来源；`.prettierignore` 用于排除不需要格式化的文件。
