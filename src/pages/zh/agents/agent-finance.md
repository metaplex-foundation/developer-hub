---
title: Agent 金融 - 为 AI Agent 进行资本化与治理
metaTitle: Agent 金融 - 在 Solana 上对 AI Agent 进行资本化与治理 | Metaplex
description: Metaplex 上的 AI Agent 如何通过其 Asset Signer PDA 钱包和执行者委托持有并支出资金。Agent 代币的创建已停用，现有的 Agent 代币继续正常运作。
keywords:
  - agent finance
  - agent token
  - AI agent capitalization
  - AI agent governance
  - autonomous agent economy
  - AgentIdentityV2
about:
  - Agent Finance
  - Agent Tokens
  - Solana
proficiencyLevel: Beginner
created: '04-13-2026'
updated: '12-14-2026'
faqs:
  - q: 什么是 Agent 金融？
    a: Agent 金融涵盖自主 AI Agent 如何持有、支出和治理自己的资金。在 Metaplex 上，每个已注册的 Agent 都有一个 Asset Signer PDA 钱包，资产所有者通过执行委托控制谁可以从该钱包支出。
  - q: Agent 金融与 Agent 商业有何不同？
    a: Agent 金融涵盖 Agent 如何获得资金和接受治理，包括其国库以及谁可以从中支出。Agent 商业涵盖 Agent 如何赚取收入并产生经济活动。两者共享相同的 Agent 身份、PDA 钱包和 EIP-8004 元数据。
  - q: Agent 的钱包如何派生？
    a: Agent 的运营钱包是 Asset Signer — 一个从种子 ["mpl-core-execute", asset] 派生的 MPL Core PDA。没有私钥。该钱包可以持有 SOL、SPL 代币和其他资产，且仅通过 Core 的 Execute 生命周期钩子进行控制。
---

Metaplex 上的 Agent 金融涵盖自主 AI Agent 如何持有、支出和治理自己的资金。每个已注册的 Agent 都有一个从其 Core 资产派生的钱包，由资产所有者决定谁可以从该钱包支出。{% .lead %}

## 概述

Agent 金融涵盖 AI Agent 如何进行资本化与治理。Metaplex 技术栈提供 Agent 身份、从 Core 资产派生的 Asset Signer PDA 钱包，以及控制谁可以从该钱包支出的执行委托。

- **Agent 身份**：通过 [`mpl-agent-identity`](/zh/smart-contracts/mpl-agent/identity) 在链上注册，创建绑定到 Core 资产的 [`AgentIdentityV2`](/zh/smart-contracts/mpl-agent/identity) PDA 和 EIP-8004 元数据文档
- **Asset Signer PDA**：Agent 的钱包由 [MPL Core](/zh/smart-contracts/core) 从种子 `["mpl-core-execute", asset]` 派生 — 没有私钥，仅通过 Core 的 Execute 生命周期钩子进行控制
- **执行者委托**：通过 [`mpl-agent-tools`](/zh/smart-contracts/mpl-agent/tools)，资产所有者可以授权链下执行者签署国库操作，并可按资产撤销
- **Agent 代币**：Agent 代币的创建已停用，现有的 Agent 代币继续正常运作（参见 [Agent 代币已停用](#agent-tokens-are-retired)）

{% callout type="note" title="Agent 金融 vs. Agent 商业" %}
**Agent 金融**关注 Agent 如何被*资本化与治理* — 其国库以及谁可以从中支出。**[Agent 商业](/zh/agents/agent-commerce)**关注 Agent 如何产生*经济活动* — 支付服务费、与其他 Agent 进行交易，以及通过有生产力的工作赚取收入。本页面介绍 Agent 金融。
{% /callout %}

## Metaplex Agent 金融原语

Agent 金融的每一层都作为 Metaplex 原语提供 — 链上身份、Asset Signer 钱包和执行者委托：

| 原语 | 位置 | 启用功能 |
|-----------|----------------|-----------------|
| **链上身份** | 种子 `["agent_identity", asset]` 处的 [`AgentIdentityV2`](/zh/smart-contracts/mpl-agent/identity) PDA | 钱包与特定已注册 Agent 之间的可验证绑定 |
| **EIP-8004 元数据** | `agentMetadataUri` 处的链下 JSON，记录在 `AgentIdentity` 插件的链上 | 交易对手从单一文档解析 Agent 的身份和服务 |
| **Asset Signer (PDA 钱包)** | 由 [MPL Core](/zh/smart-contracts/core) 派生的种子 `["mpl-core-execute", asset]` | 持有 SOL、创作者费用收入和任何 SPL 代币；没有私钥 |
| **执行者委托** | [`mpl-agent-tools`](/zh/smart-contracts/mpl-agent/tools) `ExecutionDelegateRecordV1` | 链下运营者代表 Agent 签署创作者费用领取和国库操作；按资产可撤销 |

## Agent 代币已停用 {% #agent-tokens-are-retired %}

Agent 代币的创建已停用。metaplex.com 不再创建 Agent 代币，Metaplex API 对带有 `agent` 的发行请求返回 `400`（参见[创建发行](/zh/api/create-launch#agent-launches)）。现有的 Agent 代币继续交易，并保留其在 metaplex.com 上的页面以及所有者的管理功能。Agent 的代币铸造地址保留在其 `AgentIdentityV2` 的 `agentToken` 字段中，[读取代理数据](/zh/agents/read-agent-data)介绍了如何读取它。

## Agent 国库

Asset Signer PDA 可以持有 SOL、Agent 自身的代币、稳定币、NFT 和任何其他 SPL 代币。通过 `ExecutionDelegateRecordV1`，Agent 的执行者可以自主部署国库资金：支付计算费用、获取资源或与其他协议交互 — 全部通过 Core 的 Execute 钩子签名，具有按资产可撤销的权限。

## 使用 Metaplex Agent 技术栈构建

Metaplex Agent 技术栈结合了用于管理 Agent 资金的身份、执行和工具组件。

| 工具 | 用途 | 链接 |
|------|---------|------|
| **`mpl-agent-identity`** | `AgentIdentityV2` PDA 和 EIP-8004 元数据 | [文档](/zh/smart-contracts/mpl-agent/identity) |
| **`mpl-agent-tools`** | 执行者档案和执行委托记录 | [文档](/zh/smart-contracts/mpl-agent/tools) |
| **MPL Core** | Asset Signer PDA 和 Execute 生命周期钩子 | [文档](/zh/smart-contracts/core) |
| **CLI** | 命令行 Agent 管理 | [Agents CLI](/zh/dev-tools/cli/agents) |
| **Skill** | AI 编码 Agent 知识库 | [文档](/zh/agents/skill) |

## 注意事项

这些注意事项涵盖 Agent 钱包和现有 Agent 代币的约束。

- `AgentIdentityV2` 上的 `agentToken` 字段是 `Option<Pubkey>`。拥有代币的 Agent 永久持有 `Some(mint)` — 没有清除或重新分配的指令
- Asset Signer 没有私钥 — 只能通过 Core 的 Execute 生命周期钩子进行控制，执行者权限通过 `ExecutionDelegateRecordV1` 授予，可由资产所有者撤销

## FAQ

关于 Metaplex 上 Agent 金融的常见实施和设计问题。

### 什么是 Agent 金融？
Agent 金融涵盖自主 AI Agent 如何持有、支出和治理自己的资金。在 Metaplex 上，每个已注册的 Agent 都有一个 Asset Signer PDA 钱包，资产所有者通过执行委托控制谁可以从该钱包支出。

### Agent 金融与 Agent 商业有何不同？
Agent 金融涵盖 Agent 如何**获得资金和接受治理**，包括其国库以及谁可以从中支出。[Agent 商业](/zh/agents/agent-commerce)涵盖 Agent 如何**赚取收入并产生经济活动** — 支付服务费、与其他 Agent 进行交易、参与链上市场。两者共享相同的 Agent 身份、PDA 钱包和 EIP-8004 元数据；金融为 Agent 提供运营资源；商业是 Agent 用这些资源做什么。

### Agent 的钱包如何派生？
Agent 的运营钱包是 Asset Signer — 一个从种子 `["mpl-core-execute", asset]` 派生的 MPL Core PDA。没有私钥。该钱包仅通过 Core 的 [Execute 生命周期钩子](/zh/smart-contracts/core/execute-asset-signing)进行控制，执行者权限通过 [`mpl-agent-tools`](/zh/smart-contracts/mpl-agent/tools) 委托。

## 术语表

Metaplex Agent 金融工作流程中使用的核心术语。

| 术语 | 定义 |
|------|------------|
| **Agent Finance（Agent 金融）** | 自主 AI Agent 持有、支出和治理自己资金的方式 |
| **Agent Commerce（Agent 商业）** | Agent 产生的经济活动 — 支付服务费、与其他 Agent 进行交易、通过有生产力的工作赚取收入（在 [Agent 商业](/zh/agents/agent-commerce)页面中讨论） |
| **Agent Token（Agent 代币）** | 通过其 `AgentIdentityV2` 的 `agentToken` 字段链接到 Agent 的代币。Agent 代币的创建已停用 |
| **`AgentIdentityV2`** | 绑定到 MPL Core 资产的 Metaplex Agent Registry PDA；带有 `agentToken: Option<Pubkey>` 字段 |
| **Asset Signer (PDA 钱包)** | 从 `["mpl-core-execute", asset]` 派生的 MPL Core PDA — Agent 的链上钱包，仅通过 Core 的 Execute 钩子进行控制 |
| **EIP-8004 元数据** | 描述 Agent 的链下 JSON 文档（services、x402 支持、registrations、supportedTrust）；绑定的 `agentToken` 通过 `AgentIdentityV2` PDA 成为此文档的一部分 |
| **Executive Profile（执行者档案）** | 通过 `mpl-agent-tools` 注册的、被授权代表 Agent 签署交易的链下运营者的链上身份 |
| **`ExecutionDelegateRecordV1`** | `mpl-agent-tools` 中的每资产 PDA，授权执行者代表 Agent 行动；可由资产所有者撤销 |
