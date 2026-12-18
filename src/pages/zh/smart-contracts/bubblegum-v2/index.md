---
title: 概述
metaTitle: 概述 - Bubblegum V2
description: 提供Bubblegum V2和压缩NFT的高级概述。
created: '01-15-2025'
updated: '06-19-2026'
keywords:
  - compressed NFT
  - cNFT
  - Bubblegum
  - merkle tree
  - Solana NFT
  - NFT compression
  - MPL-Bubblegum
  - scalable NFTs
  - on-chain NFT
  - Bubblegum V2
about:
  - Compressed NFTs
  - Solana blockchain
  - NFT standards
proficiencyLevel: Beginner
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: 什么是Bubblegum V2？
    a: Bubblegum V2是Metaplex在Solana上创建和管理压缩NFT（cNFT）的程序。它使用默克尔树以传统NFT成本的一小部分存储NFT数据。
  - q: 铸造压缩NFT需要多少费用？
    a: 费用取决于树的大小。容纳100万个cNFT的树租金约为8.5 SOL，使每个cNFT的成本约为0.00001 SOL，比标准NFT便宜数个数量级。
  - q: Bubblegum V1和V2有什么区别？
    a: Bubblegum V2增加了冻结/解冻功能、灵魂绑定NFT、MPL-Core集合集成、版税强制执行、永久委托人以及新的LeafSchemaV2。
  - q: 使用压缩NFT需要特殊的RPC吗？
    a: 是的。压缩NFT需要支持Metaplex DAS API的RPC提供商来索引和获取cNFT数据。请查看RPC提供商页面了解兼容提供商。
  - q: 压缩NFT可以用于集合吗？
    a: 可以。Bubblegum V2使用MPL-Core集合来分组cNFT，启用集合级别的功能，如版税强制执行和冻结委托人。
  - q: 在cNFT环境中默克尔树是什么？
    a: 默克尔树是一种链上数据结构，将cNFT数据的哈希存储为叶子。它允许在不将完整NFT数据存储在链上的情况下对NFT所有权和数据进行加密验证。
---

## Summary

**Bubblegum V2** (MPL-Bubblegum) is the Metaplex program for creating and managing compressed NFTs on Solana. It stores NFT data as hashed leaves in on-chain merkle trees, reducing minting costs by orders of magnitude compared to traditional NFTs.

- Mint millions of cNFTs for a fraction of the cost of standard Solana NFTs (~0.00001 SOL per cNFT in large trees)
- New in V2: freeze/thaw, soulbound NFTs, MPL-Core collections, royalty enforcement, permanent delegates
- Requires an RPC provider supporting the Metaplex DAS API for indexing and fetching cNFT data
- Uses LeafSchemaV2 with V2 Merkle Trees — not backward-compatible with V1 trees

Bubblegum V2是Metaplex协议程序的最新迭代，用于在Solana上创建和交互压缩NFT（cNFT）。专为大规模操作而构建，Bubblegum V2保留了原始Bubblegum的所有优势，同时引入了强大的新功能。压缩NFT通过重新思考链上数据存储方式，使NFT的创建可以扩展到新的数量级。{% .lead %}

{% callout %}
请注意，某些Bubblegum V2指令将需要协议费用。请查看[协议费用](/zh/protocol-fees)页面以获取最新信息。
{% /callout %}

{% quick-links %}

{% quick-link title="快速开始" icon="InboxArrowDown" href="/zh/smart-contracts/bubblegum-v2/sdk" description="找到您选择的语言或库，开始使用压缩NFT。" /%}

{% quick-link title="API参考" icon="CodeBracketSquare" href="https://mpl-bubblegum.typedoc.metaplex.com/" target="_blank" description="寻找特定内容？查看我们的API参考并找到您的答案。" /%}

{% /quick-links %}

## 生态系统兼容性

{% callout type="warning" title="正在推广中" %}
Bubblegum V2 是一个新标准，生态系统的采用仍在进行中。支持 Bubblegum V1 cNFT 的钱包和市场可能尚未完全支持 V2。在推出依赖钱包展示或市场交易的用户功能之前，请验证与目标平台的兼容性。

如果您现在需要广泛的钱包和市场支持，请考虑改用 [MPL-Core](/zh/smart-contracts/core) — Core 资产在整个 Solana 生态系统中得到广泛支持。
{% /callout %}

| 平台 | 类型 | 读取 / 展示 | 转账 / 交易 |
|------|------|------------|------------|
| Solflare | 钱包 | ✅ 支持 | ❌ 暂不支持 |
| Phantom | 钱包 | ✅ 支持 | ❌ 暂不支持 |
| Backpack | 钱包 | ✅ 支持 | ❌ 暂不支持 |
| Magic Eden | 市场 | ❌ 暂不支持 | ❌ 暂不支持 |
| Tensor | 市场 | ❌ 暂不支持 | ❌ 暂不支持 |

## Bubblegum V2的新功能

Bubblegum V2在原始Bubblegum程序的基础上构建，同时引入了几个强大的新功能：

- **冻结和解冻功能**：提供两种类型的冻结/解冻：1）cNFT所有者可以将冻结权限委托给叶子委托人，用于资产级别的控制，为各种用例提供灵活性，如在特定事件期间阻止转账或实现锁定机制。2）如果在集合创建时启用了`PermanentFreezeDelegate`插件，项目创建者可以通过永久冻结委托人对cNFT进行集合级别的冻结和解冻控制
- **MPL-Core集合集成**：Bubblegum V2 NFT现在可以添加到MPL-Core集合，而不仅限于代币元数据集合，允许更大的灵活性和与更广泛的Metaplex生态系统的集成。
- **版税强制执行**：由于Bubblegum V2使用[MPL-Core](/zh/smart-contracts/core)集合，可以使用`ProgramDenyList`等方式对cNFT强制执行版税。
- **继承版税**：铸造到 MPL-Core 集合的 cNFT 可以在叶子上存储哨兵 seller fee basis points 值（`65535`），并继承集合的 Royalties 插件配置，而无需在每次铸造时复制 basis points。
- **灵魂绑定NFT**：cNFT现在可以设为灵魂绑定（不可转让），将其永久绑定到所有者的钱包。这非常适合凭证、出席证明、身份验证等。它需要在创建集合时启用`PermanentFreezeDelegate`插件。
- **允许永久转账**：如果在集合上启用了`PermanentTransferDelegate`插件，永久转账委托人现在可以在没有叶子所有者交互的情况下将cNFT转移给新所有者。
- **授权销毁**：如果集合启用了`PermanentBurnDelegate`插件，委托人可以在没有叶子所有者签名的情况下销毁NFT。
- **属性**：可以使用MPL-Core的`attributes`插件在集合级别添加属性数据。

为了使上述功能正常工作，Bubblegum V2引入了新的叶子模式（`LeafSchemaV2`）。要了解更多关于Bubblegum V2中使用的叶子，请查看以下部分。

## LeafSchemaV2

Bubblegum V2引入了新的叶子模式（LeafSchemaV2），它支持额外的功能同时保持向后兼容。这个新模式允许：

- 与MPL-Core集合集成，而不是传统的代币元数据
- 支持冻结/解冻功能
- 启用灵魂绑定功能
项目可以根据需求选择使用旧版Bubblegum的原始叶子Schema或使用Bubblegum V2的新v2模式。

要使用新的`LeafSchemaV2`，必须使用需要通过[`createTreeV2`指令](/zh/smart-contracts/bubblegum-v2/create-trees)创建的V2默克尔树。V1默克尔树不支持新的叶子模式，V2默克尔树与V1叶子不兼容。

## 默克尔树、叶子和证明

压缩NFT仅存在于**默克尔树**的上下文中。我们在[专门的高级指南](/zh/smart-contracts/bubblegum-v2/concurrent-merkle-trees)中解释了什么是默克尔树，但就本概述而言，您可以将默克尔树视为我们称为**叶子**的哈希集合。每个叶子是通过[哈希压缩NFT的数据](/zh/smart-contracts/bubblegum-v2/hashed-nft-data)获得的。

对于默克尔树中的每个叶子，可以提供一个哈希列表——称为**证明**——使任何人都能验证给定的叶子是该树的一部分。每当压缩NFT被更新或转移时，其关联的叶子将改变，其证明也会改变。

{% diagram %}

{% node #root label="根节点" theme="slate" /%}
{% node #root-hash label="哈希" parent="root" x="56" y="40" theme="transparent" /%}
{% node #node-1 label="节点 1" parent="root" y="100" x="-200" theme="blue" /%}
{% node #node-1-hash label="哈希" parent="node-1" x="42" y="40" theme="transparent" /%}
{% node #node-2 label="节点 2" parent="root" y="100" x="200" theme="mint" /%}

{% node #node-3 label="节点 3" parent="node-1" y="100" x="-100" theme="mint" /%}
{% node #node-4 label="节点 4" parent="node-1" y="100" x="100" theme="blue" /%}
{% node #node-4-hash label="哈希" parent="node-4" x="42" y="40" theme="transparent" /%}
{% node #node-5 label="节点 5" parent="node-2" y="100" x="-100" /%}
{% node #node-6 label="节点 6" parent="node-2" y="100" x="100" /%}

{% node #leaf-1 label="叶子 1" parent="node-3" y="100" x="-45" /%}
{% node #leaf-2 label="叶子 2" parent="node-3" y="100" x="55" /%}
{% node #leaf-3 label="叶子 3" parent="node-4" y="100" x="-45" theme="blue" /%}
{% node #leaf-4 label="叶子 4" parent="node-4" y="100" x="55" theme="mint" /%}
{% node #leaf-5 label="叶子 5" parent="node-5" y="100" x="-45" /%}
{% node #leaf-6 label="叶子 6" parent="node-5" y="100" x="55" /%}
{% node #leaf-7 label="叶子 7" parent="node-6" y="100" x="-45" /%}
{% node #leaf-8 label="叶子 8" parent="node-6" y="100" x="55" /%}
{% node #nft label="NFT数据" parent="leaf-3" y="100" x="-12" theme="blue" /%}

{% node #proof-1 label="叶子 4" parent="nft" x="200" theme="mint" /%}
{% node #proof-2 label="节点 3" parent="proof-1" x="90" theme="mint" /%}
{% node #proof-3 label="节点 2" parent="proof-2" x="97" theme="mint" /%}
{% node #proof-legend label="证明" parent="proof-1" x="-6" y="-20" theme="transparent" /%}

{% edge from="node-1" to="root" fromPosition="top" toPosition="bottom" theme="blue" animated=true /%}
{% edge from="node-2" to="root" fromPosition="top" toPosition="bottom" theme="mint" animated=true /%}

{% edge from="node-3" to="node-1" fromPosition="top" toPosition="bottom" theme="mint" animated=true /%}
{% edge from="node-4" to="node-1" fromPosition="top" toPosition="bottom" theme="blue" animated=true /%}
{% edge from="node-6" to="node-2" fromPosition="top" toPosition="bottom" /%}
{% edge from="node-5" to="node-2" fromPosition="top" toPosition="bottom" /%}

{% edge from="leaf-1" to="node-3" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-2" to="node-3" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-4" to="node-4" fromPosition="top" toPosition="bottom" theme="mint" animated=true /%}
{% edge from="leaf-3" to="node-4" fromPosition="top" toPosition="bottom" theme="blue" animated=true /%}
{% edge from="leaf-5" to="node-5" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-6" to="node-5" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-7" to="node-6" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-8" to="node-6" fromPosition="top" toPosition="bottom" /%}
{% edge from="nft" to="leaf-3" fromPosition="top" toPosition="bottom" theme="blue" animated=true label="哈希" /%}

{% /diagram %}

因此，默克尔树充当链上结构，允许任何人验证给定的压缩NFT是否存在。它们在不存储任何NFT数据的情况下完成这一点，这使它们具有极高的可扩展性。

这带来了一个重要的问题：NFT数据存储在哪里？

## Metaplex DAS API

当我们铸造新的压缩NFT时，其数据被哈希并作为新叶子添加到默克尔树中。但还有更多。此外，整个NFT数据存储在创建压缩NFT的交易中。类似地，当压缩NFT被更新时，其更新的数据再次作为更改日志保存在交易中。因此，虽然没有任何账户跟踪该数据，但可以查看分类账中的所有先前交易并找到该信息。

{% diagram %}

{% node #tx-1 label="交易 1" /%}
{% node #tx-2 label="交易 2" parent="tx-1" y="50" /%}
{% node #tx-3 label="交易 3" parent="tx-2" y="50" /%}
{% node #tx-4 label="交易 4" parent="tx-3" y="50" /%}
{% node #tx-5 label="交易 5" parent="tx-4" y="50" /%}
{% node #tx-rest label="..." parent="tx-5" y="50" /%}

{% node #nft-1 label="初始NFT数据" parent="tx-2" x="300" theme="blue" /%}
{% node #nft-2 label="NFT数据更改日志" parent="tx-3" x="300" theme="blue" /%}
{% node #nft-3 label="NFT数据更改日志" parent="tx-5" x="300" theme="blue" /%}

{% edge from="nft-1" to="tx-2" label="存储于" /%}
{% edge from="nft-2" to="tx-3" label="存储于" /%}
{% edge from="nft-3" to="tx-5" label="存储于" /%}

{% /diagram %}

每次仅为获取一个NFT的数据就要爬取数百万个交易，这显然不是最佳用户体验。因此，压缩NFT依赖某些RPC实时索引该信息，以将此抽象化，不让最终用户感知。我们将这个能够获取压缩NFT的RPC API称为**Metaplex DAS API**。

请注意，并非所有RPC都支持DAS API。因此，在应用程序中使用压缩NFT时，您可能对["Metaplex DAS API RPC"](/zh/solana/rpcs-and-das)页面感兴趣，以选择适当的RPC。

我们在高级["存储和索引NFT数据"](/zh/smart-contracts/bubblegum-v2/stored-nft-data)指南中更详细地讨论了这一点。

## 功能

尽管NFT数据不存储在账户中，但仍然可以对压缩NFT执行各种操作。这是通过请求当前NFT数据并确保其哈希叶子在默克尔树上有效来实现的。因此，可以对压缩NFT执行以下操作：

- [铸造cNFT](/zh/smart-contracts/bubblegum-v2/mint-cnfts)，带或不带关联集合。
- [转移cNFT](/zh/smart-contracts/bubblegum-v2/transfer-cnfts)。
- [更新cNFT的数据或集合](/zh/smart-contracts/bubblegum-v2/update-cnfts)。
- [销毁cNFT](/zh/smart-contracts/bubblegum-v2/burn-cnfts)。
- [委托cNFT](/zh/smart-contracts/bubblegum-v2/delegate-cnfts)。
- [验证和取消验证cNFT集合](/zh/smart-contracts/bubblegum-v2/collections)。
- [验证和取消验证cNFT的创作者](/zh/smart-contracts/bubblegum-v2/verify-creators)。
- [冻结和解冻cNFT](/zh/smart-contracts/bubblegum-v2/freeze-cnfts)。
- [使cNFT成为灵魂绑定](/zh/smart-contracts/bubblegum-v2/freeze-cnfts#使cnft成为灵魂绑定)。

## 下一步

现在我们从高层次了解了压缩NFT的工作原理以及Bubblegum V2的新功能，我们建议查看我们的[快速开始](/zh/smart-contracts/bubblegum-v2/sdk)页面，其中列举了可用于与压缩NFT交互的各种语言/框架。之后，可以使用各种[功能页面](/zh/smart-contracts/bubblegum-v2/create-trees)了解更多关于可在cNFT上执行的特定操作。最后，还提供[高级指南](/zh/smart-contracts/bubblegum-v2/concurrent-merkle-trees)以加深您对cNFT和默克尔树的了解。

## FAQ

### 什么是Bubblegum V2？

Bubblegum V2是Metaplex在Solana上创建和管理压缩NFT（cNFT）的程序。它使用默克尔树以传统NFT成本的一小部分存储NFT数据。

### 铸造压缩NFT需要多少费用？

费用取决于树的大小。容纳100万个cNFT的树租金约为8.5 SOL，使每个cNFT的成本约为0.00001 SOL，比标准NFT便宜数个数量级。

### Bubblegum V1和V2有什么区别？

Bubblegum V2增加了冻结/解冻功能、灵魂绑定NFT、MPL-Core集合集成、版税强制执行、永久委托人以及新的LeafSchemaV2。

### 使用压缩NFT需要特殊的RPC吗？

是的。压缩NFT需要支持Metaplex DAS API的RPC提供商来索引和获取cNFT数据。请查看RPC提供商页面了解兼容提供商。

### 压缩NFT可以用于集合吗？

可以。Bubblegum V2使用MPL-Core集合来分组cNFT，启用集合级别的功能，如版税强制执行和冻结委托人。

### 在cNFT环境中默克尔树是什么？

默克尔树是一种链上数据结构，将cNFT数据的哈希存储为叶子。它允许在不将完整NFT数据存储在链上的情况下对NFT所有权和数据进行加密验证。

## Glossary

| Term | Definition |
|------|------------|
| **cNFT** | Compressed NFT — an NFT stored as a hashed leaf in a merkle tree rather than in a dedicated on-chain account |
| **Merkle Tree** | A binary tree data structure where each leaf is a hash of data and each parent node is a hash of its children, enabling efficient cryptographic verification |
| **Leaf** | A leaf node in the merkle tree representing one compressed NFT's hashed data (LeafSchemaV2) |
| **Proof** | A list of sibling hashes along the path from a leaf to the root, used to verify a cNFT exists in the tree |
| **Canopy** | Cached upper nodes of the merkle tree stored on-chain to reduce proof sizes in transactions |
| **DAS API** | Digital Asset Standard API — an RPC extension for indexing and fetching compressed NFT data from transaction history |
| **LeafSchemaV2** | The V2 data structure containing id, owner, delegate, nonce, data hash, creator hash, collection hash, asset data hash, and flags |
| **TreeConfig** | A PDA account derived from the merkle tree address that stores Bubblegum-specific configuration (creator, delegate, capacity, version) |
| **Bubblegum Tree** | The combination of a Merkle Tree account and its associated TreeConfigV2 PDA account |
| **Soulbound** | A non-transferable cNFT permanently bound to its owner's wallet, created via the permanent freeze delegate |
