---
title: 创建发行
metaTitle: Metaplex API - 创建发行 | REST API | Metaplex
description: 为新的 Genesis 代币发行构建链上交易。返回可供签名和发送的未签名交易。
method: POST
created: '02-19-2026'
updated: '12-28-2026'
keywords:
  - Genesis API
  - create launch
  - token launch
  - launch transactions
about:
  - API endpoint
  - Launch creation
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

为新的 Genesis 代币发行构建链上交易。返回未签名交易，需在调用[注册发行](/zh/api/register)之前完成签名和发送。{% .lead %}

{% callout type="warning" title="建议使用 SDK" %}
大多数集成方应使用 SDK 中的 [`createAndRegisterLaunch`](/zh/smart-contracts/genesis/sdk/api-client)，它在一次调用中处理创建交易、签名、发送和注册发行的全部流程。只有在需要不依赖 SDK 直接进行 HTTP 访问时才需要使用此端点。
{% /callout %}

{% callout type="note" %}
我们建议使用 Create API（或 SDK）以编程方式构建发行，因为 [metaplex.com](https://www.metaplex.com) 尚未支持 Genesis 程序的全部功能。通过 API 创建的主网发行在[注册](/zh/api/register)后将显示在 metaplex.com 上。
{% /callout %}

## 端点

```
POST /v1/launches/create
```

## 请求体

| 字段 | 类型 | 必填 | 描述 |
|-------|------|----------|-------------|
| `wallet` | `string` | 是 | 创建者钱包公钥。不能是全零地址（`11111111111111111111111111111111`） |
| `launch` | `object` | 是 | 完整发行配置（见下文） |
| `transactionVersion` | `number` | 否 | `0`（默认）构建版本 0 交易。`1` 构建 [Solana V1 交易](/zh/dev-tools/umi/guides/migrate-to-transaction-v1)，最多可容纳 4,096 字节，且不能使用地址查找表，因此请求返回的交易数量可能更少。Umi 1.6 及以上版本可以读取并签名 V1 交易，并需要 `@solana/web3.js` 1.99 及以上的 1.x 版本。这些 `@solana/web3.js` 版本单独使用时可以读取但无法签名，更早的版本无法读取。请求 V1 之前，请确认签名钱包支持 V1。适用于 `solana-mainnet` 和 `solana-devnet`。 |

请求体还接受 `includeBackendSigner`、`derivedSignerPublicKey`、`nonce` 和 `buildAllTxs`。这些字段用于 [metaplex.com](https://www.metaplex.com) 自身的签名流程；直接调用 API 时请勿设置。当 `nonce` 来自已登录的会话时，API 会将其与该用户关联并记录。随后，[注册发行](/zh/api/register#launches-created-from-a-signed-in-session)只接受来自该用户会话的调用，并且要求以该用户的某个钱包作为 `creatorWallet`。

### 发行配置

`launch` 对象描述完整的代币和发行设置：

| 字段 | 类型 | 必填 | 描述 |
|-------|------|----------|-------------|
| `name` | `string` | 是 | 代币名称，1–32 个字符 |
| `symbol` | `string` | 是 | 代币符号，1–10 个字符 |
| `image` | `string` | 是 | 代币图片 URL（任意主机） |
| `description` | `string` | 否 | 代币描述，最多 250 个字符 |
| `decimals` | `number` | 否 | 代币精度，1–9（默认为 6）。新代币的 `launchpool` 必须为 6，已有代币必须与链上铸造账户一致 |
| `supply` | `number` | 否 | 代币总供应量（默认为 1,000,000,000） |
| `network` | `string` | 否 | `'solana-mainnet'`（默认）或 `'solana-devnet'` |
| `quoteMint` | `string` | 否 | 报价代币铸造地址（默认为 wrapped SOL） |
| `type` | `string` | 是 | 发行类型（见[发行类型](#launch-types)） |
| `finalize` | `boolean` | 否 | 是否最终确认发行（默认为 `true`） |
| `allocations` | `array` | 是 | 分配配置数组 |
| `externalLinks` | `object` | 否 | 网站、Twitter、Telegram 链接 |
| `publicKey` | `string` | 是 | 创建者的钱包公钥（必须与顶级 `wallet` 字段一致） |
| `useExistingToken` | `boolean` | 否 | 发行已有的 SPL 代币，而不是铸造新代币（见[已有代币](#existing-tokens)） |
| `mintAddress` | `string` | 否 | 已有代币的铸造地址。`useExistingToken` 为 `true` 时必填 |
| `isMutable` | `boolean` | 否 | 代币元数据是否保持可变（默认为 `true`） |

对于新代币，各分配的供应量之和必须恰好等于 `supply`。`supply` 不是默认值 1,000,000,000 的新代币会返回 `403`，除非你的账户已启用自定义供应量。

### 发行类型 {% #launch-types %}

| `type` | 描述 |
|--------|-------------|
| `launchpool` | 按比例分配池。分配（按顺序）：`launchpoolV2`、`unlockedV2`，然后是任意数量的 `claimScheduleV2` |
| `presale` | 固定价格预售。分配（按顺序）：`presaleV2`、`unlockedV2`，然后是任意数量的 `claimScheduleV2`。未售出的代币以及毕业时 Raydium 池未使用的代币会转入 `unlockedV2` 分配，并随之一起领取 |
| `bondingCurve` | 联合曲线发行。分配：一个 `bondingCurveV2`。固定为 1,000,000,000 供应量、6 位精度和 SOL 报价 |

Schema 还定义了 `auction` 和 `custom`。`auction` 是尚未实现的占位类型，`custom` 会被公共 API 以 `400` 拒绝。

### Launch Pool 与预售的分配规则 {% #launch-pool-and-presale-allocation-rules %}

`launchpool` 或 `presale` 发行按固定顺序接收分配：首先是销售，其次是恰好一个 `unlockedV2`，然后是最多 15 个 `claimScheduleV2` 锁仓。违反其中任何一条规则的请求会返回 `400`，错误指向 `allocations`：

| 规则 | 详情 |
|------|------|
| 顺序 | `allocations[0]` 是销售（`launchpoolV2` 或 `presaleV2`），`allocations[1]` 是 `unlockedV2`，之后的每一项都是 `claimScheduleV2` |
| 只有一个未锁定分配 | 第二个 `unlockedV2`，或位于锁仓之后的 `unlockedV2`，都会被拒绝。即使其 `supply` 为 `0`，它也是必需的 |
| 未锁定分配的名称 | `unlockedV2` 的名称为 `Unlocked Tokens`。不设置 `name` 即可使用该名称；其他任何值都会被拒绝，包括旧载荷使用的 `Creator Allocation` |
| 锁仓数量上限 | 最多 15 个 `claimScheduleV2` 分配，因此分配总数最多为 17 个 |

使用 `@metaplex-foundation/genesis` 0.43.5 或更早版本构建的 Launch Pool 载荷在两种情况下会被拒绝：发行包含锁仓时，因为它们把未锁定分配放在锁仓之后；未锁定分配没有剩余供应量时，因为它们会省略该分配。0.41.0 及更早版本构建的载荷还会因为名称为 `Creator Allocation` 而被拒绝。请升级到 0.43.6 或更高版本，或按上述顺序并使用名称 `Unlocked Tokens` 构建载荷。

### 失败的销售将基础代币退回 Unlocked Tokens {% #failed-sales-return-base-tokens-to-unlocked-tokens %}

Launch Pool 或预售在低于毕业最低值（`minimumQuoteTokenThreshold`）的情况下结束时，会将其基础代币退回 `Unlocked Tokens` 分配的接收方。存款期结束时如果低于该最低值，API 的结束任务会将后续存储桶标记为失败，把销售、Raydium 流动性存储桶以及每个 `claimScheduleV2` 锁仓的基础代币转入 `Unlocked Tokens` 分配，并领取到该分配的接收方。自 Genesis 程序版本 0.42.0 起，这也包括在销售失败之前被取消的锁仓，以及其在取消前已归属的部分。在更早的版本上，失败处理会跳过已经结束的锁仓，该锁仓中剩余的内容仍留在其中。不会进行毕业。存款人通过链上的 `refundLaunchPoolV2` 或 `refundPresaleV2` 取回其 quote token（参见[同时使用软顶和最低 Quote Token 门槛](/zh/smart-contracts/genesis/launch-pool#soft-cap-and-minimum-quote-token-threshold-together)）。

### 分配类型 {% #allocation-types %}

`allocations` 数组中的每个分配都有一个 `type` 字段、`name`、`supply`，以及一个以相同类型名为键的配置对象：

- **`launchpoolV2`** — 按比例分配池
- **`presaleV2`** — 固定价格预售
- **`bondingCurveV2`** — 联合曲线销售
- **`unlockedV2`** — 向接收方分配解锁代币
- **`claimScheduleV2`** — 按归属计划释放给接收方的代币，可选悬崖期

Raydium 流动性作为销售分配上的资金流配置，而不是单独的分配：`RaydiumLP` 资金流创建 Raydium CPMM 池，`RaydiumClmmLP` 资金流创建 Raydium CLMM（集中流动性）头寸。除非你的账户已启用，CLMM 发行会返回 `403`。

{% callout type="warning" title="Streamflow 分配已停用" %}
之前的 `lockedV2`（Streamflow）分配类型已不再被接受。锁仓和归属分配请使用 `claimScheduleV2`。
{% /callout %}

### 联合曲线 LP 销毁 {% #bonding-curve-lp-burn %}

`bondingCurve` 发行默认会在毕业时销毁其 Raydium LP 代币。`bondingCurveV2` 分配上的 `RaydiumLP` 资金流接受一个可选的 `burnLp` 布尔值：

| `burnLp` | 毕业时的行为 |
|----------|-------------------------|
| `true`（默认） | 全部 LP 代币都会被销毁，因此流动性永远无法取回 |
| `false` | LP 代币被永久锁定。该资金流的 `lpLockSchedule` 永不开放 |

销毁 LP 不影响创作者费。该资金流的 `creatorFee` 来自 Raydium 的池创建者费用，而不是 LP 代币。`burnLp` 仅适用于联合曲线发行。`launchpool` 和 `presale` 的 `RaydiumLP` 资金流不接受该字段，会将其丢弃。

使用 `burnLp: false` 创建的联合曲线，或在销毁成为默认行为之前创建的联合曲线，按[锁定的 LP 代币](/zh/smart-contracts/genesis/locked-lp-tokens)中的说明持有其 LP。

### Launch Pool 与预售的创作者奖励 {% #creator-rewards-on-launch-pool-and-presale %}

Launch Pool 或预售毕业后所进入的 Raydium CPMM 池，其创作者奖励默认关闭。没有 `creatorFee`、或设置为 `creatorFee: { enabled: false }` 的 `RaydiumLP` 资金流，会创建一个没有创作者 LP 手续费份额的标准 CPMM 池。设置 `creatorFee: { enabled: true, wallet }` 会返回 `403`，除非你的账户已启用创作者奖励：

```json
{
  "success": false,
  "error": "Creator rewards on launch pool and presale graduation pools are not enabled for this account. Set creatorFee to { enabled: false }."
}
```

联合曲线发行不受影响。其 `bondingCurveV2.creatorFee` 以及其 `RaydiumLP` 资金流上的 `creatorFee` 始终是 `{ enabled: true, wallet }`，且两处的 `wallet` 相同。费用如何累积，请参阅[创作者费](/zh/smart-contracts/genesis/creator-fees)。

### 领取计划的开始条件与悬崖条件 {% #claim-schedule-start-and-cliff-conditions %}

在 `claimScheduleV2` 分配中，`startCondition` 决定线性归属何时开始，`cliff.condition` 决定启用的悬崖何时解锁。两者都可以使用表示固定日期的 `TimeAbsolute` 条件，或表示发行毕业之后某一时刻的 `TimeRelativeToUnknownAddress` 条件。

毕业是指发行建立其 Raydium 流动性的时刻。对于 CPMM 发行，它是池创建的时刻；对于 CLMM 发行，它是最后一个头寸开启的时刻。发行的 Raydium Bucket 将这一时刻记录为其 `Graduate` 时间。metaplex.com 应用将这一时刻标为 TGE。领取总是在毕业时开放，因此 `claimStartCondition` 只需要 `type`：`{ "type": "TimeRelativeToUnknownAddress" }`。

截至 `@metaplex-foundation/genesis` 0.44.0，SDK 输入 [`claimScheduleAllocations`](/zh/smart-contracts/genesis/sdk/api-client#claimscheduleallocation归属锁仓) 只构建 `TimeAbsolute` 条件。如需使用 `TimeRelativeToUnknownAddress` 开始条件或悬崖条件，请直接将 `launch` 对象发送到此端点和[注册发行](/zh/api/register)。

`TimeAbsolute` 条件指定一个固定日期：

| 字段 | 类型 | 必填 | 描述 |
|-------|------|----------|-------------|
| `type` | `string` | 是 | `'TimeAbsolute'` |
| `timestamp` | `string` | 是 | 以 `Z` 结尾的 UTC ISO 8601 日期时间，例如 `'2027-01-01T00:00:00Z'`。`+00:00` 之类的偏移量会被拒绝并返回 `400` |

`TimeRelativeToUnknownAddress` 条件指定毕业后 `timeOffset` 秒的时刻：

| 字段 | 类型 | 必填 | 描述 |
|-------|------|----------|-------------|
| `type` | `string` | 是 | `'TimeRelativeToUnknownAddress'` |
| `timeOffset` | `number` | 是 | 毕业后的整数秒数，`0` 或以上 |
| `bucketType` | `string` | 否 | `'raydiumV2'`，默认值，也是唯一接受的值。它指向发行的 Raydium Bucket，无论是 CPMM 池还是 CLMM 头寸 |
| `bucketIndex` | `number` | 否 | `0`，默认值，也是唯一接受的值 |
| `bucketTime` | `string` | 否 | `'Graduate'`，默认值，也是唯一接受的值 |

当 `cliff.enabled` 为 `true` 时，`cliff.condition` 必须使用与 `startCondition` 相同的 `type`。`TimeRelativeToUnknownAddress` 悬崖还必须使用相同的 `timeOffset`。其他任何组合都会返回 `400`，并在 `details` 中包含消息 `Cliff must use the same start as the schedule`。

将 `timeOffset` 设置为从毕业到悬崖份额解锁、线性归属开始那一刻的秒数。对于带悬崖的计划，这个秒数包含悬崖期。线性归属的长度 `durationSeconds` 从那一刻开始计算。

在下面的分配中，30 天延迟和 90 天悬崖合计为一个 10,368,000 秒（120 天）的 `timeOffset`，两个条件相同。第 30 天不会解锁任何代币。120 天过后，其 10% 的代币解锁，其余 90% 分 365 个每日步长归属：

```json
{
  "type": "claimScheduleV2",
  "name": "Team",
  "supply": 100000000,
  "claimScheduleV2": {
    "recipient": "RecipientWalletPublicKey...",
    "claimStartCondition": { "type": "TimeRelativeToUnknownAddress" },
    "startCondition": {
      "type": "TimeRelativeToUnknownAddress",
      "timeOffset": 10368000
    },
    "durationSeconds": 31536000,
    "periodSeconds": 86400,
    "cliff": {
      "enabled": true,
      "condition": {
        "type": "TimeRelativeToUnknownAddress",
        "timeOffset": 10368000
      },
      "amountBps": 1000
    }
  }
}
```

在链上，`TimeRelativeToUnknownAddress` 条件会成为指向发行 Raydium Bucket 的 `TimeRelative` 条件。只有在毕业后经过 `timeOffset` 秒之时或之后，对分配的 Bucket 运行 [`triggerConditionsV2`](/zh/smart-contracts/genesis/project-vesting#领取门控与归属曲线) 时，程序即认为该条件已满足。自 Genesis 程序版本 0.42.0 起，取消后的重新分配在该时刻或之后运行时也是如此。在此之前，程序将该分配视为未归属。无论触发何时运行，程序都会将毕业时间加上 `timeOffset` 记录为开始时间，因此触发延迟不会损失归属时间。metaplex.com 的领取交易会在分配需要时添加 `triggerConditionsV2`。`TimeAbsolute` 条件无需触发。

如果自行构建领取交易，请先运行 `triggerConditionsV2`，可以在同一笔交易中，也可以在更早的交易中。运行时请将发行的 Raydium Bucket 作为可写 remaining account 传入。任何人都可以运行该指令。

{% callout type="warning" title="仅在毕业后取消" %}
此警告适用于开始条件为 `TimeRelativeToUnknownAddress`、且 `cancelable` 或 `cancelableByRecipient` 设为 `true` 的 `claimScheduleV2` 分配。其未归属代币只能在毕业后才能被[重新分配](/zh/smart-contracts/genesis/project-vesting#取消后重新分配未归属代币)。毕业前执行重新分配会以 `ClaimScheduleConditionNotTriggered` 失败。毕业前单独发送的取消会让未归属代币留在该分配中，你必须在毕业后自行发送重新分配。metaplex.com 应用在毕业前会禁用 **Cancel lock**，之后再将取消和重新分配放在同一笔交易中发送。

自 Genesis 程序版本 0.42.0 起，重新分配可以在毕业后的任何时间运行，包括在毕业时间加 `timeOffset` 之前。请在 `triggerBehaviorsV2` 的 remaining accounts 中再添加一对：发行的 Raydium bucket，以及其 bucket 签名者（`findRaydiumBucketSignerPda`）针对 quote mint 的关联代币账户。两者都可以是只读的，但该代币账户必须已存在。在开始之前被取消的计划没有任何已归属数量，因此整个分配都会转移。如果取消后销售失败，失败的销售会把该分配的代币与其余代币一并退回。

在更早的版本上，重新分配需要先触发开始条件（毕业时间加 `timeOffset`），而在毕业前被取消的分配，如果销售随后失败，就会永久保持锁定。
{% /callout %}

### 已有代币 {% #existing-tokens %}

要发行你已铸造的代币，请设置 `useExistingToken: true` 并传入代币的 `mintAddress`。Create 只检查 `decimals` 是否与链上铸造账户一致。随后 [Register Launch](/zh/api/register) 会将代币与链上数据核对，除非满足以下全部条件，否则返回 `400`：

- 铸造账户有 Token Metadata 账户，且其元数据设置了 `Fungible` 代币标准。
- `decimals` 与铸造账户一致。
- `supply` 与铸造账户当前的供应量（以代币计，而非最小单位）完全相等。没有容差，因此请在调用 create 之前从铸造账户读取供应量。
- `name`、`symbol` 和 `isMutable` 与链上元数据一致。

Register 在交易发送之后运行，因此只有在发行已在链上注资后，不匹配才会被拒绝。使用与链上一致的值再次调用 register 即可注册该发行。

与新代币不同，分配可以只覆盖部分供应量：总和必须大于 0 且不超过 `supply`，其余部分保留在创建者钱包中。除非你的账户已启用，已有代币发行会返回 `403`，且不适用于 `bondingCurve` 类型。

### 智能体代币发行已停用 {% #agent-launches %}

此端点不再构建智能体代币发行。任何在顶层带有 `agent` 键的请求体都会返回 `400`：

```json
{
  "success": false,
  "error": "Agent token launches are no longer supported. Remove \"agent\" from the request to launch from the wallet instead."
}
```

移除 `agent` 即可从 `wallet` 发行。已开始但尚未完成的智能体发行，无法再通过此端点完成。现有的智能体代币继续正常运作，[注册发行](/zh/api/register)对于已存在于链上的发行仍然接受 `agent`。

{% callout type="note" %}
SDK 的 `buildCreateLaunchPayload` 函数负责将简化的 `CreateLaunchInput` 转换为此完整载荷格式。请参阅 [API 客户端](/zh/smart-contracts/genesis/sdk/api-client)文档。
{% /callout %}

## 请求示例 — Launch Pool 类型

```bash
curl -X POST https://api.metaplex.com/v1/launches/create \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "YourWalletPublicKey...",
    "launch": {
      "name": "My Token",
      "symbol": "MTK",
      "image": "https://ar-io.dev/...",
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
  "transactions": [
    "base64-encoded-transaction-1...",
    "base64-encoded-transaction-2..."
  ],
  "blockhash": {
    "blockhash": "...",
    "lastValidBlockHeight": 123456789
  },
  "mintAddress": "MintPublicKey...",
  "genesisAccount": "GenesisAccountPDA..."
}
```

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `success` | `boolean` | 成功时为 `true` |
| `transactions` | `string[]` | Base64 编码的序列化交易 |
| `blockhash` | `object` | 用于交易确认的区块哈希 |
| `mintAddress` | `string` | 代币铸造公钥 |
| `genesisAccount` | `string` | Genesis 账户 PDA 公钥 |

## 错误响应

```json
{
  "success": false,
  "error": "Invalid request body",
  "details": [...]
}
```

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `success` | `boolean` | 错误时为 `false` |
| `error` | `string` | 错误信息 |
| `details` | `array?` | 验证错误详情（适用时） |

## 错误码 {% #error-codes %}

| 状态码 | `error` | 原因 |
|------|---------|-------|
| `400` | `Invalid request body` | 请求体验证失败。`details` 是一个 issue 对象数组，每个 issue 的 `message` 说明问题所在。例如，当 `wallet` 或 `derivedSignerPublicKey` 为全零地址时为 `The all-zero address cannot sign transactions`。 |
| `400` | `Invalid JSON body` | 请求体不是有效的 JSON。 |
| `400` | `Agent token launches are no longer supported. Remove "agent" from the request to launch from the wallet instead.` | 任何带有 `agent` 的请求体。智能体代币发行已停用（参见[智能体代币发行已停用](#agent-launches)）。 |
| `400` | 拒绝时自带的消息 | 请求无法按所发送的内容构建，例如现有代币的 `Decimals do not match between form and mint on-chain: …`。 |
| `400` | `Upload is <size> bytes; the free upload limit is <limit> bytes.` | 仅限新代币：服务器根据 `name`、`symbol`、`description`、`image` 和 `externalLinks` 构建的代币元数据 JSON 超过了免费上传大小，因此在任何上传之前即被拒绝。由于这些字段都有长度限制，实际的元数据远低于该限制。 |
| `400` | `Not enough SOL to cover network fees` | 手续费支付方无法支付这些交易的费用。响应体还包含 `code: "INSUFFICIENT_SOL"`。 |
| `400` | 程序的错误消息 | Solana 程序拒绝了这些交易。响应体还包含 `programError: { programId, errorName }`。 |
| `400` | 集群的错误 | 模拟失败，构建所读取的账户不存在，或地址指向了错误类型的账户（`The account at the provided address [...] is not of the expected type [...]`）。 |
| `403` | 拒绝时自带的消息 | 所请求的选项未对此账户启用：现有代币、自定义供应量、Raydium CLMM 池，或 Launch Pool 与预售毕业池上的创作者奖励。 |
| `422` | `Arweave storage refused the free upload. Try again in a minute.` | 仅限新代币：服务器会（通过 ArDrive Turbo）将代币元数据免费上传到 Arweave，而存储服务拒绝了该上传。请在一分钟后重试未更改的请求。在 2026 年 12 月之前，这会返回 `500`。 |
| `500` | `Failed to prepare create launch transactions` | 意外错误，即不属于以上任何一种情况。底层错误记录在服务器上，不会返回。 |

{% callout type="note" %}
在 2026 年 12 月之前，意外错误会以 `400` 返回内部错误文本。现在它们以 `500` 返回上述固定消息，因此请根据状态码分支处理。`500` 可能是暂时性故障，请在每次尝试之间留出间隔，重试几次。如果同一请求持续失败，请停止：无法构建的预售允许列表同样返回 `500`，重试未修改的请求无济于事。请检查请求，或附上失败时间进行报告。
{% /callout %}

## 推荐：使用 SDK

我们建议使用 [`createAndRegisterLaunch`](/zh/smart-contracts/genesis/sdk/api-client) 而非直接调用此端点，该函数在一次调用中处理整个流程——创建交易、签名、发送和注册：

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

请参阅 [API 客户端](/zh/smart-contracts/genesis/sdk/api-client)获取完整的 SDK 文档，包括全部三种集成模式。
