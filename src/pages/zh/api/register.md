---
title: 注册发行
metaTitle: Metaplex API - 注册发行 | REST API | Metaplex
description: 在链上交易确认后注册 Genesis 发行。验证链上状态并创建发行列表。
method: POST
created: '01-15-2025'
updated: '12-17-2026'
keywords:
  - Genesis API
  - register launch
  - submit launch
  - launch metadata
about:
  - API endpoint
  - Launch registration
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

在[创建发行](/zh/api/create-launch)的链上交易确认后注册 Genesis 发行。该端点验证链上状态、创建发行列表并返回发行页面 URL。{% .lead %}

{% callout type="warning" title="建议使用 SDK" %}
大多数集成方应使用 SDK 中的 [`createAndRegisterLaunch`](/zh/smart-contracts/genesis/sdk/api-client)，它在一次调用中处理创建交易、签名、发送和注册发行的全部流程。只有在需要不依赖 SDK 直接进行 HTTP 访问时才需要使用此端点。
{% /callout %}

## 端点

```
POST /v1/launches/register
```

## 请求体

| 字段 | 类型 | 必填 | 描述 |
|-------|------|----------|-------------|
| `genesisAccount` | `string` | 是 | Genesis 账户公钥（来自创建发行响应） |
| `network` | `string` | 否 | `'solana-mainnet'`（默认）或 `'solana-devnet'` |
| `launch` | `object` | 是 | 与创建发行中使用的相同发行配置 |
| `twitterVerificationToken` | `string` | 否 | 来自 [Twitter 验证](/zh/api/verify-twitter)的令牌。提供后，如果令牌的用户名与 `launch.externalLinks.twitter` 一致，发行的 Twitter 链接会被标记为已验证。 |
| `creatorWallet` | `string` | 否 | 记录为该发行创建者的钱包。省略时，记录 Genesis 账户的权限者。对于[智能体发行](/zh/api/create-launch#agent-launches)，它必须拥有 `agent` 资产，记录为创建者的是该智能体的钱包。对于[由已登录会话创建的发行](#launches-created-from-a-signed-in-session)，它为必填，且必须是该用户的钱包之一。其他情况下接受任何钱包，例如你为其发行的用户。 |
| `agent` | `object` | 否 | 某个现有智能体发行所属[智能体](/zh/agents)的 `{ mint }`。仅在注册已存在于链上的智能体发行时发送。[创建发行](/zh/api/create-launch#agent-launches)不再接受 `agent` |

`launch` 对象必须与发送到创建发行端点的内容一致，以便 API 能够验证链上状态与预期配置匹配。相同的[发行类型](/zh/api/create-launch#launch-types)、[分配规则](/zh/api/create-launch#allocation-types)、[领取计划的开始条件与悬崖条件](/zh/api/create-launch#claim-schedule-start-and-cliff-conditions)和[已有代币](/zh/api/create-launch#existing-tokens)规则同样适用，包括针对账户未启用功能（已有代币、自定义供应量、Raydium CLMM 池，或 [Launch Pool 与预售的创作者奖励](/zh/api/create-launch#creator-rewards-on-launch-pool-and-presale)）的 `403` 响应。顶级 `network` 字段决定要验证的 Solana 集群；`launch` 中的 `network` 应与之一致。

### 由已登录会话创建的发行 {% #launches-created-from-a-signed-in-session %}

使用 `derivedSignerPublicKey` 以及来自已登录 [metaplex.com](https://www.metaplex.com) 会话的 `nonce` 创建的发行，只能从该用户的同一会话注册。当[创建发行](/zh/api/create-launch)在 Genesis 账户尚未上链时收到来自已登录会话的 `nonce`，API 会将该 nonce 与该用户关联并记录。随后，除非调用来自该用户的会话且 `creatorWallet` 是其钱包之一，否则注册会以 `403` 拒绝该发行。不发送会话 `nonce` 的直接 API 集成不受影响，可以为任意创建者钱包注册。

## 请求示例

```bash
curl -X POST https://api.metaplex.com/v1/launches/register \
  -H "Content-Type: application/json" \
  -d '{
    "genesisAccount": "GenesisAccountPDA...",
    "network": "solana-devnet",
    "launch": {
      "name": "My Token",
      "symbol": "MTK",
      "image": "https://gateway.irys.xyz/...",
      "decimals": 6,
      "supply": 1000000000,
      "network": "solana-devnet",
      "quoteMint": "So11111111111111111111111111111111111111112",
      "type": "launchpool",
      "finalize": true,
      "publicKey": "YourWalletPublicKey...",
      "allocations": [...]
    }
  }'
```

## 成功响应

```json
{
  "success": true,
  "existing": false,
  "launch": {
    "id": "uuid-launch-id",
    "link": "https://www.metaplex.com/token/MintPublicKey..."
  },
  "token": {
    "id": "uuid-token-id",
    "mintAddress": "MintPublicKey..."
  }
}
```

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `success` | `boolean` | 成功时为 `true` |
| `existing` | `boolean?` | 如果发行已注册则为 `true`（幂等） |
| `launch.id` | `string` | 唯一发行 ID |
| `launch.link` | `string` | 公开发行页面 URL |
| `token.id` | `string` | 唯一代币 ID |
| `token.mintAddress` | `string` | 代币铸造公钥 |

{% callout type="note" %}
如果发行已经注册，该端点将返回现有记录并附带 `existing: true`，而不会创建重复项。
{% /callout %}

{% callout type="note" %}
主网发行在注册后将显示在 [metaplex.com](https://www.metaplex.com) 上。返回的 `launch.link` 指向公开的发行页面。
{% /callout %}

## 错误响应

```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [...]
}
```

## 错误码

| 状态码 | 描述 |
|------|-------------|
| `400` | 无效输入（`Invalid input data`，附带 `details`）、非 JSON 的请求体（`Invalid JSON body`）、链上状态不匹配，或未找到 Genesis 账户 |
| `400` | 与链上不一致的[已有代币](/zh/api/create-launch#existing-tokens)。消息会指出不一致之处，例如 `Only tokens whose metadata lists the type "Fungible" can be launched, and this token's metadata lists the type "NonFungible". Choose a different mint.` 或 `Supply … does not match the token's on-chain supply ….` |
| `400` | 链拒绝了读取：SOL 不足（`code: "INSUFFICIENT_SOL"`）、程序错误（附带 `programError: { programId, errorName }`）、模拟失败、账户不存在，或账户类型错误（`The account at the provided address [...] is not of the expected type [...]`） |
| `422` | `launch.network does not match the requested network`：顶层 `network` 与 `launch.network` 不一致。 |
| `403` | 创作者钱包无法与该发行关联。消息为 `Sign in as the creator of this launch to register it`、`creatorWallet is required for this genesis account` 或 `creatorWallet is not a wallet of this launch's creator` 之一。 |
| `403` | 该发行使用了你的账户未启用的功能（现有代币、自定义供应量、Raydium CLMM 池，或 [Launch Pool 与预售上的创作者奖励](/zh/api/create-launch#creator-rewards-on-launch-pool-and-presale)），或 Agent 不属于已连接的钱包。请参阅[创建发行的错误码](/zh/api/create-launch#error-codes)。 |
| `500` | `Failed to register launch`：意外错误，即不属于以上任何一种情况。底层错误记录在服务器上，不会返回。 |

{% callout type="note" %}
在 2026 年 12 月之前，意外错误会以 `400` 返回内部错误文本。现在它们以 `500` 返回 `Failed to register launch`。
{% /callout %}

## 验证

注册端点执行广泛的链上验证：

- 获取 Genesis V2 账户并验证其存在
- 验证所有 bucket 账户与预期分配匹配
- 验证代币元数据（名称、符号、图片）与输入匹配
- 检查铸造属性（供应量、精度、权限）

## 推荐：使用 SDK

我们建议使用 [`createAndRegisterLaunch`](/zh/smart-contracts/genesis/sdk/api-client) 而非直接调用此端点，该函数在一次调用中处理整个流程——创建交易、签名、发送和注册：

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

请参阅 [API 客户端](/zh/smart-contracts/genesis/sdk/api-client)获取完整的 SDK 文档，包括全部三种集成模式。
