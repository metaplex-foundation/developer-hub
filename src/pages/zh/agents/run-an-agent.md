---
title: 运行代理
metaTitle: 在 Solana 上运行代理 | Metaplex Agent Registry
description: 设置执行者配置文件、委托执行，并了解在 Solana 上运行自主代理的安全模型。
keywords:
  - run agent
  - executive profile
  - execution delegation
  - revoke execution
  - Agent Tools
  - autonomous agent
programmingLanguage:
  - JavaScript
  - TypeScript
about:
  - Execution Delegation
  - Solana
  - Metaplex
proficiencyLevel: Intermediate
created: '03-11-2026'
updated: '12-21-2026'
faqs:
  - q: RevokeExecutionV1 究竟会阻止什么？
    a: 它会关闭 ExecutionDelegateRecordV1，使该执行者无法再通过 AgentIdentity 路径触发 Execute。它不会修改 SPL Token 授权或先前执行所创建的其他下游状态——详情请参阅安全模型。
  - q: 谁可以签署 RevokeExecutionV1？
    a: 资产所有者或委托中记录的执行者权限方。资产所有者无需执行者配合即可撤销，执行者也可以在没有所有者参与的情况下自行退出。
  - q: 如何清理先前执行期间授予的 SPL 代币授权？
    a: 通过 Core 的 Execute 路径，对受影响的代币账户调用 SPL Token 的 Revoke 指令。由于 Core Execute 会将所有者作为签名者进行验证，资产所有者无需活跃的执行者即可直接完成此操作。
---

设置执行者配置文件、委托执行并撤销受托方，以在 Solana 上运行代理。{% .lead %}

## 概述

执行委托允许链下执行者代表代理资产签署交易，弥合链上身份与链下操作之间的差距。

- **注册执行者配置文件** — 每个钱包一次性的链上设置，创建可验证的运营者身份
- **委托执行** — 资产所有者通过链上委托记录将其代理链接到特定执行者
- **验证委托** — 派生委托记录 PDA 并检查账户是否存在
- **撤销执行** — 关闭委托记录，阻止该执行者今后的 Execute 调用
- **需要**一个[已注册的代理](/agents/register-agent)和 `@metaplex-foundation/mpl-agent-registry` 包（v0.2.0+）

有关委托的生命周期和安全语义（包括执行者可以做什么、撤销涵盖什么以及资产转移后仍然保留什么），请参阅 Agent Tools 参考中的[安全模型](/zh/smart-contracts/mpl-agent/tools#安全模型)。

## 快速开始

1. [为什么需要委托](#为什么需要委托) — 了解委托解决的问题
2. [注册执行者配置文件](#注册执行者配置文件) — 每个钱包一次性设置
3. [委托执行](#委托执行) — 将代理链接到执行者
4. [验证委托](#验证委托) — 确认委托记录存在
5. [撤销执行](#撤销执行) — 关闭委托记录
6. [清理 SPL 授权](#示例清理-spl-授权) — 所有者清理下游状态
7. [完整示例](#完整示例) — 端到端代码示例

## 为什么需要委托

每个 Core 资产都有一个内置钱包（[Asset Signer](/smart-contracts/core/execute-asset-signing)）——一个没有私钥的 PDA，这意味着它不会被盗。只有资产本身才能通过 Core 的 Execute 生命周期钩子为该钱包签名。

问题在于 Solana 不支持后台任务或链上推理。代理无法自行唤醒并提交交易。必须由链下的某个东西来执行。但代理所有者也不应该必须坐在电脑前批准每个操作。

执行委托弥合了这一差距。所有者委托给一个**执行者**——一个受信任的链下运营者，使用 Execute 钩子代表代理签署交易。所有者控制谁来运行他们的代理，而无需为每笔交易保持在线。

## 什么是执行者？

执行者是一个链上配置文件，代表被授权运营代理资产的钱包。可以将其视为服务账户：您将钱包注册为执行者一次，然后各个代理所有者可以将执行委托给它。

这将**身份**（代理是谁）与**执行**（谁来运营）分离。执行者配置文件是从钱包公钥派生的 PDA——每个钱包一个。委托是按资产进行的：代理所有者创建一个将其代理链接到特定执行者的委托记录。一个执行者可以运行许多代理，所有者可以在不触及代理身份的情况下切换执行者。

每个执行者配置文件都存在于链上，因此注册表充当可验证的目录。任何人都可以枚举配置文件，查看执行者运营哪些代理，并检查委托历史。这为执行者根据其链上记录进行评级的声誉层奠定了基础。

## 前提条件

您需要一个具有身份记录和 AgentIdentity 插件的[已注册代理](/agents/register-agent)，以及 `@metaplex-foundation/mpl-agent-registry` 包（v0.2.0+）。

## 注册执行者配置文件

在执行者运行任何代理之前，它需要一个配置文件。这是每个钱包一次性的设置：

```typescript
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { mplAgentTools } from '@metaplex-foundation/mpl-agent-registry';
import { registerExecutiveV1 } from '@metaplex-foundation/mpl-agent-registry';

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplAgentTools());

await registerExecutiveV1(umi, {
  payer: umi.payer,
}).sendAndConfirm(umi);
```

配置文件 PDA 从种子 `["executive_profile", <authority>]` 派生，因此每个钱包只能有一个。

## 委托执行

执行者配置文件就位后，代理资产所有者可以将执行委托给它。这将在链上创建一个将代理链接到执行者的委托记录：

{% callout title="操作权限" %}
执行受托方可以让代理的 Asset Signer PDA 签署通过 Core 的 Execute 钩子传入的任何指令。请仅委托给您信任其运行代理的运营者，并查看 Agent Tools 参考中的[安全模型](/zh/smart-contracts/mpl-agent/tools#安全模型)，了解完整的生命周期语义。
{% /callout %}

```typescript
import { delegateExecutionV1 } from '@metaplex-foundation/mpl-agent-registry';
import { findAgentIdentityV1Pda, findExecutiveProfileV1Pda } from '@metaplex-foundation/mpl-agent-registry';

const agentIdentity = findAgentIdentityV1Pda(umi, { asset: agentAssetPublicKey });
const executiveProfile = findExecutiveProfileV1Pda(umi, { authority: executiveAuthorityPublicKey });

await delegateExecutionV1(umi, {
  agentAsset: agentAssetPublicKey,
  agentIdentity,
  executiveProfile,
}).sendAndConfirm(umi);
```

只有资产所有者可以委托执行。程序验证：

- 执行者配置文件存在
- 代理资产是有效的 MPL Core 资产
- 代理具有已注册的身份
- 签名者是资产所有者

## 参数

### RegisterExecutiveV1

| 参数 | 说明 |
|-----------|-------------|
| `payer` | 支付租金和费用（也用作权限） |
| `authority` | 拥有此执行者配置文件的钱包（默认为 `payer`） |

### DelegateExecutionV1

| 参数 | 说明 |
|-----------|-------------|
| `agentAsset` | 已注册代理的 MPL Core 资产 |
| `agentIdentity` | 资产的代理身份 PDA |
| `executiveProfile` | 要委托的执行者配置文件 PDA |
| `payer` | 支付租金和费用（默认为 `umi.payer`） |
| `authority` | 必须是资产所有者（默认为 `payer`） |

## 验证委托

要检查委托是否存在，派生委托记录 PDA 并查看账户是否存在：

```typescript
import {
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const executiveProfile = findExecutiveProfileV1Pda(umi, {
  authority: executiveAuthorityPublicKey,
});

const delegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: agentAssetPublicKey,
});

const account = await umi.rpc.getAccount(delegateRecord);
console.log('Delegated:', account.exists);
```

## 撤销执行

`RevokeExecutionV1` 会关闭委托记录，使执行者无法再通过 AgentIdentity 路径触发 Execute。资产所有者或委托中记录的执行者权限方均可签名。

```typescript
import {
  revokeExecutionV1,
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const executiveProfile = findExecutiveProfileV1Pda(umi, {
  authority: executiveAuthorityPublicKey,
});

const executionDelegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: agentAssetPublicKey,
});

await revokeExecutionV1(umi, {
  executionDelegateRecord,
  agentAsset: agentAssetPublicKey,
  destination: umi.payer.publicKey, // refunded rent recipient
}).sendAndConfirm(umi);
```

程序验证签名者是资产所有者或记录中的执行者权限方，然后关闭 `ExecutionDelegateRecordV1` 账户并将其租金退还给 `destination`。撤销会阻止今后通过 AgentIdentity 路径进行的执行，但不会回滚先前执行所创建的状态。要清理先前执行期间授予的 SPL 授权，请参阅下方的[清理 SPL 授权](#示例清理-spl-授权)。完整的生命周期请参阅[安全模型](/zh/smart-contracts/mpl-agent/tools#安全模型)。

## 示例：清理 SPL 授权

如果先前的执行在 Asset Signer PDA 拥有的代币账户上授予了 SPL Token 授权，该授权在 `RevokeExecutionV1` 之后仍然存在，必须通过 SPL Token 程序撤销。资产所有者可以通过 Core 的 Execute 路径直接完成此操作——不需要活跃的执行者，因为 Core Execute 会将资产所有者作为签名者进行验证。

此示例撤销 Asset Signer 在 `splTokenMint` 的关联代币账户上的授权。如果授权位于 Asset Signer 拥有的其他代币账户上，请将该账户作为 `source` 传入。

```typescript {% title="clean-up-spl-approval.ts" %}
import { execute, findAssetSignerPda, fetchAsset, fetchCollection } from '@metaplex-foundation/mpl-core';
import { revokeTokenDelegate, findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';
import { createNoopSigner, publicKey } from '@metaplex-foundation/umi';

const asset = await fetchAsset(umi, agentAssetPublicKey);
const collection = asset.updateAuthority.type === 'Collection' && asset.updateAuthority.address
  ? await fetchCollection(umi, asset.updateAuthority.address)
  : undefined;

const assetSignerPda = findAssetSignerPda(umi, { asset: agentAssetPublicKey });
const tokenAccount = findAssociatedTokenPda(umi, {
  mint: splTokenMint,
  owner: publicKey(assetSignerPda),
});

const splRevokeIx = revokeTokenDelegate(umi, {
  source: tokenAccount,
  owner: createNoopSigner(publicKey(assetSignerPda)),
});

await execute(umi, {
  asset,
  collection,
  instructions: splRevokeIx,
}).sendAndConfirm(umi);
```

同样的模式适用于其他下游状态——托管头寸、已委托的权限或特定程序的许可，都需要在拥有它们的程序中撤销。

## 完整示例

```typescript
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { generateSigner } from '@metaplex-foundation/umi';
import { create, createCollection } from '@metaplex-foundation/mpl-core';
import { mplAgentIdentity, mplAgentTools } from '@metaplex-foundation/mpl-agent-registry';
import {
  registerIdentityV1,
  registerExecutiveV1,
  delegateExecutionV1,
  revokeExecutionV1,
  findAgentIdentityV1Pda,
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplAgentIdentity())
  .use(mplAgentTools());

// 1. Create a collection
const collection = generateSigner(umi);
await createCollection(umi, {
  collection,
  name: 'Agent Collection',
  uri: 'https://example.com/collection.json',
}).sendAndConfirm(umi);

// 2. Create an asset
const asset = generateSigner(umi);
await create(umi, {
  asset,
  name: 'My Agent',
  uri: 'https://example.com/agent.json',
  collection,
}).sendAndConfirm(umi);

// 3. Register identity
await registerIdentityV1(umi, {
  asset: asset.publicKey,
  collection: collection.publicKey,
  agentRegistrationUri: 'https://example.com/agent-registration.json',
}).sendAndConfirm(umi);

// 4. Register executive profile
await registerExecutiveV1(umi, {
  payer: umi.payer,
}).sendAndConfirm(umi);

// 5. Delegate execution
const agentIdentity = findAgentIdentityV1Pda(umi, { asset: asset.publicKey });
const executiveProfile = findExecutiveProfileV1Pda(umi, { authority: umi.payer.publicKey });

await delegateExecutionV1(umi, {
  agentAsset: asset.publicKey,
  agentIdentity,
  executiveProfile,
}).sendAndConfirm(umi);

// 6. (Later) Revoke the execution delegate. Either the asset owner or the executive
//    authority on the record can revoke. This stops future Execute calls from this
//    executive through the AgentIdentity path. Downstream state created during
//    delegation must be cleaned up separately.
const executionDelegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: asset.publicKey,
});

await revokeExecutionV1(umi, {
  executionDelegateRecord,
  agentAsset: asset.publicKey,
  destination: umi.payer.publicKey,
}).sendAndConfirm(umi);
```

## 注意事项

- 每个钱包只能有一个执行者配置文件。PDA 从 `["executive_profile", <authority>]` 派生，因此使用同一钱包再次调用 `registerExecutiveV1` 将失败。
- 委托是按资产进行的——所有者必须为每个要让执行者运营的代理创建单独的委托记录。
- 只有资产所有者可以委托执行。撤销可以由资产所有者或委托中记录的执行者权限方签名。
- 所有者可以通过撤销现有委托记录并使用不同的执行者配置文件创建新记录来切换执行者，也可以在不撤销第一个受托方的情况下添加第二个受托方。
- 有关执行者可以做什么、撤销涵盖什么以及受托方在资产转移后的行为，请参阅[安全模型](/zh/smart-contracts/mpl-agent/tools#安全模型)。

## FAQ

### RevokeExecutionV1 究竟会阻止什么？

它会关闭 `ExecutionDelegateRecordV1`，使该执行者无法再通过 AgentIdentity 路径触发 Execute。它不会修改 SPL Token 授权或先前执行所创建的其他下游状态——完整范围请参阅[安全模型](/zh/smart-contracts/mpl-agent/tools#安全模型)。

### 谁可以签署 RevokeExecutionV1？

资产所有者或委托中记录的执行者权限方。资产所有者无需执行者配合即可撤销，执行者也可以在没有所有者参与的情况下自行退出。

### 如何清理先前执行期间授予的 SPL 代币授权？

通过 Core 的 [Execute 路径](/zh/smart-contracts/core/execute-asset-signing)，对受影响的代币账户调用 SPL Token 的 `Revoke` 指令。由于 Core Execute 会将所有者作为签名者进行验证，资产所有者无需活跃的执行者即可直接完成此操作。完整代码请参阅[示例：清理 SPL 授权](#示例清理-spl-授权)。

有关账户布局、PDA 派生详情、错误代码以及完整的生命周期和安全模型，请参阅 [Agent Tools](/zh/smart-contracts/mpl-agent/tools) 智能合约参考。
