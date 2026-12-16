---
title: 创建Bubblegum树
metaTitle: 创建Bubblegum树 - Bubblegum V2
description: 了解如何创建和获取可以容纳压缩NFT的新默克尔树。
created: '01-15-2025'
updated: '12-16-2026'
keywords:
  - merkle tree
  - create tree
  - tree capacity
  - canopy depth
  - Bubblegum tree
  - cNFT tree
  - max depth
  - max buffer size
about:
  - Compressed NFTs
  - Merkle trees
  - Solana accounts
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: 如何为我的项目选择合适的树大小？
    a: 使用推荐设置表。对于小型项目，深度14的树以约0.34 SOL可容纳16,384个cNFT。对于大型投放，深度20的树以约8.5 SOL可容纳100万个cNFT。
  - q: 创建后可以更改树的大小吗？
    a: 不可以。最大深度、最大缓冲区大小和树冠深度在创建时固定。如果需要不同的参数，必须创建新树。
  - q: 最大深度和树容量之间有什么关系？
    a: 树可以容纳的cNFT最大数量为2^maxDepth。例如，maxDepth=20支持1,048,576个cNFT。
  - q: 最大缓冲区大小控制什么？
    a: 最大缓冲区大小决定在同一区块中可以对树进行多少并发修改。较高的值允许更多并行交易，但会增加树的成本。
  - q: Bubblegum树需要树冠吗？
    a: 不需要。在所有受支持的树深度下，Bubblegum都接受树冠深度0。如果maxDepth减去canopyDepth大于17，则转移、销毁或更新其中的cNFT时应使用V1交易。
---

## Summary

**Creating a Bubblegum Tree** is the first step before minting compressed NFTs. This page covers how to create and fetch the two required on-chain accounts: the Merkle Tree account and the TreeConfigV2 PDA.

- Create a Bubblegum Tree with configurable max depth, max buffer size, and canopy depth
- Choose tree parameters based on your project's cNFT capacity needs (16K to 1B+ cNFTs)
- Fetch merkle tree and tree config account data after creation
- Understand the cost tradeoffs for different tree configurations
- 在所有树深度下树冠都是可选的，但旧版交易和V0交易实际可容纳的证明节点上限为17个，更长的证明应使用[V1交易](/zh/dev-tools/umi/guides/migrate-to-transaction-v1)

## 介绍

虽然压缩NFT的数据存储在交易中而不是链上账户中，但我们仍然需要一些链上账户来跟踪默克尔树及其配置。因此，在开始铸造压缩NFT之前，我们需要创建两个账户：

- **默克尔树账户**。此账户持有一个通用默克尔树，可用于验证任何类型数据的真实性。它由[MPL Account Compression程序](https://github.com/metaplex-foundation/mpl-account-compression)拥有，该程序从[SPL Account Compression程序](https://spl.solana.com/account-compression)分叉。在我们的案例中，我们将使用它来验证压缩NFT的真实性。
- **TreeConfigV2账户**。第二个账户是从默克尔树账户地址派生的PDA。它允许我们存储特定于压缩NFT的默克尔树额外配置——例如，树创建者、已铸造cNFT数量等。

有了这两个账户，我们就有了开始铸造压缩NFT所需的一切。请注意，我们将带有关联Tree Config账户的默克尔树账户称为**Bubblegum树**。

{% diagram height="h-64 md:h-[200px]" %}

{% node %}
{% node #merkle-tree label="默克尔树账户" theme="blue" /%}
{% node label="所有者: Account Compression程序" theme="dimmed" /%}
{% /node %}

{% node #tree-config-pda parent="merkle-tree" x="300" label="PDA" theme="crimson" /%}

{% node parent="tree-config-pda" y="60" %}
{% node #tree-config label="Tree Config账户" theme="crimson" /%}
{% node label="所有者: Bubblegum程序" theme="dimmed" /%}
{% /node %}

{% edge from="merkle-tree" to="tree-config-pda" /%}
{% edge from="tree-config-pda" to="tree-config" /%}

{% /diagram %}

## 创建Bubblegum树

现在让我们看看如何创建这两个账户来创建Bubblegum树。幸运的是，我们的库通过提供**创建树**操作使这个过程变得简单，该操作为我们处理一切。此操作接受各种参数——大多数是可选的——允许我们根据需要自定义Bubblegum树。最重要的参数是：

- **默克尔树**：一个新生成的签名者，将用于创建默克尔树账户。然后可以通过此地址访问默克尔树账户。
- **树创建者**：能够管理Bubblegum树和铸造压缩NFT的账户地址。
- **最大深度**和**最大缓冲区大小**：**最大深度**参数用于计算默克尔树可以容纳的最大叶子数——因此也是压缩NFT数。此最大值按`2^maxDepth`计算。**最大缓冲区大小**参数指示默克尔树的最小并发限制。换句话说，它定义了树中可以并行发生多少更改。这两个参数不能任意选择，必须从预定义的值集中选择，如下表所示。

以下交互式计算器可帮助您估算树创建成本。输入您需要的cNFT数量，或使用高级模式微调所有树参数，查看它们如何影响成本、证明大小和树结构。

{% bubblegum-calculator /%}

以下是我们推荐的与Solana生态系统兼容的树设置。

| cNFT数量 | 树深度 | 树冠深度 | 并发缓冲区 | 树成本 | 每个cNFT成本 |
| --------------- | ---------- | ------------ | ------------------ | --------- | ------------- |
| 16,384          | 14         | 8            | 64                 | 0.3358    | 0.00002550    |
| 65,536          | 16         | 10           | 64                 | 0.7069    | 0.00001579    |
| 262,144         | 18         | 12           | 64                 | 2.1042    | 0.00001303    |
| 1,048,576       | 20         | 13           | 1024               | 8.5012    | 0.00001311    |
| 16,777,216      | 24         | 15           | 2048               | 26.1201   | 0.00000656    |
| 67,108,864      | 26         | 17           | 2048               | 70.8213   | 0.00000606    |
| 1,073,741,824   | 30         | 17           | 2048               | 72.6468   | 0.00000507    |

所有推荐设置的`maxDepth - canopyDepth`都不超过13，因此其cNFT可以通过旧版交易、V0交易和V1交易进行转移、销毁和更新。

### Bubblegum树的最小树冠深度

Bubblegum没有最小树冠深度要求：在所有受支持的树深度下都接受树冠深度0。程序的树冠检查只要求`maxDepth - canopyDepth`不超过30，而受支持的最深的树的最大深度为30。树冠深度不能超过17，因为仅树冠本身就会超过Solana的10 MB账户大小上限。早期版本的程序要求树冠深度至少为`maxDepth - 17`。

不过，树冠深度仍然决定了哪些交易版本可以修改树中的cNFT：

| `maxDepth - canopyDepth` | 能容纳证明的交易版本 | 树成本 |
| ------------------------ | -------------------- | ------ |
| 不超过17                 | 旧版交易、V0和V1     | 深层树的成本更高，因为树冠更大 |
| 18至30                   | 仅限V1               | 最低，因为树冠很小或没有树冠 |

这些限制假定证明节点直接在交易中传递，并且17只是针对单条Bubblegum指令的大小参考值，而不是精确的界限。只有从[地址查找表](/zh/dev-tools/umi/toolbox/address-lookup-table)加载证明节点时，V0交易才能容纳更长的证明，但由于节点会随树的修改而变化，这通常并不实用。

例如，缓冲区大小为512的深度30树在没有树冠时约需3.57 SOL，而在树冠深度13（仍能适配旧版交易和V0交易的最小树冠）时约需7.22 SOL。[默克尔树树冠](/zh/smart-contracts/bubblegum-v2/merkle-tree-canopy#canopy-depth-requirements-by-transaction-version)页面比较了更多配置。

{% callout type="warning" title="超过17个节点的证明会限制钱包和市场的支持范围" %}
树参数在创建后无法更改。如果`maxDepth - canopyDepth`大于17，树中cNFT的每次转移、销毁、委托和更新都应作为V1交易发送，这需要能够签署交易版本`1`的钱包；如果使用Umi，还需要Umi 1.6.0或更高版本。除非处理这些cNFT的所有钱包和工具都支持V1交易，否则请选择不小于`maxDepth - 17`的树冠深度。
{% /callout %}

树的最大深度如下：

  {% totem %}
  {% totem-accordion title="最大深度 / 最大缓冲区大小表" %}

  | 最大深度 | 最大缓冲区大小 | cNFT最大数量 |
  | --------- | --------------- | ------------------- |
  | 3         | 8               | 8                   |
  | 5         | 8               | 32                  |
  | 14        | 64              | 16,384              |
  | 14        | 256             | 16,384              |
  | 14        | 1,024           | 16,384              |
  | 14        | 2,048           | 16,384              |
  | 15        | 64              | 32,768              |
  | 16        | 64              | 65,536              |
  | 17        | 64              | 131,072             |
  | 18        | 64              | 262,144             |
  | 19        | 64              | 524,288             |
  | 20        | 64              | 1,048,576           |
  | 20        | 256             | 1,048,576           |
  | 20        | 1,024           | 1,048,576           |
  | 20        | 2,048           | 1,048,576           |
  | 24        | 64              | 16,777,216          |
  | 24        | 256             | 16,777,216          |
  | 24        | 512             | 16,777,216          |
  | 24        | 1,024           | 16,777,216          |
  | 24        | 2,048           | 16,777,216          |
  | 26        | 512             | 67,108,864          |
  | 26        | 1,024           | 67,108,864          |
  | 26        | 2,048           | 67,108,864          |
  | 30        | 512             | 1,073,741,824       |
  | 30        | 1,024           | 1,073,741,824       |
  | 30        | 2,048           | 1,073,741,824       |

  {% /totem-accordion %}
  {% /totem %}

- **公开**：Bubblegum树是否应该公开。如果是公开的，任何人都可以从中铸造压缩NFT。否则，只有树创建者或树委托人（如[委托cNFT](/zh/smart-contracts/bubblegum-v2/delegate-cnfts)中讨论的）才能铸造压缩NFT。

以下是如何使用我们的库创建Bubblegum树：

{% dialect-switcher title="创建Bubblegum树" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}

```ts
import { generateSigner } from '@metaplex-foundation/umi'
import { createTreeV2 } from '@metaplex-foundation/mpl-bubblegum'

const merkleTree = generateSigner(umi)
const builder = await createTreeV2(umi, {
        merkleTree,
        maxBufferSize: 64,
        maxDepth: 14,
      })

await builder.sendAndConfirm(umi)
```

默认情况下，树创建者设置为Umi身份，公开参数设置为`false`。但是，可以如下例所示自定义这些参数。

```ts
const customTreeCreator = generateSigner(umi)
const builder = await createTreeV2(umi, {
  // ...
  treeCreator: customTreeCreator,
  public: true,
})
```

树冠深度默认为0，可通过`canopyDepth`参数设置。下面的示例创建一棵没有树冠的深度30树，其cNFT应通过V1交易进行修改。

```ts {% title="create-tree-without-canopy.ts" %}
const merkleTree = generateSigner(umi)
const builder = await createTreeV2(umi, {
  merkleTree,
  maxDepth: 30,
  maxBufferSize: 512,
  canopyDepth: 0, // 30 proof nodes per transaction: use V1 transactions
})

await builder.sendAndConfirm(umi)
```

{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## 获取Bubblegum树

由于**Bubblegum树**由两个链上账户组成，让我们看看如何获取它们中的任何一个。

### 获取默克尔树

默克尔树账户包含关于树的各种信息，例如：

- **树头**，存储**最大深度**、**最大缓冲区大小**、树的**权限**以及树创建时的**创建Slot**。
- **树**本身，存储关于树的低级信息，例如其**更改日志**（或根）、其**序列号**等。我们在本文档的[专门页面](/zh/smart-contracts/bubblegum-v2/concurrent-merkle-trees)中更多地讨论并发默克尔树。
- **树冠**，如[默克尔树树冠](/zh/smart-contracts/bubblegum-v2/merkle-tree-canopy)页面中讨论的。

以下是如何使用我们的库获取所有这些数据：

{% dialect-switcher title="获取默克尔树" %}
{% dialect title="JavaScript" id="js" %}

```ts
import {
  fetchMerkleTree,
} from "@metaplex-foundation/mpl-account-compression";

const merkleTreeAccount = await fetchMerkleTree(umi, merkleTree)
```

{% /dialect %}
{% /dialect-switcher %}

### 获取Tree Config

Tree Config账户包含特定于压缩NFT的数据。它存储：

- Bubblegum树的**树创建者**。
- Bubblegum树的**树委托人**（如果有）。否则，设置为**树创建者**。
- Bubblegum树的**总容量**，即可以从树中铸造的cNFT最大数量。
- **已铸造数量**，跟踪铸造到树中的cNFT数量。这个值很重要，因为它被用作操作的**Nonce**（"一次性使用数字"）值，以确保默克尔树叶子是唯一的。因此，这个nonce充当资产的树范围唯一标识符。
- **是否公开**参数，指示是否任何人都可以从树中铸造cNFT。
- **是否可解压**仅对Bubblegum V1有效。
- **版本**是可以使用的LeafSchema版本。

以下是如何使用我们的库获取所有这些数据：

{% dialect-switcher title="获取Tree Config" %}
{% dialect title="JavaScript" id="js" %}

```ts
import { fetchTreeConfigFromSeeds } from '@metaplex-foundation/mpl-bubblegum';

const treeConfig = await fetchTreeConfigFromSeeds(umi, { merkleTree });
```

{% /dialect %}
{% /dialect-switcher %}

## Notes

- Tree parameters (max depth, max buffer size, canopy depth) are **immutable** after creation. Choose carefully based on your project's needs.
- Larger trees cost more in rent but have a lower per-cNFT cost. See the recommended settings table above for cost estimates.
- 没有任何受支持的树深度必须使用树冠。`maxDepth - canopyDepth`大于17的树应使用V1交易（使用Umi时需要1.6.0或更高版本）来修改其cNFT。
- The Tree Creator is stored in the TreeConfigV2 account and can delegate minting authority to another account (see [Delegating Trees](/smart-contracts/bubblegum-v2/delegate-trees)).
- Public trees allow anyone to mint. Private trees restrict minting to the Tree Creator or Tree Delegate.

## FAQ

### 如何为我的项目选择合适的树大小？

使用推荐设置表。对于小型项目，深度14的树以约0.34 SOL可容纳16,384个cNFT。对于大型投放，深度20的树以约8.5 SOL可容纳100万个cNFT。

### 创建后可以更改树的大小吗？

不可以。最大深度、最大缓冲区大小和树冠深度在创建时固定。如果需要不同的参数，必须创建新树。

### 最大深度和树容量之间有什么关系？

树可以容纳的cNFT最大数量为2^maxDepth。例如，maxDepth=20支持1,048,576个cNFT。

### 最大缓冲区大小控制什么？

最大缓冲区大小决定在同一区块中可以对树进行多少并发修改。较高的值允许更多并行交易，但会增加树的成本。

### Bubblegum树需要树冠吗？

不需要。在所有受支持的树深度下，Bubblegum都接受树冠深度0。如果`maxDepth - canopyDepth`大于17，则转移、销毁或更新其中的cNFT时应使用[V1交易](/zh/dev-tools/umi/guides/migrate-to-transaction-v1)。为获得最广泛的钱包支持，请将树冠深度保持在`maxDepth - 17`或以上。

## Glossary

| Term | Definition |
|------|------------|
| **Bubblegum Tree** | The combination of a Merkle Tree account and its associated TreeConfigV2 PDA |
| **Merkle Tree Account** | The on-chain account holding the merkle tree data, owned by the MPL Account Compression Program |
| **TreeConfigV2** | A PDA derived from the Merkle Tree address, storing Bubblegum-specific config (creator, delegate, capacity, mint count, public flag) |
| **Max Depth** | The maximum depth of the merkle tree, determining capacity as 2^maxDepth |
| **Max Buffer Size** | The number of change log entries stored, determining how many concurrent modifications the tree supports per block |
| **Canopy Depth** | The number of upper tree levels cached on-chain, reducing proof sizes in transactions |
| **Tree Creator** | The account that created the tree and has authority to manage it and mint cNFTs |
| **Tree Delegate** | An account authorized by the Tree Creator to mint cNFTs on their behalf |
