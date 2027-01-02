# IPCheck · Reka 原生面板

模块：<https://raw.githubusercontent.com/Likhixang/Rekan/main/rkmod/IPCheck.rkmod>

在 Reka 的 **Tools → Modules → Add from URL** 添加模块链接，启用后在首页查看面板，点开可看完整文本。更新时刷新整个模块，以同步 JS 和 SHA-256。

## 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Proxy` | policy | direct | 所有 IPQry 请求使用的出口策略。 |
| `MarkIP` | bool | false | 仅对面板显示的 IP 打码。 |

## 数据来源

- 唯一请求域名为 `api.ipqry.com`，不需要 Token 或 MITM，也不再接管其他检测站点的分流。
- `/myip` 获取所选策略的实际 IPv4 或 IPv6 出口及归属信息；`/analysis?ip=…` 分析同一个地址，`/lists?ip=…&asn=…` 查询黑名单和 ASN 情报。
- 沿用 NamePure 的 IPQry 网页纯 IP 评分 `ipScore`，展示纯净度、网络类型和等级，不包含浏览器实测，也不做来源均分。`0` 是有效分数。分析或名单查询失败时，仅保留出口信息并提示分析不可用。
- 接口文档：<https://ipqry.com/docs/>
