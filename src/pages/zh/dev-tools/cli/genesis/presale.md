---
title: Presale
metaTitle: Presale | Metaplex CLI
description: 使用 Metaplex CLI 创建 Presale bucket、存款并从 Genesis Presale 领取代币。
keywords:
  - genesis presale
  - fixed-price token sale
  - presale bucket
  - mplx genesis presale
  - token presale CLI
about:
  - presale bucket
  - fixed-price token distribution
  - presale deposit and claim
  - Genesis CLI
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Add an unlocked bucket to receive the raised quote tokens
  - Add a presale bucket with allocation, quoteCap, time windows, and end behaviors totalling 10000 bps using bucket add-presale
  - Finalize the Genesis account to activate the launch
  - Wrap SOL and deposit quote tokens during the deposit window
  - Claim base tokens at the fixed price after the claim period opens
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: Presale 价格如何确定？
    a: 价格由 quoteCap 除以分配额（allocation）计算。例如，quoteCap 为 100 SOL、分配额为 1,000,000 枚代币时，每枚代币 0.0001 SOL。
  - q: 如果 Presale 没有募满会怎样？
    a: 已存款的用户仍以固定价格获得代币。未售出的代币留在 bucket 中。
  - q: 可以为 Presale 设置存款限额吗？
    a: 可以。用 minimumDeposit 设置单笔交易最低额，用 depositLimit 设置单用户最高额。
  - q: 如何计算从 Presale 获得的代币数量？
    a: 您的代币 = (您的存款 / quoteCap) * allocation。如果向上限 100 SOL、分配额 100 万枚代币的 Presale 存入 1 SOL，您将获得 10,000 枚代币。
  - q: 为什么 bucket add-presale 需要 endBehavior？
    a: 如果某个发行的 Presale bucket 没有将其募集报价代币恰好 10000 bps 分配到其他 bucket，Genesis 程序会拒绝 finalize（IncompleteQuoteRouting，错误 277）。因此 CLI 要求提供 endBehavior，并在发送任何交易之前检查合计值。
---

{% callout title="您将执行的操作" %}
从 CLI 运行完整的 Presale 生命周期：
- 添加带固定价格代币分配额的 Presale bucket
- 在销售窗口期间存入报价代币
- 按预先确定的价格领取基础代币
{% /callout %}

## 摘要 {% #summary %}

Presale 以 `quoteCap / allocation` 决定的固定价格销售代币。本页涵盖完整的 Presale 生命周期——从创建 bucket 到领取代币。

- **分发方式**：固定价格——`quoteCap / allocation` 决定每枚代币的价格
- **命令**：`bucket add-presale`、`bucket set-behaviors`、`presale deposit`、`presale claim`
- **必需的分配设置**：`--endBehavior` 必须将募集报价代币的 100%（10000 bps）发送到其他 bucket，否则 Genesis 程序会拒绝 finalize
- **价格示例**：报价上限 100 SOL / 1,000,000 枚代币 = 每枚代币 0.0001 SOL
- **报价代币**：默认为 Wrapped SOL——存入前请先包装 SOL

{% callout type="note" %}
本页仅涵盖 Presale bucket。Launch Pool 和 unlocked bucket、Genesis 账户创建以及 finalize 在各自的 CLI 页面中介绍。
{% /callout %}

**跳转至：** [添加 Bucket](#add-presale-bucket) · [存入](#deposit) · [领取](#claim) · [完整生命周期](#full-lifecycle-example) · [常见错误](#common-errors) · [常见问题](#faq)

## 添加 Presale Bucket {% #add-presale-bucket %}

`mplx genesis bucket add-presale` 命令向 Genesis 账户添加一个 Presale bucket，并同时设置分配其募集报价代币的 [end behavior](/smart-contracts/genesis/end-behaviors)。

```bash {% title="Add a presale bucket" %}
mplx genesis bucket add-presale <GENESIS_ADDRESS> \
  --allocation 1000000000000000 \
  --quoteCap 100000000000 \
  --bucketIndex 0 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

{% callout type="warning" %}
`--endBehavior` 是必需的，且百分比合计必须恰好为 `10000` bps。如果某个发行的 Presale 分配的募集报价代币少于或多于 100%，Genesis 程序会拒绝 finalize（`IncompleteQuoteRouting`，错误 277）。

目标通常是 [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket)。在发送任何内容之前，CLI 会读取每个目标：

- 已存在的账户必须是此 Genesis 账户的 bucket：`--endBehavior` 为 unlocked 或 Raydium bucket。否则命令失败。
- 尚不存在的目标只会打印警告，因此您可以之后再添加该 bucket。在它存在之前 finalize 会失败。

如果 Presale 已创建但设置其 behavior 失败，命令会打印一条警告，其中包含用于重试的 [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 命令。
{% /callout %}

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--allocation <string>` | `-a` | 以基本单位表示的基础代币分配额 | 是 |
| `--quoteCap <string>` | | 接受的报价代币总额——决定价格 | 是 |
| `--bucketIndex <integer>` | `-b` | Bucket 索引 | 是 |
| `--depositStart <string>` | | 存款开始的 Unix 时间戳 | 是 |
| `--depositEnd <string>` | | 存款关闭的 Unix 时间戳 | 是 |
| `--claimStart <string>` | | 领取开始的 Unix 时间戳 | 是 |
| `--endBehavior <string>` | | 募集的报价代币的去向。格式：`<destinationBucketAddress>:<percentageBps>`，其中 `10000` = 100%。每个值必须是 1 到 10000 的整数。可多次指定；合计必须为 `10000` | 是 |
| `--claimEnd <string>` | | 领取关闭的 Unix 时间戳（默认为很远的将来） | 否 |
| `--minimumDeposit <string>` | | 每笔交易的最低存款（报价代币基本单位） | 否 |
| `--depositLimit <string>` | | 每个用户的最高存款（报价代币基本单位） | 否 |

### 示例

1. 将全部 Presale 募集款发送到一个 unlocked bucket：
```bash {% title="Single destination" %}
mplx genesis bucket add-presale <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --quoteCap 1000000000 \
  --bucketIndex 0 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

2. 将 Presale 募集款按 80/20 分到两个 bucket：
```bash {% title="Split destinations" %}
mplx genesis bucket add-presale <GENESIS_ADDRESS> \
  --allocation 1000000000000000 \
  --quoteCap 5000000000 \
  --bucketIndex 0 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<TREASURY_BUCKET_ADDRESS>:8000" \
  --endBehavior "<TEAM_BUCKET_ADDRESS>:2000"
```

### Presale 上的 end behavior {% #end-behaviors-on-a-presale %}

`--endBehavior` 记录募集的报价代币的去向，但 `mplx genesis transition` 不会为 Presale 转移它们。该命令只处理 Launch Pool bucket。存款窗口关闭后，请按照 [Triggering End Behaviors](/smart-contracts/genesis/presale#triggering-end-behaviors) 中的说明运行 Genesis SDK 的 `triggerBehaviorsV2`。在此之前，报价代币一直留在 Presale bucket 中。

### 定价

价格计算方式：
```text {% title="Price formula" %}
price per token = quoteCap / allocation
```

**示例**：报价上限 100 SOL（`100000000000` lamports） / 1,000,000 枚代币（`1000000000000000` 基本单位） = 每枚代币 0.0001 SOL

## 存入 {% #deposit %}

`mplx genesis presale deposit` 命令在存款窗口期间将报价代币存入 Presale bucket。

```bash {% title="Deposit into presale" %}
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--amount <string>` | `-a` | 以基本单位表示的报价代币数量（例如 lamports） | 是 |
| `--bucketIndex <integer>` | `-b` | Presale bucket 的索引（默认：0） | 否 |

### 示例

1. 包装 SOL 并存入 10 SOL：
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## 领取 {% #claim %}

`mplx genesis presale claim` 命令在领取期开始后从 Presale bucket 领取基础代币。

代币分配数量计算方式：
```text {% title="Claim formula" %}
userTokens = (userDeposit / quoteCap) * allocation
```

```bash {% title="Claim from presale" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Presale bucket 的索引（默认：0） | 否 |
| `--recipient <string>` | | 领取代币的接收地址（默认：签名者） | 否 |

### 示例

1. 领取到自己的钱包：
```bash {% title="Claim to self" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. 领取到另一个钱包：
```bash {% title="Claim to another wallet" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## 完整生命周期示例 {% #full-lifecycle-example %}

```bash {% title="Complete presale lifecycle" %}
# 1. Create the token
mplx genesis create \
  --name "Example Token" \
  --symbol "EXM" \
  --totalSupply 1000000000000000 \
  --decimals 9

GENESIS=<GENESIS_ADDRESS>

# 2. Timestamps
NOW=$(date +%s)
DEPOSIT_END=$((NOW + 86400))
CLAIM_START=$((DEPOSIT_END + 1))
CLAIM_END=$((NOW + 31536000))

# 3. Add unlocked bucket for team to receive SOL
mplx genesis bucket add-unlocked $GENESIS \
  --recipient $(solana address) \
  --claimStart $CLAIM_START \
  --allocation 0

# (copy the Bucket Address from output)
UNLOCKED=<UNLOCKED_BUCKET_ADDRESS>

# 4. Add presale bucket: 1M tokens at 100 SOL cap, 100% of proceeds to the unlocked bucket
mplx genesis bucket add-presale $GENESIS \
  --allocation 1000000000000000 \
  --quoteCap 100000000000 \
  --bucketIndex 0 \
  --depositStart $NOW \
  --depositEnd $DEPOSIT_END \
  --claimStart $CLAIM_START \
  --claimEnd $CLAIM_END \
  --endBehavior "$UNLOCKED:10000"

# 5. Finalize
mplx genesis finalize $GENESIS

# 6. Verify
mplx genesis fetch $GENESIS
mplx genesis bucket fetch $GENESIS --bucketIndex 0 --type presale

# 7. Wrap SOL and deposit
mplx toolbox sol wrap 1
mplx genesis presale deposit $GENESIS --amount 1000000000 --bucketIndex 0

# 8. After deposit period, claim
mplx genesis presale claim $GENESIS --bucketIndex 0
```

## 常见错误 {% #common-errors %}

| 错误 | 原因 | 解决方法 |
|------|------|----------|
| Deposit period not active | 当前时间不在 `depositStart`–`depositEnd` 范围内 | 用 `genesis bucket fetch --type presale` 检查时间戳 |
| Claim period not active | 在 `claimStart` 之前领取 | 等到领取开始时间戳之后 |
| Presale full | 存款总额已达到 `quoteCap` | Presale 已募满——不再接受存款 |
| No wrapped SOL | 存入了未包装的原生 SOL | 先运行 `mplx toolbox sol wrap <amount>` |
| Below minimum deposit | 存款金额低于 `minimumDeposit` | 增加存款金额以达到最低要求 |
| Exceeds deposit limit | 用户的存款总额超过 `depositLimit` | 减少存款金额——您已达到单用户上限 |
| `Total supply must be fully allocated before finalize` | bucket 分配额之和小于 `totalSupply` | 将剩余供应量分配给 bucket，然后再次 finalize |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | 该地址是另一种账户 | 使用 unlocked bucket 的 `Bucket Address` |
| Missing required flag `endBehavior` | 运行 `bucket add-presale` 时没有 `--endBehavior` | 添加 `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"` |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | `--endBehavior` 各值之和不等于 10000 | 调整百分比，使合计恰好为 10000 |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | 某个 `--endBehavior` 值为 0、大于 10000 或不是整数 | 为每个目标使用 1 到 10000 的整数 |
| Nothing to claim | 用户在此 Presale bucket 中没有存款 | 确认 `--bucketIndex` 正确，且您在窗口期内存过款 |

## 常见问题 {% #faq %}

**Presale 价格如何确定？**
价格按 `quoteCap / allocation` 计算。例如，报价上限为 100 SOL、分配额为 1,000,000 枚代币时，每枚代币 0.0001 SOL。

**如果 Presale 没有募满会怎样？**
已存款的用户仍以固定价格获得代币。未售出的代币留在 bucket 中。

**可以为 Presale 设置存款限额吗？**
可以。用 `--minimumDeposit` 设置单笔交易最低额，用 `--depositLimit` 设置单用户最高额。

**如何计算从 Presale 获得的代币数量？**
您的代币 = `(您的存款 / quoteCap) * allocation`。如果向上限 100 SOL、分配额 100 万枚代币的 Presale 存入 1 SOL，您将获得 10,000 枚代币。

**Presale 和 Launch Pool 有什么区别？**
Presale 有由 `quoteCap / allocation` 设定的固定价格。Launch Pool 的价格是动态的——代币按每个用户在存款总额中的份额按比例分发。

**为什么 bucket add-presale 需要 endBehavior？**
如果某个发行的 Presale bucket 没有将其募集报价代币恰好 10000 bps 分配到其他 bucket，Genesis 程序会拒绝 finalize（`IncompleteQuoteRouting`，错误 277）。因此 CLI 要求提供 `--endBehavior`，并在发送任何交易之前检查合计值。

## 术语表 {% #glossary %}

| 术语 | 定义 |
|------|------|
| **Presale** | 以 `quoteCap / allocation` 决定的固定价格销售代币的 bucket 类型 |
| **Quote Cap** | Presale 接受的报价代币总额上限——与 allocation 一起决定代币价格 |
| **Allocation** | 此 Presale bucket 中可用的基础代币数量（基本单位） |
| **Deposit Limit** | 单个用户可存入的最高报价代币数量 |
| **Minimum Deposit** | 每笔存款交易的最低报价代币数量 |
| **End Behavior** | 将 Presale 募集报价代币的一部分转发到目标 bucket 的规则；各份额合计必须为 10000 bps |
| **Fixed Price** | 每枚代币的价格，按 `quoteCap / allocation` 计算——不随需求变化 |
