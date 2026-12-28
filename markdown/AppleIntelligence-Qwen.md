# AppleIntelligence-Qwen · Reka 原生模块

模块：<https://raw.githubusercontent.com/Likhixang/Rekan/main/rkmod/AppleIntelligence-Qwen.rkmod>

## 安装与显示

在 Reka 的 **Tools → Modules → Add from URL** 添加模块链接，在模块 Arguments 中配置。
启用后在 Reka 首页查看原生面板，点击面板查看完整文本详情。
这些是 Reka 应用内面板，不是 Egern Widget DSL，也不承诺提供同款 iOS 桌面或锁屏小组件。

JS 通过模块的 `script-sources` 下载并校验 SHA-256。更新时更新整个模块，避免新脚本与旧哈希混用。
账号、密码和 API Key 仅在本机填写，不应写进公开源码。

## 生效条件

这是对已有千问/百度请求的适配，不负责解锁 Apple 智能、开通服务或绕过证书固定。
需要设备本身已有相应功能，并向下面的端点发起请求：

- `prod-yabuli.qianwen.com`：Siri 问千问、视觉智能与写作工具。
- `qianfan.baidubce.com`：百度识图。

导入时确认上述两个 MITM 主机，然后按 Reka 的 HTTPS Inspection 文档安装并信任自己的 CA，启用 HTTPS 检查。
不添加 `guzzoni` 或 iCloud 网关等其他域名，不关闭 TLS 证书校验。
原模块的 `http_captures` 没有 Reka 对应模块字段，因此不写入未知字段；需要抓包时使用 Reka 自带 HTTP 记录工具。

官方说明：<https://getreka.com/docs/https-inspection>

## 保留的功能

- OpenAI 兼容的 Chat Completions / Responses 两种协议。
- 对话历史、视觉模型、写作模型与提示词。
- 原有思考强度适配、仅针对相应参数错误的降级与能力缓存。
- Provider、千问、Tavily、SerpAPI 搜索及引用处理。
- 百度识图请求转 Google Lens，失败时回到原请求。
- 保留原 SSE 事件、写作输出及来源引用转换；画图请求仍交给千问。

`MODEL` 留空不替换对话模型；外部检索仍按原配置独立工作。
`SERPAPI_KEY` 留空不接管百度识图。
模块原生状态面板只展示配置摘要，不调用模型、不上传图片，不代表网络或凭据已经验证。

## 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `MODEL` | string |  | 填模型名；留空则不接管，继续走千问。 |
| `PROVIDER_URL` | string | https://api.openai.com/v1 | OpenAI 兼容接口，填到 /v1 即可；路径按「接口协议」自动补。 |
| `API_KEY` | secret |  | Bearer 密钥；本地网关留空。 |
| `PROTOCOL` | select | chat | chat：/v1/chat/completions；responses：/v1/responses。换协议会同时改请求路径和请求体。 可选：chat, responses。 |
| `EFFORT` | select | default | reasoning_effort 档位；default 不发送。 可选：default, off, low, medium, high, xhigh, max。 |
| `EXTRA_BODY` | string |  | 并入请求体的 JSON，用于私有参数。 |
| `WEB_SEARCH` | select | provider | provider：模型按需联网；qwen/tavily/serpapi：先判断再搜；off：关闭。 可选：provider, qwen, tavily, serpapi, off。 |
| `SEARCH_KEY` | secret |  | Tavily 的 key；SerpAPI 直接用的识图密钥。 |
| `SEARCH_JUDGE` | bool | true | Tavily / SerpAPI 先用模型判断是否需要联网。 |
| `SEARCH_JUDGE_MODEL` | string |  | 留空用主模型；建议填一个快模型。 |
| `SEARCH_DEBUG` | bool | false | 每次回答通知判断结果与来源条数。 |
| `SYSTEM_PROMPT` | string |  | 留空使用内置默认。 |
| `VISION_MODEL` | string |  | 识图模型；留空复用主模型。 |
| `VISION_PROMPT` | string |  | 识图引导语；留空用默认。 |
| `WRITING_MODEL` | string |  | 改写模型；留空复用主模型。 |
| `WRITING_PROMPT` | string |  | 改写提示词，输出 {body, refinements}。 |
| `SERPAPI_KEY` | secret |  | SerpAPI 密钥；留空走百度识图。 |
| `HL` | string | zh-cn | Google 语言代码，默认 zh-cn。 |
| `COUNTRY` | string | us | Google 国家代码，默认 us。 |
| `LENS_TYPE` | select | all | all / visual_matches / exact_matches。 可选：all, visual_matches, exact_matches。 |
| `CHAT_TIMEOUT` | number | 45 | 等待模型回答的秒数，默认 45。 |
| `TIMEOUT` | number | 120 | 检索与识图的超时秒数，最大 300。 |
| `REPORT_MODEL` | string | qwenapp-apple-tqa | 回给 Siri 的 model 字段。 |
| `CONTINUE_URL` | string |  | 回答下方的跳转链接。 |
| `NOTIFY_ON_ERROR` | bool | true | 失败时发送系统通知。 |

## 超时、数据与存储

HTTP 脚本总预算 300 秒，请求体上限 4 MiB；每次 HTTP 请求用本地毫秒计时器执行原超时配置。
超过宿主限制或客户端等待时间的请求仍可能被终止，不保证任意长回答都能成功。

启用对应功能后，问题、图像或写作内容会发送到你配置的模型服务；启用外部检索/识图还会发送到所选服务。
SerpAPI 上传保留源脚本的 500 KiB 限制。
对话历史和能力缓存保存在 Reka 的模块隔离存储中，不会自动迁移 Egern 数据。
不要公开分享已填入凭据的模块设置或包含个人内容的调试日志。

## 验证边界

协议与搜索逻辑从 Egerny 源脚本保留，只替换宿主 API 接口，并添加 Reka 原生配置面板。
没有 Apple 智能设备、你的模型服务凭据和 SerpAPI Key，不能声称完成端到端对话或识图验证。
更详细的源功能说明：<https://github.com/Likhixang/Egerny/blob/main/markdown/AppleIntelligence-Qwen.md>
