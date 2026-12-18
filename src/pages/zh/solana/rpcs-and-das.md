---
title: RPC、DAS 和 RPC 提供商
metaTitle: Solana 上的 RPC、DAS 和 RPC 提供商 | 指南
description: 了解 Solana 区块链上的 RPC、Metaplex DAS 如何帮助存储和读取数据，并为您的项目找到合适的 RPC 提供商。
# remember to update dates also in /components/products/guides/index.js
created: '06-16-2024'
updated: '12-10-2026'
keywords:
  - Solana RPC
  - DAS
  - Digital Asset Standard
  - Metaplex DAS
  - RPC endpoints
  - digital asset indexing
  - RPC providers
about:
  - Remote Procedure Calls
  - Metaplex DAS
  - digital asset indexing
  - Solana infrastructure
  - RPC providers
proficiencyLevel: Beginner
programmingLanguage:
  - JavaScript
faqs:
  - q: Solana 上的 RPC 是什么？
    a: RPC（远程过程调用）是充当应用程序与 Solana 区块链之间桥梁的服务器，负责处理提交交易、获取数据和监控网络状态等请求。
  - q: 什么是 Metaplex DAS？
    a: Metaplex DAS（Digital Asset Standard，数字资产标准）是一种协议，它将数字资产索引到经过优化的数据库中以加快数据获取，从而统一 Solana 上 NFT 和代币的读取层。
  - q: 哪些 Metaplex 程序由 DAS 索引？
    a: Core、Token Metadata 和 Bubblegum 目前都由 DAS 索引，可快速访问这些标准的数字资产数据。
  - q: RPC 和 DAS 如何协同工作？
    a: RPC 提供对链上数据的直接访问，而 DAS 为数字资产提供经过优化的索引层。开发者使用 RPC 获取一般区块链数据，使用 DAS 高效查询数字资产。
---

了解 Solana 上的 RPC、Metaplex DAS 如何统一数字资产的读取方式，并为您的项目找到合适的 RPC 提供商。 {% .lead %}

## RPC 在 Solana 区块链中的作用 {% #roles-of-an-rpc-on-the-solana-blockchain %}

远程过程调用（RPC）是 Solana 区块链基础设施的关键组成部分。它们充当用户（或应用程序）与区块链之间的桥梁，支持交互和数据获取。

Solana 使用独立节点在其各个集群（Devnet、Testnet、Mainnet Beta）中确认程序和输出。并非所有节点都能对区块投票，不能投票的节点主要用于响应请求。这些节点就是 RPC 节点，用于将交易发送到区块链。

Solana 维护三个公共 API 节点（每个集群一个）。例如，Devnet 端点为：

```
https://api.devnet.solana.com
```

这些公共端点有速率限制。在 Mainnet Beta 上，许多开发者会使用私有 RPC 提供商以获得更高的速率限制。

#### RPC 的主要作用 {% #key-roles-of-an-rpc %}

1. **促进网络通信**：
RPC 服务器处理来自客户端（用户或应用程序）的请求，并与区块链交互以完成这些请求。它们为外部实体提供了一种无需运行完整节点即可与区块链通信的标准化方式。

2. **提交交易**：
RPC 使客户端能够向 Solana 区块链提交交易。当用户执行转移代币或调用智能合约等操作时，交易会被发送到 RPC 服务器，再由 RPC 服务器广播到网络。

3. **获取区块链数据**：
RPC 服务器允许客户端从区块链查询各类数据，包括：
- **账户信息**：特定账户的余额、代币持有情况及其他元数据。
- **交易历史**：与某个账户或交易签名相关的历史交易。
- **区块信息**：区块高度、区块哈希以及区块中包含的交易。
- **程序日志**：已执行程序（智能合约）的日志和输出。

4. **监控网络状态**：
RPC 提供用于检查网络状态的端点，例如节点健康状况、网络延迟和同步状态。

5. **支持开发和调试**：
开发者可以通过 RPC 端点模拟交易、获取程序账户，并获取用于调试的详细日志。

### 常用 RPC 方法 {% #common-rpc-methods %}

| 方法 | 描述 |
|--------|-------------|
| `getBalance` | 获取指定账户的余额 |
| `sendTransaction` | 向网络提交交易 |
| `getTransaction` | 通过签名获取交易详情 |
| `getBlock` | 通过 slot 编号获取区块信息 |
| `simulateTransaction` | 模拟交易而不实际执行 |

### 使用示例 {% #example-usage %}

```bash
# Get the balance of an account
curl https://api.mainnet-beta.solana.com -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getBalance","params":["7C4jsPZpht42Tw6MjXWF56Q5RQUocjBBmciEjDa8HRtp"]}'

# Simulate a transaction
curl https://api.mainnet-beta.solana.com -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"simulateTransaction","params":["<base64-encoded-tx>"]}'
```

---

## Metaplex DAS

Metaplex DAS（Digital Asset Standard，数字资产标准）是一种旨在统一 Solana 上 NFT 和代币读取层的协议。它让开发者在获取不同标准和布局的数字资产时可以使用一致的接口。

### 数字资产索引 {% #indexing-digital-assets %}

DAS 对所有数字资产（NFT 和代币）进行索引，信息存储在经过优化的数据库中，而不是直接从区块链获取，因此数据读取速度要快得多。

### DAS 数据同步 {% #syncing %}

DAS 通过监听发送到区块链的生命周期指令（创建、更新、销毁和转移）进行同步，确保索引数据始终保持最新。

目前 **Core**、**Token Metadata** 和 **Bubblegum** 都由 DAS 索引。

### DAS 与 RPC {% #das-and-rpcs %}

RPC 和 DAS 相辅相成。标准 RPC 提供对链上数据的直接访问，而 DAS 提供专为数字资产优化的索引层。对开发者而言，与压缩 NFT（cNFT）交互需要使用 DAS API，它也能让处理 Token Metadata 资产更简单、更快速。为了获得最佳用户体验，我们强烈建议使用支持 DAS 的 RPC 节点。

了解更多：

- [Metaplex DAS API](/zh/dev-tools/das-api)
- [Metaplex DAS API GitHub](https://github.com/metaplex-foundation/digital-asset-standard-api)
- [Metaplex Digital Asset RPC Infrastructure GitHub](https://github.com/metaplex-foundation/digital-asset-rpc-infrastructure)

---

## 归档节点与非归档节点 {% #archive-and-non-archive-nodes %}

**归档节点**存储所有历史区块的完整记录。这使您可以查看地址的余额历史并检查任意历史状态。由于系统要求较高，能够访问私有归档节点会非常有帮助。

**非归档节点**（普通节点）仅保留最近约 100 个区块。即使是非归档节点，管理起来也可能需要大量资源，因此许多开发者选择私有 RPC 提供商，尤其是在涉及真实 SOL 且速率限制更严格的 Mainnet Beta 上。

---

## RPC 提供商 {% #rpc-providers %}

{% callout type="note" %}
以下列表按字母顺序排列。请选择最适合您项目需求的提供商。如果我们遗漏了某个提供商，请在 [Discord](https://discord.gg/metaplex) 上告诉我们。
{% /callout %}

### 支持 DAS 的 RPC {% #rpcs-with-das-support %}

- [Extrnode](https://docs.extrnode.com/das_api/)
- [Helius](https://docs.helius.xyz/compression-and-das-api/digital-asset-standard-das-api)
- [Hello Moon](https://docs.hellomoon.io/reference/rpc-endpoint-for-digital-asset-standard)
- [OrbitFlare](https://orbitflare.com/products/das-api)
- [QuickNode](https://quicknode.com/)
- [Shyft](https://docs.shyft.to/solana-rpcs-das-api/compression-das-api)
- [Triton](https://docs.triton.one/rpc-pool/metaplex-digital-assets-api)

### 不支持 DAS 的 RPC {% #rpcs-without-das-support %}

- [Alchemy](https://alchemy.com/?a=metaplex)
- [Ankr](https://www.ankr.com/protocol/public/solana/)
- [Blockdaemon](https://blockdaemon.com/marketplace/solana/)
- [Chainstack](https://chainstack.com/build-better-with-solana/)
- [Digital Energy](https://digital-energy.io)
- [Figment](https://figment.io/)
- [GetBlock](https://getblock.io/)
- [NOWNodes](https://nownodes.io/)
- [Supanode](https://supanode.xyz/services/solana)
- [Syndica](https://syndica.io/)

### Self-Hosted RPC Proxies

- [eRPC](https://github.com/erpc/erpc) - open-source proxy that retries and fails over across several of the providers above
