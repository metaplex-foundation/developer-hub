---
title: 代理工具
metaTitle: 代理工具程序 | MPL 代理注册表 | Metaplex
description: MPL 代理工具程序技术参考 — 执行档案、执行委托、撤销、账户和 PDA 派生。
keywords:
  - Agent Tools program
  - executive profile
  - execution delegation
  - RegisterExecutiveV1
  - DelegateExecutionV1
  - RevokeExecutionV1
programmingLanguage:
  - JavaScript
  - TypeScript
about:
  - Smart Contracts
  - Solana
  - Metaplex
proficiencyLevel: Advanced
created: '03-11-2026'
updated: '12-18-2026'
---

代理工具程序管理代理资产的执行委托，允许资产所有者将执行权限委托给执行档案并撤销这些权限。{% .lead %}

## Summary

代理工具程序（`TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S`）提供三个管理执行委托的指令：`RegisterExecutiveV1` 创建执行档案，`DelegateExecutionV1` 授予该档案代表代理资产执行的权限，`RevokeExecutionV1` 关闭该委托。

- **三个指令** — `RegisterExecutiveV1`（一次性档案设置）、`DelegateExecutionV1`（按资产委托）和 `RevokeExecutionV1`（按资产撤销）
- **ExecutiveProfileV1** — 从 `["executive_profile", <authority>]` 派生的 40 字节 PDA，每个钱包一个
- **ExecutionDelegateRecordV1** — 将执行档案与特定代理资产关联的 104 字节 PDA
- **仅所有者委托** — 只有资产所有者才能创建委托记录；程序在链上验证所有权
- **所有者或执行者撤销** — 资产所有者或记录中的执行权限方均可签署 `RevokeExecutionV1`；执行者无需所有者参与即可自行退出
- **任意执行权限** — 活跃的执行受托方可以让代理的 Asset Signer PDA 签署通过 Core 的 Execute 钩子传入的任何指令；请参阅[安全模型](#安全模型)

## 程序 ID

相同的程序地址部署在主网和开发网上。

| 网络 | 地址 |
|------|------|
| 主网 | `TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S` |
| 开发网 | `TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S` |

## 概述

工具程序提供三个指令：

1. **RegisterExecutiveV1** — 创建可作为代理资产执行者的执行档案
2. **DelegateExecutionV1** — 授予执行档案代表代理资产执行的权限
3. **RevokeExecutionV1** — 关闭委托记录，使该执行者无法再为代理资产触发今后的执行

执行档案每个权限方注册一次。委托按资产进行——资产所有者创建将其代理资产与特定执行档案关联的委托记录，并可随时撤销该记录。

## 指令：RegisterExecutiveV1

为指定权限方创建执行档案 PDA。

### 账户

需要四个账户：待创建的档案 PDA、付款方、可选权限方和系统程序。

| 账户 | 可写 | 签名者 | 可选 | 描述 |
|------|------|--------|------|------|
| `executiveProfile` | 是 | 否 | 否 | 待创建的 PDA（从权限方自动派生） |
| `payer` | 是 | 是 | 否 | 支付账户租金和费用 |
| `authority` | 否 | 是 | 是 | 此执行档案的权限方（默认为 `payer`） |
| `systemProgram` | 否 | 否 | 否 | 系统程序 |

### 操作内容

1. 从种子 `["executive_profile", <authority>]` 派生 PDA
2. 验证账户未初始化
3. 创建并初始化存储权限方的 `ExecutiveProfileV1` 账户（40 字节）

## 指令：DelegateExecutionV1

将代理资产的执行权限委托给执行档案。

### 账户

需要七个账户，包括执行档案、代理资产、其身份 PDA 和待创建的委托记录 PDA。

| 账户 | 可写 | 签名者 | 可选 | 描述 |
|------|------|--------|------|------|
| `executiveProfile` | 否 | 否 | 否 | 已注册的执行档案 |
| `agentAsset` | 否 | 否 | 否 | 要委托的 MPL Core 资产 |
| `agentIdentity` | 否 | 否 | 否 | 资产的代理身份 PDA |
| `executionDelegateRecord` | 是 | 否 | 否 | 待创建的 PDA（自动派生） |
| `payer` | 是 | 是 | 否 | 支付账户租金和费用 |
| `authority` | 否 | 是 | 是 | 必须是资产所有者（默认为 `payer`） |
| `systemProgram` | 否 | 否 | 否 | 系统程序 |

### 操作内容

1. 验证执行档案存在且已初始化
2. 验证代理资产是有效的 MPL Core 资产
3. 验证代理身份已为该资产注册
4. 验证签名者是资产所有者
5. 从种子 `["execution_delegate_record", <executive_profile>, <agent_asset>]` 派生 PDA
6. 创建并初始化 `ExecutionDelegateRecordV1` 账户（104 字节）

## 指令：RevokeExecutionV1

关闭 `ExecutionDelegateRecordV1`，使执行者无法再通过 AgentIdentity 路径为代理资产触发今后的 Execute 调用。资产所有者或委托中记录的执行权限方均可撤销。

### 账户

需要六个账户。委托记录 PDA 将被关闭，其账户租金退还给 `destination`。

| 账户 | 可写 | 签名者 | 可选 | 描述 |
|------|------|--------|------|------|
| `executionDelegateRecord` | 是 | 否 | 否 | 要关闭的委托记录 PDA |
| `agentAsset` | 否 | 否 | 否 | 要关闭其委托的 MPL Core 资产（必须与记录一致） |
| `destination` | 是 | 否 | 否 | 接收从已关闭的委托记录回收的账户租金 |
| `payer` | 是 | 是 | 否 | 支付交易费用（默认为 `umi.payer`） |
| `authority` | 否 | 是 | 是 | 必须是资产所有者或记录中的执行权限方（默认为 `payer`） |
| `systemProgram` | 否 | 否 | 否 | 系统程序 |

### 操作内容

1. 验证委托记录已初始化且由代理工具程序拥有
2. 从记录中读取执行档案、执行权限方和代理资产
3. 验证传入的 `agentAsset` 与记录一致且是有效的 MPL Core 资产
4. 验证委托记录的 PDA 派生
5. 验证签名者是**资产所有者或委托中记录的执行权限方**
6. 关闭 `ExecutionDelegateRecordV1` 账户并将账户租金退还给 `destination`

### 不执行的操作

`RevokeExecutionV1` 仅撤销今后通过 AgentIdentity 路径进行的执行。它**不会**回滚先前有效执行所创建的下游状态。完整的生命周期语义请参阅[安全模型](#安全模型)。

## PDA 派生

两种账户类型都是从确定性种子派生的 PDA。使用 SDK 辅助函数计算它们。

| 账户 | 种子 | 大小 |
|------|------|------|
| `ExecutiveProfileV1` | `["executive_profile", <authority>]` | 40 字节 |
| `ExecutionDelegateRecordV1` | `["execution_delegate_record", <executive_profile>, <agent_asset>]` | 104 字节 |

```typescript
import {
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const profilePda = findExecutiveProfileV1Pda(umi, {
  authority: authorityPublicKey,
});

const delegatePda = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile: profilePda,
  agentAsset: assetPublicKey,
});
```

## 账户：ExecutiveProfileV1

存储拥有此执行档案的权限方。40 字节，8 字节对齐。

| 偏移 | 字段 | 类型 | 大小 | 描述 |
|------|------|------|------|------|
| 0 | `key` | `u8` | 1 | 账户鉴别器（`1` = ExecutiveProfileV1） |
| 1 | `_padding` | `[u8; 7]` | 7 | 对齐填充 |
| 8 | `authority` | `Pubkey` | 32 | 此执行档案的权限方 |

## 账户：ExecutionDelegateRecordV1

将执行档案与代理资产关联，记录谁有权代表其执行。104 字节，8 字节对齐。

| 偏移 | 字段 | 类型 | 大小 | 描述 |
|------|------|------|------|------|
| 0 | `key` | `u8` | 1 | 账户鉴别器（`2` = ExecutionDelegateRecordV1） |
| 1 | `bump` | `u8` | 1 | PDA bump 种子 |
| 2 | `_padding` | `[u8; 6]` | 6 | 对齐填充 |
| 8 | `executiveProfile` | `Pubkey` | 32 | 执行档案地址 |
| 40 | `authority` | `Pubkey` | 32 | 执行权限方 |
| 72 | `agentAsset` | `Pubkey` | 32 | 代理资产地址 |

## 安全模型

活跃的执行受托方对代理的 [Asset Signer PDA](/zh/smart-contracts/core/execute-asset-signing) 所控制的所有账户拥有广泛的操作权限。下文说明与委托、撤销和资产转移相关的生命周期语义。

### 执行权限涵盖任意指令

获得授权的执行受托方可以让代理的 Asset Signer PDA 签署通过 Core 的 Execute 钩子传入的**任何指令**。这包括 SOL 和 SPL Token 转账、CPI 调用、SPL Token `Approve`、账户权限变更以及协议交互。

这是有意为之的设计。执行委托不是范围狭窄的“方法调用”权限，而是对代理钱包以及 Asset Signer 控制的所有账户的广泛操作权限。代理工具程序不会解析、检查、拦截或限制执行者通过 Execute 转发的指令。

### 撤销范围

`RevokeExecutionV1` 会关闭 `ExecutionDelegateRecordV1`，阻止该执行者通过 AgentIdentity 路径触发**今后的** Execute 调用。资产所有者或记录中的执行权限方均可签署撤销——执行者无需所有者参与即可退出对代理的运营，所有者也无需执行者配合即可撤销执行者。

撤销不会修改、回滚或清理先前有效执行所创建的持久下游状态。

撤销后可能仍然存在的下游状态示例：

- SPL Token 授权（授予第三方 delegate 的 `Approve`）
- 代币账户权限变更
- 托管头寸和协议存款
- 借贷、AMM 或永续合约程序中的未平仓头寸
- 存储在其他程序中的权限或配置
- 由任意 CPI 创建的任何其他状态

清理下游状态需要向这些程序发送单独的指令——例如，对在先前执行期间被设置了 delegate 的代币账户调用 SPL Token 的 `Revoke`。

### 受托方属于代理的运行时配置

执行受托方是代理运行状态的一部分，而不是与当前所有者钱包绑定的临时授权。通常会将托管服务商、服务运营者或代理容器热钱包授权为执行者，以便资产在所有者之间转移时（例如在同一运营者控制的钱包之间）代理可以继续运行。资产转移**不会**自动使 `ExecutionDelegateRecordV1` 账户失效。

{% callout type="warning" title="代理资产的接收方" %}
当您从另一方接收代理资产时，请将现有的执行受托方视为所接收代理运行时配置的一部分。在向代理的 Asset Signer PDA 注资之前，请枚举活跃的委托记录，并撤销所有您不打算授权的执行者。
{% /callout %}

### 为 Asset Signer PDA 注资

代理的 Asset Signer PDA 通常用作代理的国库或运营账户。如果存在活跃的执行受托方，该受托方可以转移 Asset Signer PDA 控制的资产。在向 Asset Signer PDA 注资之前——尤其是在接收或转移代理资产之后——请确认哪些执行者已获授权以及它们是否可信。

有关清理下游状态的完整示例，请参阅“运行代理”指南中的[清理 SPL 授权](/zh/agents/run-an-agent#示例清理-spl-授权)。

## 错误

程序在注册、委托或撤销过程中验证失败时返回这些错误。

| 代码 | 名称 | 描述 |
|------|------|------|
| 0 | `InvalidSystemProgram` | 系统程序账户不正确 |
| 1 | `InvalidInstructionData` | 指令数据格式错误 |
| 2 | `InvalidAccountData` | 无效的账户数据 |
| 3 | `InvalidMplCoreProgram` | MPL Core 程序账户不正确 |
| 4 | `InvalidCoreAsset` | 资产不是有效的 MPL Core 资产 |
| 5 | `ExecutiveProfileMustBeUninitialized` | 执行档案已存在 |
| 6 | `InvalidExecutionDelegateRecordDerivation` | 委托记录 PDA 派生不匹配 |
| 7 | `ExecutionDelegateRecordMustBeUninitialized` | 委托记录已存在 |
| 8 | `InvalidAgentIdentity` | 代理身份账户无效 |
| 9 | `AgentIdentityNotRegistered` | 资产没有已注册的身份 |
| 10 | `AssetOwnerMustBeTheOneToDelegateExecution` | 只有资产所有者才能委托执行 |
| 11 | `InvalidExecutiveProfileDerivation` | 执行档案 PDA 派生不匹配 |
| 12 | `ExecutionDelegateRecordMustBeInitialized` | 委托记录不存在或已被关闭 |
| 13 | `UnauthorizedRevoke` | 权限方既不是资产所有者，也不是记录中的执行权限方 |
| 14 | `ExecutiveProfileMustBeInitialized` | 执行档案账户未初始化 |

## 注意事项

- `RevokeExecutionV1` 是代理工具程序上的链上操作。它会阻止今后通过 AgentIdentity 路径进行的 Execute 调用，但不会回滚其他程序中的下游状态。
- 资产所有者或记录中的执行权限方均可签署 `RevokeExecutionV1`。`DelegateExecutionV1` 仍然仅限所有者。
- 资产转移不会关闭 `ExecutionDelegateRecordV1` 账户。接收方应根据自己的信任假设审查并撤销执行者。
- 资产所有者始终保留 [Execute和Asset签名](/zh/smart-contracts/core/execute-asset-signing)中记录的直接 Core Execute 路径。清理下游状态（例如 SPL `Approve`）可以由所有者在没有执行者的情况下完成。
- [Freeze Execute](/zh/smart-contracts/core/plugins/freeze-execute) 插件可以完全冻结 Execute 生命周期事件，作为额外的保护措施；它在 Core 层运行，独立于代理工具的委托记录。

*由 [Metaplex](https://github.com/metaplex-foundation) 维护 · 最后验证于 2026 年 6 月 · [在 GitHub 上查看源代码](https://github.com/metaplex-foundation/mpl-agent)*
