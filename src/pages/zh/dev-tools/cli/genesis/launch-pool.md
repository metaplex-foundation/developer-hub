---
title: Launch Pool
metaTitle: Launch Pool | Metaplex CLI
description: 使用 Metaplex CLI 创建 Launch Pool bucket、存入、提取、转换和领取代币。
keywords:
  - launch pool
  - genesis launch pool
  - token distribution
  - proportional distribution
  - mplx genesis deposit
  - mplx genesis refund
  - soft cap
  - oversubscription
about:
  - launch pool bucket
  - proportional token distribution
  - deposit and claim lifecycle
  - end behaviors
  - soft caps
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Add an unlocked bucket to receive the raised quote tokens
  - Add a launch pool bucket with allocation, time windows, and end behaviors totalling 10000 bps using bucket add-launch-pool
  - Optionally configure a minimum threshold with failure reallocation, penalties, vesting, and allowlists
  - Wrap SOL and deposit quote tokens during the deposit window
  - Transition collected funds to destination buckets after deposits close
  - Claim base tokens proportional to your deposit after the claim period opens
  - Refund excess deposits with the refund command if the pool exceeded its soft cap
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: Launch Pool 中的代币如何分发？
    a: 代币按比例分发。如果您存入了池中报价代币总额的 10%，您将获得该 bucket 基础代币分配额的 10%。
  - q: 存入后可以提取吗？
    a: 可以，但仅限存款期间。存款窗口关闭后无法再提取。
  - q: 什么是 end behavior？
    a: End behavior 在存款期结束后将 Launch Pool 收集的报价代币转发到目标 bucket（通常是 unlocked bucket）。endBehavior 标志是必需的，其百分比合计必须为 10000 bps。使用 transition 命令执行它们。
  - q: 什么是 claim schedule？
    a: Claim schedule 为代币领取添加归属机制——代币随时间逐步释放，而不是一次性全部发放，并可选设置 cliff 期。
  - q: softCap 标志有什么作用？
    a: softCap 标志限制 Launch Pool 保留的报价代币数量。超过上限的存款仍会被接受，发行仍然成功，但超出部分会通过 refund 命令按比例退还。代币分配不受影响。
  - q: softCap 和 minimumQuoteTokenThreshold 有什么区别？
    a: softCap 是上限，永远不会导致发行失败。minimumQuoteTokenThreshold 是下限——如果存款低于它，发行失败，存款人可以全额退款。minimumQuoteTokenThreshold 需要合计 10000 bps 的 failureReallocation 标志。两者可以一起使用，且 softCap 必须大于或等于 minimumQuoteTokenThreshold。
  - q: failureReallocation 标志有什么作用？
    a: failureReallocation 指定当募集未达到 minimumQuoteTokenThreshold 时接收 Launch Pool 基础代币的 bucket。使用 minimumQuoteTokenThreshold 时它是必需的，且百分比合计必须为 10000 bps，否则 Genesis 程序会拒绝 finalize 该发行。
  - q: 什么时候可以使用 refund 命令？
    a: 仅在存款窗口关闭之后，且发行未达到最低报价代币阈值或超过软上限时。其他情况下该命令会报告该池不可退款。
---

{% callout title="您将执行的操作" %}
从 CLI 运行完整的 Launch Pool 生命周期：
- 添加带分配额和时间窗口的 Launch Pool bucket
- 配置可选的罚金、归属和白名单
- 存入、提取、转换和领取代币
{% /callout %}

## 摘要 {% #summary %}

Launch Pool 在窗口期收集存款并按比例分发代币。本页涵盖完整的 Launch Pool 生命周期——从创建 bucket 到领取代币。

- **分发方式**：按比例——您的存款份额决定您的代币份额
- **命令**：`bucket add-launch-pool`、`bucket set-behaviors`、`deposit`、`withdraw`、`transition`、`claim`、`refund`
- **必需的分配设置**：`--endBehavior` 必须将募集报价代币的 100%（10000 bps）发送到其他 bucket，否则 Genesis 程序会拒绝 finalize
- **可选功能**：软上限、最低阈值（需配合 `--failureReallocation`）、存款/提取罚金、奖励计划、领取归属、白名单
- **报价代币**：默认为 Wrapped SOL——存入前请先包装 SOL

{% callout type="note" %}
本页仅涵盖 Launch Pool bucket。Presale 和 unlocked bucket、Genesis 账户创建以及 finalize 在各自的 CLI 页面中介绍。
{% /callout %}

**跳转至：** [添加 Bucket](#add-launch-pool-bucket) · [软上限](#soft-cap-and-minimum-threshold) · [存入](#deposit) · [提取](#withdraw) · [转换](#transition) · [领取](#claim) · [退款](#refund) · [完整生命周期](#full-lifecycle-example) · [常见错误](#common-errors) · [常见问题](#faq)

## 添加 Launch Pool Bucket {% #add-launch-pool-bucket %}

`mplx genesis bucket add-launch-pool` 命令向 Genesis 账户添加一个 Launch Pool bucket，并同时设置分配其募集报价代币的 [end behavior](/smart-contracts/genesis/end-behaviors)。

```bash {% title="Add a launch pool bucket" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

{% callout type="warning" %}
`--endBehavior` 是必需的，且百分比合计必须恰好为 `10000` bps。如果某个发行的 Launch Pool 分配的募集报价代币少于或多于 100%，Genesis 程序会拒绝 finalize（`IncompleteQuoteRouting`，错误 277）。

目标通常是 [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket)。在发送任何内容之前，CLI 会读取每个目标：

- 已存在的账户必须是此 Genesis 账户的 bucket：`--endBehavior` 为 unlocked 或 Raydium bucket，`--failureReallocation` 为 unlocked bucket。否则命令失败。
- 尚不存在的目标只会打印警告，因此您可以之后再添加该 bucket。在它存在之前 finalize 会失败。

如果 Launch Pool 已创建但设置其 behavior 失败，命令会打印一条警告，其中包含用于重试的 [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 命令。
{% /callout %}

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--allocation <string>` | `-a` | 以基本单位表示的基础代币分配额 | 是 |
| `--depositStart <string>` | | 存款开始的 Unix 时间戳 | 是 |
| `--depositEnd <string>` | | 存款关闭的 Unix 时间戳 | 是 |
| `--claimStart <string>` | | 领取开始的 Unix 时间戳 | 是 |
| `--claimEnd <string>` | | 领取关闭的 Unix 时间戳 | 是 |
| `--bucketIndex <integer>` | `-b` | Bucket 索引（默认：0） | 否 |
| `--endBehavior <string>` | | 募集的报价代币的去向。格式：`<destinationBucketAddress>:<percentageBps>`，其中 `10000` = 100%。每个值必须是 1 到 10000 的整数。可多次指定；合计必须为 `10000` | 是 |
| `--minimumDeposit <string>` | | 每笔交易的最低存款（基本单位） | 否 |
| `--depositLimit <string>` | | 每个用户的最高存款（基本单位） | 否 |
| `--minimumQuoteTokenThreshold <string>` | | 下限：bucket 成功所需的最低报价代币总额。需要 `--failureReallocation` | 否 |
| `--failureReallocation <string>` | | 募集失败时基础代币的去向。格式：`<destinationBucketAddress>:<percentageBps>`。每个值必须是 1 到 10000 的整数。可多次指定；合计必须为 `10000` | 使用 `--minimumQuoteTokenThreshold` 时 |
| `--softCap <string>` | | 上限：bucket 保留的最高报价代币总额。超出的存款按比例退还 | 否 |
| `--depositPenalty <json>` | | 罚金计划 JSON | 否 |
| `--withdrawPenalty <json>` | | 提取罚金计划 JSON（格式与 depositPenalty 相同） | 否 |
| `--bonusSchedule <json>` | | 奖励计划 JSON | 否 |
| `--claimSchedule <json>` | | 领取归属计划 JSON | 否 |
| `--allowlist <json>` | | 白名单配置 JSON | 否 |

### JSON 选项格式

**罚金计划**（存款或提取）：
```json {% title="Penalty schedule format" %}
{"slopeBps":0,"interceptBps":200,"maxBps":200,"startTime":0,"endTime":0}
```

**奖励计划**：
```json {% title="Bonus schedule format" %}
{"slopeBps":0,"interceptBps":0,"maxBps":0,"startTime":0,"endTime":0}
```

**领取归属计划**：
```json {% title="Claim schedule format" %}
{"startTime":0,"endTime":0,"period":0,"cliffTime":0,"cliffAmountBps":0}
```

**白名单**：
```json {% title="Allowlist format" %}
{"merkleTreeHeight":10,"merkleRoot":"<hex>","endTime":0,"quoteCap":0}
```

### 示例

1. 将全部募集款发送到一个 unlocked bucket 的基本 Launch Pool：
```bash {% title="Basic launch pool" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

2. 使用拆分的 end behavior 和最低存款：
```bash {% title="With split end behaviors" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<TREASURY_BUCKET_ADDRESS>:8000" \
  --endBehavior "<TEAM_BUCKET_ADDRESS>:2000" \
  --minimumDeposit 100000000
```

3. 使用领取归属：
```bash {% title="With claim vesting" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000" \
  --claimSchedule '{"startTime":1704153601,"endTime":1735689600,"period":86400,"cliffTime":1704240000,"cliffAmountBps":1000}'
```

4. 同时设置下限和上限：
```bash {% title="With minimum threshold and soft cap" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000" \
  --minimumQuoteTokenThreshold 10000000000 \
  --failureReallocation "<UNLOCKED_BUCKET_ADDRESS>:10000" \
  --softCap 100000000000
```

## 软上限与最低阈值 {% #soft-cap-and-minimum-threshold %}

`--softCap` 标志限制 Launch Pool 保留的报价代币，`--minimumQuoteTokenThreshold` 设置发行成功所需的最低募集额。两者都是可选的，都以报价代币的最小单位计（Wrapped SOL 为 lamports），并且可以一起使用。设置阈值时还需要 `--failureReallocation`。

| 标志 | 作用 | 触发时的效果 |
|------|------|--------------|
| `--minimumQuoteTokenThreshold` | 下限 | 发行失败；每位存款人都可全额退款 |
| `--softCap` | 上限 | 发行仍然成功；超过上限的部分按比例退还 |

{% callout type="warning" %}
`--minimumQuoteTokenThreshold` 需要一个或多个合计恰好为 `10000` bps 的 `--failureReallocation <destinationBucketAddress>:<percentageBps>` 值。它们指定募集失败时接收 Launch Pool 基础代币的 bucket，通常是 unlocked bucket。没有它们，Genesis 程序会拒绝 finalize 该发行（`MissingFailureReallocationBehavior`，错误 278，或 `IncompleteFailureReallocation`，错误 280），因此 CLI 会在发送任何交易之前拒绝该命令。底层行为请参阅 [failure handling](/smart-contracts/genesis/end-behaviors#failure-handling-with-transmit-failure)。
{% /callout %}

达到软上限时不会拒绝存款。整个窗口期内会继续接受存款，全部基础代币分配额仍按比例分发，只退还超出的报价代币。因此无论存款超出多少，实际价格的上限都是 `softCap / allocation`。

{% callout type="note" %}
`--softCap` 必须大于零，且大于或等于 `--minimumQuoteTokenThreshold`。CLI 会在发送交易前检查这两项，因此配置错误会立即失败，而不是由程序返回 `InvalidSoftCap` 或 `SoftCapBelowThreshold`。
{% /callout %}

有关底层协议行为，包括按比例退款的计算方法以及软上限如何影响 Raydium graduation 定价，请参阅 [Launch Pool Soft Cap](/smart-contracts/genesis/launch-pool#launch-pool-soft-cap)。

## 存入 {% #deposit %}

`mplx genesis deposit` 命令在存款窗口期间将报价代币存入 Launch Pool bucket。如果使用 SOL 作为报价代币，请先包装。

```bash {% title="Deposit into launch pool" %}
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--amount <string>` | `-a` | 以基本单位表示的报价代币数量（例如 lamports） | 是 |
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket 的索引（默认：0） | 否 |

### 示例

1. 包装 SOL 并存入 10 SOL：
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## 提取 {% #withdraw %}

`mplx genesis withdraw` 命令从 Launch Pool bucket 提取报价代币。仅在存款期间可用。

```bash {% title="Withdraw from launch pool" %}
mplx genesis withdraw <GENESIS_ADDRESS> --amount 5000000000 --bucketIndex 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--amount <string>` | `-a` | 要提取的报价代币数量（基本单位） | 是 |
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket 的索引（默认：0） | 否 |

## 转换 {% #transition %}

`mplx genesis transition` 命令在存款期关闭后执行 end behavior，将收集的报价代币转到目标 bucket。

```bash {% title="Transition end behaviors" %}
mplx genesis transition <GENESIS_ADDRESS> --bucketIndex 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket 的索引 | 是 |

### 注意事项

- 必须在存款期结束后调用
- 执行用 `--endBehavior` 设置的 end behavior，每个 Launch Pool 都有
- 如果募集未达到 `--minimumQuoteTokenThreshold`，同一命令会将 bucket 的基础代币转到 `--failureReallocation` 目标

## 领取 {% #claim %}

`mplx genesis claim` 命令从 Launch Pool bucket 领取基础代币。用户按其存款比例获得代币。

```bash {% title="Claim from launch pool" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket 的索引（默认：0） | 否 |
| `--recipient <string>` | | 领取代币的接收地址（默认：签名者） | 否 |

### 示例

1. 领取到自己的钱包：
```bash {% title="Claim to self" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. 领取到另一个钱包：
```bash {% title="Claim to another wallet" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## 退款 {% #refund %}

`mplx genesis refund` 命令在存款窗口关闭后将报价代币退还给存款人。它没有金额标志——可退金额由程序计算。

```bash {% title="Refund a launch pool deposit" %}
mplx genesis refund <GENESIS_ADDRESS> --bucketIndex 0
```

仅在两种情况下可以退款，命令会报告适用的是哪一种：

| 情况 | 退款 | 对代币的影响 |
|------|------|--------------|
| 发行未达到 `--minimumQuoteTokenThreshold` | 全部存款 | 没有可领取的代币 |
| 发行超过 `--softCap` | 仅超过上限的部分 | 代币分配不受影响 |

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket 的索引（默认：0） | 否 |
| `--recipient <string>` | | 接受退款的存款人（默认：签名者） | 否 |

### 注意事项

- 只需付款人签名，因此可以用 `--recipient` 代另一个钱包执行退款。
- 退款不收取任何费用或罚金。
- 超额退款可以在 `mplx genesis claim` 之前或之后执行——顺序无关紧要。
- 每笔存款只能退款一次。
- 如果池达到了下限且未超过上限，命令会报告该池不可退款，而不会发送交易。

## 完整生命周期示例 {% #full-lifecycle-example %}

```bash {% title="Complete launch pool lifecycle" %}
# 1. Create the Genesis account
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9

# (copy GENESIS_ADDRESS from output)
GENESIS=<GENESIS_ADDRESS>

# 2. Timestamps
NOW=$(date +%s)
DEPOSIT_END=$((NOW + 86400))
CLAIM_START=$((DEPOSIT_END + 1))
CLAIM_END=$((NOW + 31536000))

# 3. Add an unlocked bucket to receive SOL
mplx genesis bucket add-unlocked $GENESIS \
  --recipient $(solana address) \
  --claimStart $CLAIM_START \
  --allocation 0

# (copy the Bucket Address from output)
UNLOCKED=<UNLOCKED_BUCKET_ADDRESS>

# 4. Add a launch pool bucket that routes 100% of its proceeds to the unlocked bucket.
#    Finalize needs the whole supply allocated, so this bucket takes all of it.
mplx genesis bucket add-launch-pool $GENESIS \
  --allocation 1000000000000000 \
  --depositStart $NOW \
  --depositEnd $DEPOSIT_END \
  --claimStart $CLAIM_START \
  --claimEnd $CLAIM_END \
  --endBehavior "$UNLOCKED:10000"

# 5. Finalize
mplx genesis finalize $GENESIS

# 6. Wrap SOL and deposit
mplx toolbox sol wrap 10
mplx genesis deposit $GENESIS --amount 10000000000 --bucketIndex 0

# 7. After deposit period, transition
mplx genesis transition $GENESIS --bucketIndex 0

# 8. Claim tokens
mplx genesis claim $GENESIS --bucketIndex 0

# 9. Revoke mint authority
mplx genesis revoke $GENESIS --revokeMint
```

## 常见错误 {% #common-errors %}

| 错误 | 原因 | 解决方法 |
|------|------|----------|
| Deposit period not active | 当前时间不在 `depositStart`–`depositEnd` 范围内 | 用 `genesis bucket fetch` 检查时间戳 |
| Claim period not active | 在 `claimStart` 之前领取 | 等到领取开始时间戳之后 |
| Withdrawal period ended | 在存款窗口关闭后尝试提取 | 只能在存款期间提取 |
| No wrapped SOL | 存入了未包装的原生 SOL | 先运行 `mplx toolbox sol wrap <amount>` |
| Below minimum deposit | 存款金额低于 `minimumDeposit` | 增加存款金额以达到最低要求 |
| Exceeds deposit limit | 用户的存款总额超过 `depositLimit` | 减少存款金额——您已达到单用户上限 |
| `Total supply must be fully allocated before finalize` | bucket 分配额之和小于 `totalSupply` | 将剩余供应量分配给 bucket，然后再次 finalize |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | 该地址是另一种账户 | 使用 unlocked bucket 的 `Bucket Address` |
| `--endBehavior destination <ADDRESS> belongs to Genesis account ...` | 目标 bucket 属于另一个发行 | 使用此 Genesis 账户的 bucket |
| Missing required flag `endBehavior` | 运行 `bucket add-launch-pool` 时没有 `--endBehavior` | 添加 `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"` |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | `--endBehavior` 各值之和不等于 10000 | 调整百分比，使合计恰好为 10000 |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | 某个 `--endBehavior` 或 `--failureReallocation` 值为 0、大于 10000 或不是整数 | 为每个目标使用 1 到 10000 的整数 |
| `--minimumQuoteTokenThreshold needs at least one --failureReallocation ...` | 设置了阈值但没有 `--failureReallocation` | 添加 `--failureReallocation "<UNLOCKED_BUCKET_ADDRESS>:10000"` |
| `--failureReallocation percentages must total exactly 10000 bps (got N)` | `--failureReallocation` 各值之和不等于 10000 | 调整百分比，使合计恰好为 10000 |
| End behavior not configured | 对没有 end behavior 的 bucket（在 `--endBehavior` 变为必需之前创建）运行 `transition` | transition 只执行带 end behavior 的 bucket |
| Deposit period not ended | 在存款关闭前运行 `transition` | 等到 `depositEnd` 时间戳之后 |
| `"softCap" must be greater than zero` | 传入了 `--softCap 0` | 如果不设上限，请完全省略该标志 |
| `"softCap" must be greater than or equal to "minimumQuoteTokenThreshold"` | 上限设得低于下限 | 提高 `--softCap` 或降低 `--minimumQuoteTokenThreshold` |
| Launch pool is not refundable | 对达到下限且未超过上限的池运行 `refund` | 退款仅适用于未达阈值或超过软上限 |
| Deposit already refunded | 对同一存款人运行了两次 `refund` | 每笔存款只能退款一次 |
| No deposit found | 对从未存款的钱包运行 `refund` 或 `claim` | 检查传给 `--recipient` 的地址 |

## 常见问题 {% #faq %}

**Launch Pool 中的代币如何分发？**
代币按比例分发。如果您存入了池中报价代币总额的 10%，您将获得该 bucket 基础代币分配额的 10%。

**存入后可以提取吗？**
可以，但仅限存款期间。存款窗口关闭后无法再提取。

**什么是 end behavior？**
End behavior 在存款期结束后将 Launch Pool 收集的报价代币转发到目标 bucket（通常是 unlocked bucket）。`--endBehavior` 是必需的，其百分比合计必须为 10000 bps。必须调用 `genesis transition` 来执行它们。

**什么是 claim schedule？**
Claim schedule 为代币领取添加归属机制。代币不是一次性全部到账，而是根据配置的 `period`、`cliffTime` 和 `cliffAmountBps` 逐步释放。

**如果未达到 minimumQuoteTokenThreshold 会怎样？**
如果存款总额未达到阈值，该 bucket 不会成功，存款人用 `mplx genesis refund` 取回全部存款。运行 `mplx genesis transition` 可将 bucket 的基础代币转到 `--failureReallocation` 目标。

**softCap 标志有什么作用？**
`--softCap` 限制 Launch Pool 保留的报价代币数量。超过上限的存款仍会被接受，发行仍然成功，但超出部分会通过 `mplx genesis refund` 按比例退还。代币分配不受影响。

**softCap 和 minimumQuoteTokenThreshold 有什么区别？**
`--softCap` 是上限，永远不会导致发行失败。`--minimumQuoteTokenThreshold` 是下限——如果存款低于它，发行失败，存款人可以全额退款。`--minimumQuoteTokenThreshold` 需要合计 10000 bps 的 `--failureReallocation` 值。两者可以一起使用，且 `--softCap` 必须大于或等于 `--minimumQuoteTokenThreshold`。

**failureReallocation 标志有什么作用？**
`--failureReallocation` 指定当募集未达到 `--minimumQuoteTokenThreshold` 时接收 Launch Pool 基础代币的 bucket。使用 `--minimumQuoteTokenThreshold` 时它是必需的，且百分比合计必须为 10000 bps，否则 Genesis 程序会拒绝 finalize 该发行。

**什么时候可以使用 refund 命令？**
仅在存款窗口关闭之后，且发行未达到最低报价代币阈值或超过软上限时。其他情况下该命令会报告该池不可退款。

**可以将 end behavior 拆分到多个目标吗？**
可以。用不同的目标地址和百分比（以基点计）多次指定 `--endBehavior`。百分比合计必须恰好为 10000。

## 术语表 {% #glossary %}

| 术语 | 定义 |
|------|------|
| **Launch Pool** | 按存款份额比例分发代币的 bucket 类型 |
| **End Behavior** | 存款关闭后将收集的报价代币转发到目标 bucket 的规则 |
| **Transition** | 执行 end behavior 的命令——必须在存款期后显式调用 |
| **Claim Schedule** | 控制代币随时间逐步释放的归属配置 |
| **Deposit Penalty** | 对存款收取的费用，以基点配置，可带基于时间的斜率 |
| **Withdraw Penalty** | 对存款期间提取收取的费用 |
| **Bonus Schedule** | 为早期或特定时间的存款提供的额外代币分配 |
| **Allowlist** | 基于默克尔树的访问控制，限制谁可以存款 |
| **Soft Cap** | Launch Pool 保留报价代币的上限；超出部分按比例退还 |
| **Minimum Quote Token Threshold** | 下限，低于它 Launch Pool 失败并开放全额退款 |
| **Failure Reallocation** | 将失败的 Launch Pool 的基础代币发送到目标 bucket 的规则；使用最低阈值时必需 |
| **Oversubscription** | 存款总额超过配置的软上限的状态 |
| **Refund** | 存款的退还：未达下限时全额退还，超过上限时仅退超出部分 |
| **Basis Points (bps)** | 百分之一的百分之一——10000 bps = 100%，100 bps = 1% |
