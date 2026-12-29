---
title: 认领创作者奖励
metaTitle: Metaplex API - 认领创作者奖励 | REST API | Metaplex
description: 通过单次 API 调用，跨钱包的所有 Genesis 联合曲线和 Raydium bucket，或通过 genesisAccount 从单个发行，认领累积的创作者奖励。返回准备好签名的 Solana 交易。
method: POST
created: '04-23-2026'
updated: '12-29-2026'
keywords:
  - Genesis API
  - claim creator rewards
  - creator fees
  - claimCreatorRewards
  - v1/creator-rewards/claim
  - payer
  - genesisAccount
about:
  - API endpoint
  - Creator rewards
  - Bonding curve fees
  - Raydium CPMM fees
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
  - Bash
---

通过单次调用，跨钱包有资格获得的每个 Genesis 联合曲线和 Raydium CPMM bucket 认领累积的创作者奖励；当请求指定其 `genesisAccount` 时，则从单个发行认领。该端点返回钱包（或指定的 `payer`）必须签名并提交的 base64 编码 Solana 交易列表。{% .lead %}

{% callout type="note" title="可用 SDK 包装器" %}
大多数集成方应使用 Genesis JavaScript SDK 中的 [`claimCreatorRewards`](/zh/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) — 它处理交易反序列化、错误解析，并直接接入 [Umi 身份](/zh/dev-tools/umi/getting-started#连接钱包)进行签名。仅在无法依赖 SDK，或要[从单个发行认领](#claim-creator-rewards-from-one-launch)（SDK 目前还做不到）时才直接调用此端点。
{% /callout %}

## Summary

`POST /v1/creator-rewards/claim` 通过一次调用返回认领钱包在所有联合曲线和 Raydium CPMM bucket 上（或在请求设置 `genesisAccount` 时，仅在单个发行的 bucket 上）累积的创作者奖励所需的 Solana 交易。

- **聚合** — 一次请求即可跨所有符合条件的 bucket 认领，或通过 `genesisAccount` 仅认领单个发行的 bucket；认领会被打包进尽可能少的交易
- **签名** — 响应是钱包（或可选的 `payer`）必须签名并提交的 base64 编码的 Solana 交易
- **错误** — 当没有累积时返回 HTTP `400` `"No rewards available to claim"`；调用方必须基于错误分支，而不是空数组
- **SDK 包装器** — [`claimCreatorRewards`](/zh/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) 处理反序列化、类型化错误和 Umi 签名

## 端点

```
POST /v1/creator-rewards/claim
```

| 环境 | 基础 URL |
|-------------|----------|
| Devnet & Mainnet | `https://api.metaplex.com` |

## 请求体

| 字段 | 类型 | 必填 | 说明 |
|-------|------|----------|-------------|
| `wallet` | `string` | 是 | 要认领的创作者费钱包的 base58 编码公钥。这是在 bucket 上设置为 `creatorFeeWallet` 的钱包——若未配置覆盖，则为发行钱包。认领的款项支付给此钱包。省略 `payer` 时，此钱包也会签署交易，因此当 `wallet` 无法签名时（例如 agent 的钱包），请传入 `payer`。全零地址（`11111111111111111111111111111111`）会被拒绝。 |
| `genesisAccount` | `string` | 否 | 单个发行的 base58 编码 [Genesis 账户](/zh/smart-contracts/genesis)：来自 [`POST /launches/create`](/zh/api/create-launch) 的 `genesisAccount`，或来自 [`GET /launches`](/zh/api/list-launches) 的 `genesisAddress`。设置后，端点仅认领该发行的创作者费（其向 `wallet` 支付的联合曲线和 Raydium CPMM bucket）。省略则从所有向 `wallet` 支付的发行认领。请以 `genesisAccount` 发送该字段：包含 `genesisAddress` 的请求体会被拒绝。 |
| `network` | `string` | 否 | `'solana-mainnet'`（默认）或 `'solana-devnet'`。 |
| `payer` | `string` | 否 | 签署返回的交易并承担其费用和账户租金的 base58 编码公钥。省略时默认为 `wallet`。全零地址会被拒绝。 |
| `transactionVersion` | `number` | 否 | `0`（默认）构建版本 0 交易。`1` 构建 [Solana V1 交易](/zh/dev-tools/umi/guides/migrate-to-transaction-v1)，最多可容纳 4,096 字节，且不能使用地址查找表，因此请求返回的交易数量可能更少。Umi 1.6 及以上版本可以读取并签名 V1 交易，并需要 `@solana/web3.js` 1.99 及以上的 1.x 版本。这些 `@solana/web3.js` 版本单独使用时可以读取但无法签名，更早的版本无法读取。请求 V1 之前，请确认签名钱包支持 V1。适用于 `solana-mainnet` 和 `solana-devnet`。 |

### 何时设置 `payer`

当创作者费钱包不持有 SOL 时（例如 agent PDA 或冷钱包），将 `payer` 设置为不同的钱包。`payer` 必须签署返回的交易，因此通常是代表创作者提交认领的钱包。创作者费收件人仍会收到认领的 SOL — `payer` 仅承担费用和租金。

### 从单个发行认领创作者奖励 {% #claim-creator-rewards-from-one-launch %}

设置 `genesisAccount` 即可认领单个发行的创作者费，而不是所有向 `wallet` 支付的发行。此时端点仅为该发行中创作者费钱包为 `wallet` 的联合曲线和 Raydium CPMM bucket 构建认领。响应格式相同。

```bash
curl -X POST https://api.metaplex.com/v1/creator-rewards/claim \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "CREATOR_FEE_WALLET_ADDRESS_HERE",
    "genesisAccount": "GENESIS_ACCOUNT_ADDRESS_HERE",
    "network": "solana-mainnet"
  }'
```

{% callout type="note" title="通过 SDK 进行单个发行认领" %}
Genesis SDK 的 [`claimCreatorRewards`](/zh/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) 目前还不会发送 `genesisAccount`（`@metaplex-foundation/genesis` 0.44.0 发送 `wallet`、`network` 和 `payer`）。在其支持之前，如需从单个发行认领，请直接调用该端点。
{% /callout %}

## 请求示例

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi,curl,cli" defaultFramework="umi" /%}

## 成功响应

```json
{
  "data": {
    "transactions": ["<base64 transaction>", "<base64 transaction>"],
    "blockhash": {
      "blockhash": "ERKYmtrmNSKaw3VpnFYAfK3jvWGnd15Nf9kJxZqJ7JHx",
      "lastValidBlockHeight": 445407640
    }
  }
}
```

| 字段 | 类型 | 说明 |
|-------|------|-------------|
| `data.transactions` | `string[]` | base64 编码的 Solana 交易。每个都必须反序列化、由 payer（以及创作者费钱包，如果是单独的签名者）签名并提交。 |
| `data.blockhash.blockhash` | `string` | 构建交易时使用的最近区块哈希。请将其与 `confirmTransaction` 一起使用——不要用新获取的区块哈希替换它。 |
| `data.blockhash.lastValidBlockHeight` | `number` | 区块哈希过期后的槽高度。 |

{% callout type="note" %}
API 会把认领打包进尽可能少的交易，因此一次请求可能返回一个或多个交易；使用 `transactionVersion: 1` 时，每个交易可容纳更多认领。请按顺序提交；它们的顺序并不重要。
{% /callout %}

## 错误响应

错误采用下面的格式返回。预期的拒绝返回 `400`；其他任何错误返回 `500` 和 `Failed to claim creator rewards`，底层错误记录在服务器上，不会返回：

```json
{ "error": { "message": "No rewards available to claim" } }
```

### 已知错误消息

| 消息 | HTTP | 原因 |
|---------|------|-------|
| `No rewards available to claim` | `400` | 钱包在任何 bucket 上都没有累积且未认领的创作者奖励。使用 `genesisAccount` 时，只检查该发行的 bucket。这是代替空 `transactions` 数组返回的，因此调用方必须将其作为非异常结果处理。 |
| `✖ Invalid wallet address` | `400` | `wallet` 不是有效的 base58 Solana 公钥。无效输入会返回可读的摘要，每个问题一行，以 `✖` 开头。 |
| `✖ Wallet cannot be the all-zero address` | `400` | `wallet` 为 `11111111111111111111111111111111`。 |
| `✖ Payer cannot be the all-zero address` | `400` | `payer` 为 `11111111111111111111111111111111`。 |
| `✖ Invalid genesis account address` | `400` | `genesisAccount` 不是有效的 base58 Solana 公钥。 |
| `✖ Name the launch with genesisAccount, not genesisAddress` | `400` | 请求体发送了 `genesisAddress`。请将字段重命名为 `genesisAccount`；端点会拒绝该请求，而不是从所有发行认领。 |
| `genesisAccount is not a genesis account on <network>` | `400` | 该网络上 `genesisAccount` 处的内容不是 Genesis 账户：账户不存在、所有者不同或账户类型不同。 |
| `This launch pays no creator fees to this wallet` | `400` | `genesisAccount` 指定的发行中没有任何 bucket 向 `wallet` 支付。V1 Genesis 账户上的发行也会收到此消息。 |
| `Invalid JSON body` | `400` | 请求体不是有效的 JSON。 |
| `Not enough SOL to cover network fees` | `400` | 钱包无法支付认领交易的费用。 |
| 程序或集群的错误 | `400` | Solana 程序拒绝了认领，模拟失败，账户不存在，或地址指向了错误类型的账户（`The account at the provided address [...] is not of the expected type [...]`）。 |
| `Failed to claim creator rewards` | `500` | 其他任何错误。在 2026 年 12 月之前，这些错误会以 `400` 返回内部错误文本。 |

{% callout type="warning" title="无奖励是 400，而非空数组" %}
当钱包没有可认领内容时（使用 `genesisAccount` 时，指该发行没有可认领内容），端点返回 HTTP `400` 和消息 `No rewards available to claim`——它**不会**返回带 `transactions: []` 的 `200`。调用方必须捕获错误（或检查 `response.status` 和 `body.error.message`），并将此情况视为"无事可做"，而非失败。SDK 将其呈现为类型化的 `GenesisApiError`；请参阅[错误处理](/zh/smart-contracts/genesis/creator-fees#handling-the-no-rewards-case)。
{% /callout %}

## 注意事项

- 使用 `genesisAccount` 时，`No rewards available to claim` 表示该发行的 bucket 没有为 `wallet` 累积任何奖励；该钱包在其他发行上仍可能有奖励。
- 端点在 bucket 级别是幂等的——成功认领后立即再次调用，将返回 `No rewards available to claim`，直到累积新费用为止。
- 返回的交易使用 `data.blockhash` 中的区块哈希。如果确认时间超过 ~60–90 秒，区块哈希将过期，必须重新调用以获取一组新的交易。
- 创作者奖励在每次兑换（联合曲线）和 LP 交易活动（Raydium CPMM）中累积——此端点聚合两者。有关基础累积机制和按 bucket 的获取助手，请参阅 [Genesis 联合曲线创作者费](/zh/smart-contracts/genesis/creator-fees)。
- 创作者费钱包在 bucket 创建时通过 `creatorFeeWallet` 设置，曲线上线后无法更改。
- Launch Pool 与预售发行默认关闭创作者奖励，因此除非创建发行时启用了 `creatorFee`，否则它们的 Raydium CPMM 池不会累积创作者奖励。请参阅 [Launch Pool 与预售的创作者奖励](/zh/api/create-launch#creator-rewards-on-launch-pool-and-presale)。

## 推荐：使用 SDK

不要直接调用此端点，而是使用 `@metaplex-foundation/genesis` 中的 [`claimCreatorRewards`](/zh/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)。从单个发行认领除外：SDK 目前还不会发送 `genesisAccount`，因此该示例会从所有向 `wallet` 支付的发行认领：

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi" filename="claimCreatorRewards" /%}

完整的 SDK 表面请参阅 [API 客户端](/zh/smart-contracts/genesis/sdk/api-client)页面，端到端认领指南请参阅[创作者费](/zh/smart-contracts/genesis/creator-fees)。
