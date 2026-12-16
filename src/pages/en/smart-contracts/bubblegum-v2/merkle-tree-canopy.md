---
title: Merkle Tree Canopy
metaTitle: Merkle Tree Canopy - Bubblegum V2 - Metaplex
description: Learn how the merkle tree canopy reduces proof sizes and enables composability for compressed NFTs in Bubblegum V2. Covers canopy depth, when a canopy is required, V1 transactions, cost tradeoffs, and transaction size.
created: '01-15-2025'
updated: '12-16-2026'
keywords:
  - canopy
  - merkle proof
  - proof path
  - transaction size
  - canopy depth
  - composability
  - V1 transactions
  - no canopy tree
about:
  - Merkle trees
  - Transaction optimization
  - Compressed NFTs
proficiencyLevel: Advanced
faqs:
  - q: Is a canopy required for a Bubblegum tree?
    a: No. Bubblegum accepts a canopy depth of 0 at every supported tree depth, up to depth 30. Trees that leave more than 17 proof nodes outside the canopy should be modified with V1 transactions.
  - q: Which canopy depth keeps cNFTs compatible with wallets that do not support V1 transactions?
    a: Choose a canopy depth of at least maxDepth minus 17. That keeps every proof at 17 nodes or fewer, which fits in legacy and V0 transactions.
  - q: How much does removing the canopy save on a depth-30 tree?
    a: A depth-30 tree with a 512 buffer costs about 3.57 SOL with no canopy, compared with about 7.22 SOL at canopy depth 13 and about 61.96 SOL at canopy depth 17.
  - q: Can Address Lookup Tables replace a canopy?
    a: Not reliably. A V0 transaction can load proof nodes from an Address Lookup Table, but proof nodes change as the tree is modified, and each new node must be added to the table in an earlier transaction. V1 transactions do not support Address Lookup Tables.
---

## Summary

**The Merkle Tree Canopy** caches the upper nodes of the merkle tree on-chain, reducing the proof data that must be sent in transactions. This page covers how the canopy works, when a canopy is required, its cost implications, and the tradeoff between composability and storage cost.

- The canopy stores the top n levels of the tree, reducing proof sizes from d to d-n nodes
- A canopy is optional at every supported tree depth, but proofs longer than 17 nodes should use [V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1)
- Larger canopies enable better composability with other Solana programs in the same transaction
- Canopy size is fixed at tree creation and adds (2^(n+1) - 2) * 32 bytes to the tree account

## Introduction

The canopy exists because every proof node travels in a transaction as a 32-byte account key, and transaction space is limited. Solana's networking stack uses an MTU size of 1280 bytes which, after accounting for headers, leaves 1232 bytes for a legacy or V0 transaction. That leaves room for about 17 proof nodes next to the other accounts of a Bubblegum instruction, so a tree deeper than 17 cannot be reliably modified with a legacy or V0 transaction unless part of its proof is stored on-chain.

To circumvent these proof size restrictions, spl-account-compression provides the ability to cache the upper most nodes of the Merkle tree. This is called the **Canopy**, and is stored at the end of the [concurrent Merkle tree](/smart-contracts/bubblegum-v2/concurrent-merkle-trees) account.

By caching the upper *n* levels of a depth *d* tree, proofs can be truncated to the first *d - n* nodes. This helps reduce the size of account compression transactions, and makes it possible to modify trees up to depth 30, which can store more than 1 billion cNFTs, with legacy and V0 transactions.

To initialize a canopy on a Merkle tree account, you must initialize the account with additional bytes. The number of additional bytes needed is (2*ⁿ*⁺¹ - 2) * 32, where *n* is the number of levels of the Merkle tree you want the canopy to cache.

The canopy will be updated everytime the concurrent merkle tree is modified.  No additional work is needed.  Note however that you cannot change the canopy size after the tree is created.

## Canopy Depth Requirements by Transaction Version

A canopy is optional for every supported Bubblegum tree depth, but the number of proof nodes left outside the canopy decides which transaction versions can modify the tree. [V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1) raise the transaction size limit from 1,232 to 4,096 bytes, which is enough to carry the full 30-node proof of the deepest supported tree.

When a tree is created, Bubblegum checks that `maxDepth - canopyDepth` is 30 or less. Because the deepest supported tree has a max depth of 30, every canopy depth — including 0 — passes this check. Earlier versions of the program limited `maxDepth - canopyDepth` to 17, which forced every tree deeper than 17 to include a canopy and rejected smaller canopies with the `InvalidCanopySize` error.

| Proof nodes per transaction (`maxDepth - canopyDepth`) | Proof bytes | Legacy and V0 transactions (1,232 bytes) | V1 transactions (4,096 bytes) |
| ------------------------------------------------------ | ----------- | ---------------------------------------- | ----------------------------- |
| 0 to 17                                                | 0 to 544    | Fits                                     | Fits                          |
| 18 to 30                                               | 576 to 960  | Does not reliably fit                    | Fits                          |

{% callout type="warning" title="Treat trees that need more than 17 proof nodes as V1-only" %}
Treat a tree where `maxDepth - canopyDepth` is greater than 17 as V1-only. Its proofs do not reliably fit in legacy or V0 transactions, so wallets, marketplaces, and tools that only sign those versions can fail to transfer, delegate, burn, or update its cNFTs, and a canopy cannot be added later. Use a canopy depth of at least `maxDepth - 17` when the cNFTs must work across the whole Solana ecosystem.
{% /callout %}

### Sending a Bubblegum Instruction as a V1 Transaction

Calling `useV1()` on the transaction builder sends a Bubblegum instruction as a V1 transaction. This requires Umi 1.6.0 or later and a signer or wallet that supports transaction version `1`.

```ts {% title="transfer-with-v1-transaction.ts" %}
import { getAssetWithProof, transferV2 } from '@metaplex-foundation/mpl-bubblegum'

const assetWithProof = await getAssetWithProof(umi, assetId, {
  truncateCanopy: true,
})

await transferV2(umi, {
  ...assetWithProof,
  authority: leafOwnerA,
  newLeafOwner: leafOwnerB.publicKey,
  // If the cNFT is part of a collection, pass the core collection.
  //coreCollection: coreCollection.publicKey,
})
  .useV1()
  .sendAndConfirm(umi)
```

{% callout type="note" %}
[Address Lookup Tables](/dev-tools/umi/toolbox/address-lookup-table) are not a general replacement for a canopy. A V0 transaction can load proof nodes from a lookup table, but the nodes on a leaf's proof path change as the tree is modified, and each new node must be added to the table in an earlier transaction. V1 transactions do not support Address Lookup Tables.
{% /callout %}

## Composability vs. Cost Savings

Canopy depth trades tree rent against the transaction space left for other instructions. The table below was generated with help from [compressed.app](https://compressed.app/), and shows how the total cost of minting 1,000,000 cNFTs can vary widely depending on canopy size.

### Cost for 1,000,000 cNFTs with various Canopy depth
*A Merkle tree of depth 20 can store 1,048,576 cNFTs.*
| Canopy Depth     | Proof Bytes   | Storage Cost | Mint cost (3 mint/tx w/ LUT) | Total cost |
| ---------------- | ------------- | ------------ | -----------------------------| ---------- |
| 0                | 640           | 0.3091       | 1.6667                       | 1.9758     |
| 14               | 192           | 7.6067       | 1.6667                       | 9.2734     |
| 17               | 96            | 58.6933      | 1.6667                       | 60.36      |

The reason to have a canopy depth of zero is to have the cheapest mint possible.  However, this requires sending lots of proof data with instructions such as `transfer`, `delegate`, and `burn`.  In the zero-depth canopy case, the 640 bytes of proof data take up more than half of a legacy or V0 transaction and exceed the 17 nodes (544 bytes) that reliably fit, so these instructions should be sent as V1 transactions. In a V1 transaction the same proof uses under 16% of the 4,096-byte limit, which leaves room to compose Bubblegum instructions with other program instructions.

Ultimately, the decision for canopy size must consider the tradeoff between cost and composability.  This assessment should take into account factors such as the intended use of the cNFTs, the development platform's compatibility, wallet support for V1 transactions, and the ownership structure of the tree.

### Tree Cost Without a Canopy for Deep Trees

Removing the canopy saves the most rent on the deepest trees, because the canopy that legacy and V0 transactions require grows with tree depth. The table compares the tree cost in SOL with no canopy against the smallest canopy that keeps proofs at 17 nodes.

| Tree Depth | Concurrency Buffer | Smallest canopy for legacy and V0 | Tree cost at that canopy | Tree cost with no canopy (V1 transactions) |
| ---------- | ------------------ | --------------------------------- | ------------------------ | ---------------------------------- |
| 20         | 1024               | 3                                 | 4.8557                   | 4.8526                             |
| 24         | 2048               | 7                                 | 11.5809                  | 11.5244                            |
| 26         | 2048               | 9                                 | 12.6647                  | 12.4371                            |
| 30         | 2048               | 13                                | 17.9111                  | 14.2625                            |
| 30         | 512                | 13                                | 7.2205                   | 3.5719                             |

A canopy of depth 9 or less adds under 0.25 SOL of rent, so dropping the canopy only makes a material difference at depth 30. Use the [tree cost calculator](/smart-contracts/bubblegum-v2/create-trees#creating-a-bubblegum-tree) to price other configurations.

## Notes

- A canopy depth of 0 is the cheapest option but uses the most transaction space for proofs, limiting composability.
- The canopy is automatically updated whenever the tree is modified — no additional work is required.
- You cannot change the canopy size after tree creation. Plan your canopy depth based on expected transaction composition needs.
- No supported tree depth requires a canopy. Bubblegum's canopy size check only fails when `maxDepth - canopyDepth` is greater than 30.
- A tree where `maxDepth - canopyDepth` is greater than 17 should use V1 transactions, because its proofs do not reliably fit in the 1232 bytes of a legacy or V0 transaction.
- V1 transactions are opt-in in Umi 1.6.0 and later, and not every wallet signs them. See [Migrating from V0 to V1 Transactions](/dev-tools/umi/guides/migrate-to-transaction-v1).
- The canopy depth requirements on this page apply to both Bubblegum V1 and Bubblegum V2 trees.

## FAQ

### Is a canopy required for a Bubblegum tree?

No. Bubblegum accepts a canopy depth of 0 at every supported tree depth, up to depth 30. Trees that leave more than 17 proof nodes outside the canopy should be modified with V1 transactions.

### Which canopy depth keeps cNFTs compatible with wallets that do not support V1 transactions?

Choose a canopy depth of at least `maxDepth - 17`. That keeps every proof at 17 nodes or fewer, which fits in legacy and V0 transactions. The [recommended tree settings](/smart-contracts/bubblegum-v2/create-trees#creating-a-bubblegum-tree) all meet this rule.

### How much does removing the canopy save on a depth-30 tree?

A depth-30 tree with a 512 buffer costs about 3.57 SOL with no canopy, compared with about 7.22 SOL at canopy depth 13 and about 61.96 SOL at canopy depth 17.

### Can Address Lookup Tables replace a canopy?

Not reliably. A V0 transaction can load proof nodes from an Address Lookup Table, but proof nodes change as the tree is modified, and each new node must be added to the table in an earlier transaction. V1 transactions do not support Address Lookup Tables.

## Glossary

| Term | Definition |
|------|------------|
| **Canopy** | Cached upper nodes of the merkle tree stored on-chain to reduce proof sizes in transactions |
| **Canopy Depth** | The number of upper tree levels cached in the canopy |
| **Proof Bytes** | The number of bytes consumed by merkle proofs in a transaction (32 bytes per proof node) |
| **Composability** | The ability to include other program instructions alongside Bubblegum operations in a single transaction |
| **MTU** | Maximum Transmission Unit — Solana uses 1280 bytes, leaving 1232 bytes for a legacy or V0 transaction |
| **V1 Transaction** | The Solana transaction format with a 4,096-byte size limit and no Address Lookup Tables, which fits a full 30-node proof |
