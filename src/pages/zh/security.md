---
title: 安全
metaTitle: 安全 | Developer Hub
description: 审计和漏洞报告方法。
---

## 漏洞报告

请勿通过公开的GitHub Issue报告漏洞。请改为遵循Metaplex漏洞赏金计划规定的提交指南：[metaplex.foundation/bounty-program](https://www.metaplex.foundation/bounty-program)。

## 审计

持续的自动和手动安全审计由我们的审计合作伙伴[Sec3](https://www.sec3.dev/)、[Accretion](https://www.accretion.fi/)和[OtterSec](https://osec.io)定期执行。

自动审计在每个PR上运行，安全问题必须在合并到主分支之前解决。对于超过特定阈值的更改，会启动持续的手动审计，安全问题必须在合并到主分支之前解决。

[OShield](https://www.oshield.xyz)（原MadShield）负责我们许多历史审计。

如下所述，当代码或功能有重大变化时，也会执行大规模的一次性审计。

| 协议                    | 最后一次主要一次性审计日期 |
| ---------------------- | ------------------------- |
| Core                   | 2024-05-06                |
| Token Metadata         | 2025-11-08                |
| Inscriptions           | 2024-01-16                |
| Bubblegum/Compression  | 2025-05-12                |
| Trifle/Fusion          | 2023-04-13                |
| Candy Machine V3       | 2022-11-01                |
| Candy Machine V2       | 2022-11-01                |
| Auction House          | 2022-10-24                |
| Gumdrop                | 2022-05-16                |

我们的开发者工具没有由审计合作伙伴定期执行的持续自动/手动安全审计。但是，审计可能由第三方Solana生态系统开发者或实体社区独立订购、促进和支付。

| 开发者工具    | 最后审计日期 |
| ------------ | ----------- |
| Sugar CLI\*  | 2022-08-26  |

(\*) 由[OtterSec](https://osec.io)审计
