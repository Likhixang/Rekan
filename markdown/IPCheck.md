# IPCheck · Reka 原生面板

模块：<https://raw.githubusercontent.com/Likhixang/Rekan/main/rkmod/IPCheck.rkmod>

在 Reka 的 **Tools → Modules → Add from URL** 添加模块链接，启用后在首页查看面板，点开可看完整文本。更新时刷新整个模块，以同步 JS 和 SHA-256。

## 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Proxy` | policy | direct | 两次 IPQry 请求使用的出口策略。 |
| `MarkIP` | bool | false | 仅对面板显示的 IP 打码。 |

## 数据来源

- 唯一请求域名为 `api.ipqry.com`，不需要 Token 或 MITM，也不再接管其他检测站点的分流。
- `/myip` 获取所选策略的实际 IPv4 或 IPv6 出口及归属信息；`/analysis?ip=…` 分析同一个地址。
- 展示 IPQry 返回的各来源原始风险分。`0` 是有效分数；没有分数就不显示，不计算总分或均分。分析超时或返回的地址不一致时，仅保留出口信息并提示分析不可用。
- 接口文档：<https://ipqry.com/docs/>
