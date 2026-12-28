# IPCheck · Reka 原生面板

模块：<https://raw.githubusercontent.com/Likhixang/Rekan/main/rkmod/IPCheck.rkmod>

## 安装与显示

在 Reka 的 **Tools → Modules → Add from URL** 添加模块链接，在模块 Arguments 中配置。
启用后在 Reka 首页查看原生面板，点击面板查看完整文本详情。
这些是 Reka 应用内面板，不是 Egern Widget DSL，也不承诺提供同款 iOS 桌面或锁屏小组件。

JS 通过模块的 `script-sources` 下载并校验 SHA-256。更新时更新整个模块，避免新脚本与旧哈希混用。
账号、密码和 API Key 仅在本机填写，不应写进公开源码。

## 功能

- 分别开关 ipbot.net 和 ipok.io。
- 首个成功来源确定目标 IP，另一来源查询同一 IP，避免把不同出口的报告混在一起。
- 平均分只纳入确实返回评分的来源；无评分和请求失败分别标明。
- 显示出口 IP、位置、ASN、网络信息和分来源检测项；可对显示的 IP 打码。
- 首页使用原生环形仪表和来源卡片；完整检测项保留在详情文本中。
- 两个来源总计最多两次请求，每次 9 秒，脚本总预算 20 秒。

## 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Proxy` | policy | direct | 检测请求和下列 IP 检测站点使用同一策略。 |
| `SHOW_IPBOT` | bool | true | 默认开启，关闭后不请求此来源 |
| `SHOW_IPOK` | bool | true | 默认开启，关闭后不请求此来源 |
| `MarkIP` | bool | false | 是否对 IP 地址打码显示 |

## 分流

`Proxy` 是 Reka 原生策略选择器，默认为 `direct`。
检测 HTTP 请求显式使用此策略；模块还保留源项目的 129 条 IP 检测站点条件，作为内嵌规则集。
这意味着启用模块也会让这些检测网站走所选策略，和 Egerny 版本的用途一致。
模块只需要 `api.ipbot.net` 与 `ipok.io` 的脚本联网权限，不开启 MITM。

## 数据与验证边界

评分由第三方提供，不代表 IP 的确定属性或服务可用性保证。口径不同，均分仅供参考。
本地 Node 联机运行只能检查实际网络调用与返回布局，不能替代 Reka 的策略路由、权限和真机渲染验收。
