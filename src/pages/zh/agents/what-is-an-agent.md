---
title: 什么是代理？
metaTitle: Solana 上的代理是什么？ | Metaplex Agent Registry
description: Solana 上的自主代理是具有内置钱包和链上身份记录的 MPL Core 资产。了解代理身份、钱包和执行委托的工作原理。
keywords:
  - Solana agents
  - autonomous agents
  - agent identity
  - MPL Core
  - execution delegation
  - Asset Signer
about:
  - Autonomous Agents
  - Solana
  - Metaplex
proficiencyLevel: Beginner
created: '03-12-2026'
updated: '12-18-2026'
---

Solana 上的自主代理是由 [Metaplex Agent Registry](/smart-contracts/mpl-agent) 管理的、具有内置钱包和链上身份记录的 [MPL Core](/smart-contracts/core) 资产。代理可以[持有并管理自己的资金](/agents/agent-finance)，并[通过有生产力的链上工作获得收入](/agents/agent-commerce)。{% .lead %}

## 概述

代理是一个已注册链上身份的 MPL Core 资产，可以在自己的 PDA 派生钱包中持有资金。执行被委托给链下运营者，因此代理可以自主行动，无需所有者批准每笔交易，所有者也可以撤销该受托方以停止后续执行。

- **身份** — PDA 记录和 `AgentIdentity` 插件将可验证的身份绑定到 Core 资产
- **钱包** — 资产的内置 PDA 钱包（Asset Signer）无需暴露私钥即可持有 SOL、代币和其他资产
- **委托** — 链下执行者通过 Core 的 Execute 生命周期钩子代表代理签署交易，并对 Asset Signer 控制的所有账户拥有广泛的操作权限
- **所有者控制** — 所有者可以随时撤销或切换受托方；撤销会阻止今后的执行，但不会回滚先前有效执行所创建的下游状态

## 代理资产的工作原理

每个 [MPL Core](/smart-contracts/core) 资产都有一个内置钱包——一个从资产公钥派生的 PDA。不存在私钥，因此钱包无法被盗。只有资产本身才能通过 Core 的 [Execute](/smart-contracts/core/execute-asset-signing) 生命周期钩子为自己的钱包签名。

这使得 Core 资产天然适合作为自主代理：

- **资产就是代理的身份** — 通过 [AgentIdentity](/agents/register-agent) 插件在链上注册
- **资产的 PDA 钱包持有代理的资金** — 仅由代理控制的 SOL、代币和其他资产
- **执行者代表代理行动** — 由于 Solana 不支持后台任务或链上推理，委托的[执行者](/agents/run-an-agent)代表代理签署交易。所有者无需批准每个操作。

所有者保留对**谁**来运行代理的控制权。他们选择委托给哪个执行者，并可以随时通过 [`RevokeExecutionV1`](/zh/smart-contracts/mpl-agent/tools#指令revokeexecutionv1) 撤销该受托方——所有这些都无需更改代理的身份或钱包。

## 执行受托方可以做什么

获得授权的执行受托方拥有广泛的操作权限。它可以让 Asset Signer PDA 签署通过 Core 的 Execute 钩子传入的**任何指令**——包括 SOL 和 SPL Token 转账、SPL `Approve` 调用、账户权限变更以及任意 CPI。执行委托不是范围狭窄的方法权限，而是对代理钱包及其拥有的账户的操作控制。请仅委托给您信任其运行代理的运营者。

## 受托方属于运行时配置

执行受托方是代理运行状态的一部分，而不是与当前所有者钱包绑定的临时授权。`ExecutionDelegateRecordV1` 账户在资产转移后仍然存在，因此被授权为执行者的托管服务商或容器热钱包会在代理于所有者之间转移时继续运营该代理。完整的生命周期和接收方指南，请参阅 Agent Tools 参考中的[安全模型](/zh/smart-contracts/mpl-agent/tools#安全模型)。

## 下一步

- **[技能](/agents/skill)** — 为 AI 编码代理提供 Metaplex 程序的完整知识
- **[注册代理](/agents/register-agent)** — 将身份记录绑定到 MPL Core 资产
- **[读取代理数据](/agents/read-agent-data)** — 验证注册并检查链上代理身份
- **[运行代理](/agents/run-an-agent)** — 设置执行者配置文件并委托执行
- **[Agent 金融](/agents/agent-finance)** — 持有并管理 Agent 自身的资金
- **[Agent 商业](/agents/agent-commerce)** — 让 Agent 获得收入并自主交易
