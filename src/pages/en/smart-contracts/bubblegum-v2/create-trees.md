---
title: Creating Bubblegum Trees
metaTitle: Creating Bubblegum Trees - Bubblegum V2 - Metaplex
description: Learn how to create and fetch Merkle Trees for compressed NFTs using Bubblegum V2. Covers tree capacity, canopy depth, max depth, and max buffer size configuration.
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
  - q: How do I choose the right tree size for my project?
    a: Use the recommended settings table. For small projects, a depth-14 tree holds 16,384 cNFTs at ~0.34 SOL. For large drops, a depth-20 tree holds 1 million cNFTs at ~8.5 SOL.
  - q: Can I change the tree size after creation?
    a: No. The max depth, max buffer size, and canopy depth are fixed at creation time. You must create a new tree if you need different parameters.
  - q: What is the relationship between max depth and tree capacity?
    a: The maximum number of cNFTs a tree can hold is 2^maxDepth. For example, maxDepth=20 supports 1,048,576 cNFTs.
  - q: What does the max buffer size control?
    a: The max buffer size determines how many concurrent modifications can happen to the tree in the same block. Higher values allow more parallel transactions but increase tree cost.
  - q: Does a Bubblegum tree need a canopy?
    a: No. Bubblegum accepts a canopy depth of 0 at every supported tree depth. A tree where maxDepth minus canopyDepth is greater than 17 should use V1 transactions to transfer, burn, or update its cNFTs.
---

## Summary

**Creating a Bubblegum Tree** is the first step before minting compressed NFTs. This page covers how to create and fetch the two required on-chain accounts: the Merkle Tree account and the TreeConfigV2 PDA.

- Create a Bubblegum Tree with configurable max depth, max buffer size, and canopy depth
- Choose tree parameters based on your project's cNFT capacity needs (16K to 1B+ cNFTs)
- Fetch merkle tree and tree config account data after creation
- Understand the cost tradeoffs for different tree configurations
- A canopy is optional at every tree depth, but 17 proof nodes is the practical limit for legacy and V0 transactions, and longer proofs call for [V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1)

## Introduction

Whilst the data of Compressed NFTs is stored inside transactions and not onchain accounts, we still need some onchain accounts to keep track of the Merkle Tree and its configuration. As such, before we can start minting Compressed NFTs, we need to create two accounts:

- A **Merkle Tree account**. This account holds a generic Merkle Tree that can be used to verify the authenticity of any type of data. It is owned by the [MPL Account Compression Program](https://github.com/metaplex-foundation/mpl-account-compression) forked from the [SPL Account Compression Program](https://spl.solana.com/account-compression). In our case, we will use it to verify the authenticity of Compressed NFTs.
- A **TreeConfigV2 account**. This second account is a PDA derived from the address of the Merkle Tree account. It allows us to store additional configurations for the Merkle Tree that are specific to Compressed NFTs — e.g. the tree creator, the number of minted cNFTs, etc.

With these two accounts, we have everything we need to start minting Compressed NFTs. Note that, we will refer to Merkle Tree accounts with associated Tree Config accounts as **Bubblegum Trees**.

{% diagram height="h-64 md:h-[200px]" %}

{% node %}
{% node #merkle-tree label="Merkle Tree Account" theme="blue" /%}
{% node label="Owner: Account Compression Program" theme="dimmed" /%}
{% /node %}

{% node #tree-config-pda parent="merkle-tree" x="300" label="PDA" theme="crimson" /%}

{% node parent="tree-config-pda" y="60" %}
{% node #tree-config label="Tree Config Account" theme="crimson" /%}
{% node label="Owner: Bubblegum Program" theme="dimmed" /%}
{% /node %}

{% edge from="merkle-tree" to="tree-config-pda" /%}
{% edge from="tree-config-pda" to="tree-config" /%}

{% /diagram %}

## Creating a Bubblegum Tree

Let's now see how one can create both of these accounts to create a Bubblegum Tree. Fortunately, our libraries make this process easy by providing a **Create Tree** operation that takes care of everything for us. This operation accepts a variety of parameters — most of them optional — that allow us to customize the Bubblegum Tree to our needs. The most important ones are:

- **Merkle Tree**: A newly generated signer that will be used to create the Merkle Tree account. The Merkle Tree account will then be accessible at this address.
- **Tree Creator**: The address of the account that will be able to manage the Bubblegum Tree and mint Compressed NFTs.
- **Max Depth** and **Max Buffer Size**: The **Max Depth** parameter is used to compute the maximum number of leaves — and therefore Compressed NFTs — that the Merkle Tree can hold. This maximum is calculated by `2^maxDepth`. The **Max Buffer Size** parameter indicates the minimum concurrency limit of the Merkle Tree. In other words, it defines how many changes can happen in the tree in parallel. These two parameters cannot be chosen arbitrarily and have to be selected from a predefined set of values as displayed in the table below.

Below is an interactive calculator to help you estimate tree creation costs. Enter the number of cNFTs you need, or use the advanced mode to fine-tune all tree parameters and see how they affect cost, proof size, and tree structure.

{% bubblegum-calculator /%}

Below are our recommended tree settings for compatibility within the Solana ecosystem.

| Number of cNFTs | Tree Depth | Canopy Depth | Concurrency Buffer | Tree Cost | Cost per cNFT |
| --------------- | ---------- | ------------ | ------------------ | --------- | ------------- |
| 16,384          | 14         | 8            | 64                 | 0.3358    | 0.00002550    |
| 65,536          | 16         | 10           | 64                 | 0.7069    | 0.00001579    |
| 262,144         | 18         | 12           | 64                 | 2.1042    | 0.00001303    |
| 1,048,576       | 20         | 13           | 1024               | 8.5012    | 0.00001311    |
| 16,777,216      | 24         | 15           | 2048               | 26.1201   | 0.00000656    |
| 67,108,864      | 26         | 17           | 2048               | 70.8213   | 0.00000606    |
| 1,073,741,824   | 30         | 17           | 2048               | 72.6468   | 0.00000507    |

Every recommended setting keeps `maxDepth - canopyDepth` at 13 or less, so its cNFTs can be transferred, burned, and updated with legacy, V0, and V1 transactions.

### Minimum Canopy Depth for a Bubblegum Tree

Bubblegum has no minimum canopy depth: a canopy depth of 0 is accepted for every supported tree depth. The program's canopy check only requires `maxDepth - canopyDepth` to be 30 or less, and the deepest supported tree has a max depth of 30. Canopy depths above 17 are not possible, because the canopy alone would exceed Solana's 10 MB account size limit. Earlier versions of the program required a canopy depth of at least `maxDepth - 17`.

The canopy depth still decides which transaction versions can modify the cNFTs in the tree:

| `maxDepth - canopyDepth` | Transaction versions that fit the proof | Tree cost |
| ------------------------ | --------------------------------------- | --------- |
| 17 or less               | Legacy, V0, and V1                      | Higher for deep trees, because the canopy is larger |
| 18 to 30                 | V1 only                                 | Lowest, because the canopy is small or absent |

These limits assume the proof nodes are passed directly in the transaction, and 17 is a sizing guideline for a single Bubblegum instruction rather than an exact cutoff. A V0 transaction can carry a longer proof only when its proof nodes are loaded from an [Address Lookup Table](/dev-tools/umi/toolbox/address-lookup-table), which is rarely practical because the nodes change as the tree is modified.

For example, a depth-30 tree with a 512 buffer costs about 3.57 SOL with no canopy and about 7.22 SOL at canopy depth 13, the smallest canopy that still fits legacy and V0 transactions. The [Merkle Tree Canopy](/smart-contracts/bubblegum-v2/merkle-tree-canopy#canopy-depth-requirements-by-transaction-version) page compares more configurations.

{% callout type="warning" title="Proofs longer than 17 nodes limit wallet and marketplace support" %}
Tree parameters cannot be changed after creation. If `maxDepth - canopyDepth` is greater than 17, every transfer, burn, delegate, and update of a cNFT in the tree should be sent as a V1 transaction, which requires a wallet that signs transaction version `1` and, when using Umi, Umi 1.6.0 or later. Choose a canopy depth of at least `maxDepth - 17` unless every wallet and tool that will handle the cNFTs supports V1 transactions.
{% /callout %}

The max depths of trees are as follows:

  {% totem %}
  {% totem-accordion title="Max Depth / Max Buffer Size Table" %}

  | Max Depth | Max Buffer Size | Max Number of cNFTs |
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

- **Public**: Whether or not the Bubblegum Tree should be public. If it is public, anyone will be able to mint Compressed NFTs from it. Otherwise, only the Tree Creator or the Tree Delegate (as discussed in [Delegating cNFTs](/smart-contracts/bubblegum-v2/delegate-cnfts)) will be able to mint Compressed NFTs.

Here is how one can create a Bubblegum Tree using our libraries:

{% dialect-switcher title="Create a Bubblegum Tree" %}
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

By default, the Tree Creator is set to the Umi identity and the Public parameter is set to `false`. However, these parameters can be customized as shown in the example below.

```ts
const customTreeCreator = generateSigner(umi)
const builder = await createTreeV2(umi, {
  // ...
  treeCreator: customTreeCreator,
  public: true,
})
```

The canopy depth defaults to 0 and is set with the `canopyDepth` parameter. The example below creates a depth-30 tree with no canopy, whose cNFTs should be modified with V1 transactions.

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

## Fetching a Bubblegum Tree

Since a **Bubblegum Tree** is composed of two onchain accounts, let's see how to fetch either of them.

### Fetching a Merkle Tree

The Merkle Tree account contains various information about the tree such as:

- The **Tree Header** which stores the **Max Depth**, the **Max Buffer Size**, the **Authority** of the tree and the **Creation Slot** of when the tree was created.
- The **Tree** itself which stores low-level information about the tree such as its **Change Logs** (or roots), its **Sequence Number**, etc. We talk more about Concurrent Merkle Trees in a [dedicated page](/smart-contracts/bubblegum-v2/concurrent-merkle-trees) of this documentation.
- The **Canopy** as discussed in the [Merkle Tree Canopy](/smart-contracts/bubblegum-v2/merkle-tree-canopy) page.

Here is how one can fetch all of that data using our libraries:

{% dialect-switcher title="Fetch a Merkle Tree" %}
{% dialect title="JavaScript" id="js" %}

```ts
import {
  fetchMerkleTree,
} from "@metaplex-foundation/mpl-account-compression";

const merkleTreeAccount = await fetchMerkleTree(umi, merkleTree)
```

{% /dialect %}
{% /dialect-switcher %}

### Fetching a Tree Config

The Tree Config account contains data specific to Compressed NFTs. It stores:

- The **Tree Creator** of the Bubblegum Tree.
- The **Tree Delegate** of the Bubblegum Tree, if any. Otherwise, it is set to the **Tree Creator**.
- The **Total Capacity** of the Bubblegum Tree which is the maximum number of cNFTs that can be minted from the tree.
- The **Number Minted** which keeps track of the number of cNFTs minted into the tree. This value is important as it is used as a **Nonce** ("number used once") value for operations to ensure the Merkle tree leaves are unique. Thus, this nonce acts as a tree-scoped unique identifier of the asset.
- The **Is Public** parameter which indicates whether or not anyone can mint cNFTs from the tree.
- **Is Decompressible** is only valid for Bubblegum V1.
- **Version** is the version of the LeafSchema that can be used.

Here is how one can fetch all of that data using our libraries:

{% dialect-switcher title="Fetch a Tree Config" %}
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
- No supported tree depth requires a canopy. A tree where `maxDepth - canopyDepth` is greater than 17 should use V1 transactions (Umi 1.6.0 or later when using Umi) to modify its cNFTs.
- The Tree Creator is stored in the TreeConfigV2 account and can delegate minting authority to another account (see [Delegating Trees](/smart-contracts/bubblegum-v2/delegate-trees)).
- Public trees allow anyone to mint. Private trees restrict minting to the Tree Creator or Tree Delegate.

## FAQ

### How do I choose the right tree size for my project?

Use the recommended settings table. For small projects or testing, a depth-14 tree holds 16,384 cNFTs at ~0.34 SOL. For large collections, a depth-20 tree holds 1 million cNFTs at ~8.5 SOL. For very large drops, depth-24+ trees hold millions to billions of cNFTs.

### Can I change the tree size after creation?

No. The max depth, max buffer size, and canopy depth are all fixed at creation time and cannot be modified. If you need different parameters, you must create a new tree.

### What is the relationship between max depth and tree capacity?

The maximum number of cNFTs a tree can hold is calculated as `2^maxDepth`. For example, `maxDepth=14` supports 16,384 cNFTs, `maxDepth=20` supports 1,048,576, and `maxDepth=30` supports over 1 billion.

### What does the max buffer size control?

The max buffer size determines the minimum concurrency limit — how many modifications can happen to the tree within the same Solana block. Higher values allow more parallel transactions (mints, transfers, burns) but increase the tree's rent cost.

### Does a Bubblegum tree need a canopy?

No. Bubblegum accepts a canopy depth of 0 at every supported tree depth. A tree where `maxDepth - canopyDepth` is greater than 17 should use [V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1) to transfer, burn, or update its cNFTs, so keep the canopy depth at `maxDepth - 17` or more for the widest wallet support.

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
