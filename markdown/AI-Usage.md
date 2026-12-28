# AI Usage · Reka 原生面板

模块：<https://raw.githubusercontent.com/Likhixang/Rekan/main/rkmod/AI-Usage.rkmod>

## 安装与显示

在 Reka 的 **Tools → Modules → Add from URL** 添加模块链接，在模块 Arguments 中配置。
启用后在 Reka 首页查看原生面板，点击面板查看完整文本详情。
这些是 Reka 应用内面板，不是 Egern Widget DSL，也不承诺提供同款 iOS 桌面或锁屏小组件。

JS 通过模块的 `script-sources` 下载并校验 SHA-256。更新时更新整个模块，避免新脚本与旧哈希混用。
账号、密码和 API Key 仅在本机填写，不应写进公开源码。

## 数据与布局

沿用 Egerny 的七类平台适配器：CLIProxyAPI、Codex2API、AxonHub、Sub2API、New API、DeepSeek、Agy Tools。
面板使用 Reka 的 `vstack`、`hstack`、`badge` 和 `progress`，按系统主题显示。
最多显示四个账号、每账号两项指标；点击详情可读全部已获取账号和指标，或用 `FILTER` 聚焦目标。
配额、余额和次数按上游原始含义展示，未知保持未知，不补成 100%。

## 凭据类型

- CLIProxyAPI：使用 Management Key；由服务端管理 API 查询账号和配额，不下载 OAuth 文件。
- Codex2API：针对 `james-6-23/codex2api`；管理密钥与模型调用 Key 的查询接口不同。
- AxonHub：使用有管理查询权限的令牌，或邮箱与密码登录。普通模型调用 Key 不保证有权限。
- Sub2API：API Key 查询 `/v1/usage`；用户模式使用用户 JWT 或邮箱密码。
- New API：API Key 查令牌额度，User 模式查用户额度；旧版可能需要 `USER_ID`。
- DeepSeek：官方 API Key 查余额；只有此平台允许服务地址留空，默认官方地址。
- Agy Tools：指 Antigravity-Manager；使用其管理密码或 API Key，只读取已有配额快照。

平台适配及指标解释沿用源项目，参见：
<https://github.com/Likhixang/Egerny/blob/main/markdown/AI-Usage.md>

## 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `PROVIDER` | select | CLIProxyAPI | 选择平台；旧配置中的 cliproxyapi / codex2api / axonhub 等仍兼容。 可选：CLIProxyAPI, Codex2API, AxonHub, Sub2API, New API, DeepSeek, Agy Tools。 |
| `SERVER_URL` | string |  | 填写手机可访问的完整 http(s) 地址，可含反代路径前缀；不自动猜端口或连接其他主机。仅 DeepSeek 留空默认官方 API。 |
| `AUTH_MODE` | select | Auto | Auto 使用各平台默认模式；管理密钥、模型调用 API Key 和用户登录令牌不能混用。各平台用法见使用说明。 可选：Auto, Admin, API Key, User。 |
| `API_KEY` | secret |  | CLIProxyAPI 用 Management Key；Codex2API 用 Admin Key 或 API Key；其余平台按凭据类型填写。不要填写上游 OAuth refresh token。 |
| `EMAIL` | string |  | AxonHub / Sub2API 用户登录时填写；已有访问令牌可留空。 |
| `PASSWORD` | secret |  | AxonHub / Sub2API 登录密码；Agy Tools 填独立 admin_password（有设置时优先于 API Key）。启用 MFA / 验证码时改用访问令牌。密码不缓存。 |
| `USER_ID` | string |  | 旧版 New API 的 User 模式可能需要，传入 New-Api-User；新版 PAT / JWT 可留空。填写正整数用户 ID，不是用户名。 |
| `MASK_ACCOUNT` | bool | false | 对所有尺寸的面板账号名称和邮箱统一打码。 |
| `FILTER` | string |  | 按账号、邮箱、平台、模型关键字或从 1 开始的账号序号筛选；多个条件以逗号分隔。留空显示全部。 |
| `PANEL_LIMIT` | number | 4 | 其余账号和完整指标可点开详情查看，也可用 FILTER 筛选。 |

## 缓存与隐私

刷新失败时可显示同一配置六小时内的成功快照，并明确标为缓存；不会把失败刷新当成功。
只缓存归一化指标，不缓存登录密码、原始 API 响应或请求头。
`MASK_ACCOUNT` 仅控制显示；设备上的快照仍可能包含账号信息。
模块存储由 Reka 按模块隔离，不会自动迁移 Egern 的缓存。

`SERVER_URL` 必须由用户明确配置；不探测其他主机和端口，不接受 URL 内嵌账号密码。
请求沿用拒绝重定向策略；原先要求省略 Cookie 的请求显式发送空 Cookie 头。
本地毫秒计时器约束请求截止时间，脚本总预算 20 秒。截止后未完成的请求由宿主在运行结束时处理。
模块需要访问用户配置的服务，所以未使用固定域名白名单；不请求未配置的备用服务。

## 验证边界

面板布局、JS 语法、模块引用和源文件哈希可在本地核对。
没有各平台的实际凭据，不能据此声称七个平台都完成了联机验证；Reka 真机渲染仍需在设备上确认。
