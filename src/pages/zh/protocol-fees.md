---
title: 协议费用
metaTitle: 协议费用 | Developer Hub
description: Metaplex产品链上费用详情。
updated: '09-29-2026'
---

Metaplex协议目前包含以下费用： 费用截至2026年9月29日。

{% totem %}

{% totem-accordion title="Genesis" %}

联合曲线、Launch Pool 和 Presale 发行的费用，包括毕业后在 Raydium CPMM 池中的交易费用。

{% protocol-fees program="genesis" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Core" %}

由铸造者支付（通常是铸造新发行品的个人收藏者）。包括所有"创建"NFT的指令，包括创建打印版本的指令。

Core 协议费用直接存入 Asset 账户本身，而不是转入单独的费用账户。Metaplex 费用收集器会定期调用 `collect` 指令，将 Asset 账户中超过免租金最低余额的所有 lamports 清扫至协议费用接收方。因此，任何发送到 Core Asset 地址的 SOL 都会被视为协议费用并被收取。请勿在 Core Asset 账户上存放 SOL；请使用 [Asset Signer PDA](/zh/smart-contracts/core/execute-asset-signing)（从 Asset 派生的独立地址）作为 Asset 的钱包。

{% protocol-fees program="core" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Bubblegum v2" %}

具有改进功能和灵活性的压缩NFT。

{% protocol-fees program="bubblegum-v2" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Token Metadata" %}

由铸造者支付（通常是铸造新发行品的个人收藏者）。或者，创作者可以考虑使用Core（下一代NFT）以获得最大的可组合性和更低的铸造成本，或使用Bubblegum（压缩NFT）。

{% protocol-fees program="token-metadata" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-3643" %}

由发行方在发行、生命周期事件和持有人激活时支付的固定费用。

{% protocol-fees program="mpl-3643" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-Distro" %}

Merkle 领取成功时，由领取交易的支付方支付。

{% protocol-fees program="mpl-distro" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Hydra" %}

从扇出钱包的每笔新流入中扣除一定比例，剩余部分再在成员之间分配。该手续费保留在扇出的持有账户中，直到 Metaplex 手续费权限方将其收取至协议金库。

{% protocol-fees program="hydra" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Bubblegum v1（旧版）" %}

原始压缩NFT程序。

{% protocol-fees program="bubblegum" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-Hybrid" %}

由交换代币和NFT的个人支付。

{% protocol-fees program="mpl-hybrid" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Fusion (Trifle)" %}

用于合并、拆分和约束编辑操作的可组合NFT费用。

{% protocol-fees program="fusion" showTitle=false /%}

{% /totem-accordion %}

{% /totem %}

## 常见问题

### 费用金额会随时间变化吗？

Metaplex基金会持续监控社区对费用的反馈，并可能随时间调整费用金额。我们的目标是保持费用最小化干扰，以促进协议的增长和使用。

### Metaplex协议费用如何使用？

所有协议费用都用于推进Metaplex基金会的目标，这是一个非营利组织，旨在促进Metaplex生态系统的研究、开发和采用。目前，协议费用的50%被转换为$MPLX并贡献给Metaplex DAO金库。剩余的50%由Metaplex基金会保留用于其运营。
