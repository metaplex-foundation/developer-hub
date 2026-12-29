---
title: 管理
metaTitle: 管理 | Metaplex CLI
description: 使用 Metaplex CLI 为 Genesis 账户执行 finalize、查询、管理 unlocked bucket、设置销售 bucket 的 behavior 以及撤销权限。
keywords:
  - genesis finalize
  - genesis fetch
  - genesis revoke
  - unlocked bucket
  - genesis bucket set-behaviors
  - mint authority
about:
  - Genesis account management
  - unlocked buckets
  - finalization
  - authority revocation
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Add unlocked buckets for team or treasury allocations using bucket add-unlocked
  - Fix launch pool or presale end behaviors if needed using bucket set-behaviors
  - Finalize the Genesis configuration to lock it and activate the launch
  - Fetch Genesis account and bucket details to verify state
  - Claim tokens or forwarded SOL from unlocked buckets
  - Revoke mint and freeze authorities after the launch
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: finalize 做什么？
    a: finalize 永久锁定 Genesis 配置。finalize 之后无法再添加 bucket，发行进入激活状态。
  - q: 可以撤销 finalize 吗？
    a: 不可以。finalize 不可逆。运行 genesis finalize 前请仔细检查所有 bucket 配置。
  - q: unlocked bucket 有什么用？
    a: unlocked bucket 让指定接收者领取代币或通过 end behavior 转发来的 SOL。通常用于团队或金库分配。
  - q: 撤销 mint 权限意味着什么？
    a: 撤销 mint 权限可确保再也无法铸造新代币，从而永久固定总供应量。
---

{% callout title="本页内容" %}
Genesis 账户管理命令：
- 添加 unlocked（金库）bucket
- 设置 Launch Pool 和 Presale bucket 的 end behavior
- finalize 配置
- 获取账户和 bucket 状态
- 从 unlocked bucket 领取
- 撤销 mint/冻结权限
{% /callout %}

## 摘要 {% #summary %}

这些命令用于管理 Genesis 账户——添加 unlocked bucket、finalize 配置、获取状态、从 unlocked bucket 领取、获取 bucket 详情以及撤销权限。

- **Unlocked bucket**：指定接收者直接领取代币或转发来的报价代币
- **设置 behavior**：在 finalize 之前修正 Launch Pool 或 Presale 发送代币的目标
- **Finalize**：激活发行的不可逆锁定
- **获取**：查看 Genesis 账户和单个 bucket 的状态
- **撤销权限**：永久移除 mint 权限和/或冻结权限

{% callout type="note" %}
本页涵盖账户管理。Launch Pool 和 Presale 的配置、存款和提取在各自的 CLI 页面中介绍。
{% /callout %}

**跳转至：** [Unlocked Bucket](#add-unlocked-bucket) · [设置 Behavior](#set-bucket-behaviors) · [Finalize](#finalize) · [获取](#fetch) · [获取 Bucket](#fetch-bucket) · [领取 Unlocked](#claim-unlocked) · [撤销权限](#revoke) · [常见错误](#common-errors) · [常见问题](#faq)

## 添加 Unlocked Bucket {% #add-unlocked-bucket %}

`mplx genesis bucket add-unlocked` 命令添加一个 unlocked bucket。unlocked bucket 让指定接收者领取代币或通过 end behavior 转发来的 SOL。

```bash {% title="Add an unlocked bucket" %}
mplx genesis bucket add-unlocked <GENESIS_ADDRESS> \
  --recipient <RECIPIENT_WALLET_ADDRESS> \
  --claimStart 1704153601 \
  --allocation 0
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--recipient <string>` | | 可从此 bucket 领取的钱包地址 | 是 |
| `--claimStart <string>` | | 领取开始的 Unix 时间戳 | 是 |
| `--claimEnd <string>` | | 领取关闭的 Unix 时间戳（默认为很远的将来） | 否 |
| `--allocation <string>` | `-a` | 以基本单位表示的基础代币分配额（默认：0） | 否 |
| `--bucketIndex <integer>` | `-b` | Bucket 索引 | 否 |

### 注意事项

- `--allocation 0` 表示此 bucket 不持有基础代币——它只通过 end behavior 接收报价代币
- 通常用作 Launch Pool 和 Presale end behavior（`--endBehavior`）的目标，以便团队/金库领取募集到的 SOL，也用作 Launch Pool 的 `--failureReallocation` 目标

## 设置 Bucket Behavior {% #set-bucket-behaviors %}

`mplx genesis bucket set-behaviors` 命令为现有的 Launch Pool 或 Presale bucket 设置 end behavior。在 finalize 之前用它修复未设置或指向错误 bucket 的 behavior。它会替换 bucket 上的所有 behavior，因此请传入您想保留的每个目标。

```bash {% title="Set bucket behaviors" %}
mplx genesis bucket set-behaviors <GENESIS_ADDRESS> \
  --bucket <SALE_BUCKET_ADDRESS> \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

### 选项

| 标志 | 描述 | 必需 |
|------|------|------|
| `--bucket <string>` | Launch Pool 或 Presale bucket 的地址 | 是 |
| `--endBehavior <string>` | 募集的报价代币的去向：`<destinationBucketAddress>:<percentageBps>`。可重复指定。百分比合计必须为 `10000` | 是 |
| `--failureReallocation <string>` | 募集失败时基础代币的去向，格式相同。可重复指定。合计必须为 `10000` | 当 bucket 设有最低报价代币阈值时 |

### 注意事项

- 该命令从链上读取 bucket 类型及其阈值。
- 在发送任何内容之前会检查目标：`--endBehavior` 接受此 Genesis 账户的 unlocked bucket 或 Raydium bucket，`--failureReallocation` 接受 unlocked bucket。尚不存在的 bucket 只会打印警告。
- 它不适用于已 finalize 的 Genesis 账户。

## Finalize {% #finalize %}

`mplx genesis finalize` 命令锁定 Genesis 配置。finalize 之后无法再添加 bucket。

```bash {% title="Finalize Genesis" %}
mplx genesis finalize <GENESIS_ADDRESS>
```

没有其他标志。此操作不可逆——运行此命令前请仔细检查所有 bucket 配置。

{% callout type="warning" %}
如果 bucket 分配额之和不等于总供应量、任何 Launch Pool 或 Presale 没有恰好分配其募集报价代币的 `10000` bps（错误 277）、设有最低报价代币阈值的 bucket 缺少合计 `10000` bps 的 failure reallocation（错误 278 和 280），或某个 behavior 指向缺失或不合适的 bucket（错误 269），finalize 就会失败。这种情况下 Genesis 账户保持未 finalize 状态。请参阅[在 finalize 之前修复不完整的 end behavior](/dev-tools/cli/genesis#fixing-incomplete-end-behaviors-before-finalize)。
{% /callout %}

## 获取 {% #fetch %}

`mplx genesis fetch` 命令获取 Genesis 账户详情，包括 bucket 数量、总供应量、finalize 状态以及基础/报价 mint。

```bash {% title="Fetch Genesis account" %}
mplx genesis fetch <GENESIS_ADDRESS>
```

没有其他标志。

## 获取 Bucket {% #fetch-bucket %}

`mplx genesis bucket fetch` 命令获取特定 bucket 的详情。

```bash {% title="Fetch bucket details (auto-detect type)" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

未指定 `--type` 时，该命令会在给定索引处尝试所有已知类型，从而自动检测 bucket 类型。

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--bucketIndex <integer>` | `-b` | 要获取的 bucket 索引（默认：0） | 否 |
| `--type <launch-pool\|presale\|unlocked\|bonding-curve>` | `-t` | Bucket 类型（未指定时自动检测） | 否 |

### 示例

1. 自动检测 bucket 类型：
```bash {% title="Auto-detect" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

2. 获取特定的 bucket 索引：
```bash {% title="Fetch bucket at index 1" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> -b 1
```

3. 获取 Presale bucket：
```bash {% title="Fetch presale" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type presale -b 0
```

4. 获取 bonding curve bucket：
```bash {% title="Fetch bonding curve" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type bonding-curve
```

5. 获取 unlocked bucket：
```bash {% title="Fetch unlocked" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type unlocked -b 1
```

## 领取 Unlocked {% #claim-unlocked %}

`mplx genesis claim-unlocked` 命令从 unlocked bucket 领取代币或 SOL。通常由团队/金库钱包用于领取通过 end behavior 转发来的报价代币。

```bash {% title="Claim from unlocked bucket" %}
mplx genesis claim-unlocked <GENESIS_ADDRESS> --bucketIndex 1
```

### 选项

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--bucketIndex <integer>` | `-b` | unlocked bucket 的索引（默认：0） | 否 |
| `--recipient <string>` | | 领取代币的接收地址（默认：签名者） | 否 |

## 撤销权限 {% #revoke %}

`mplx genesis revoke` 命令撤销代币的 mint 权限和/或冻结权限。必须至少指定一个标志。

```bash {% title="Revoke mint authority" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

### 选项

| 标志 | 描述 |
|------|------|
| `--revokeMint` | 撤销 mint 权限（无法再铸造代币） |
| `--revokeFreeze` | 撤销冻结权限（代币无法被冻结） |

### 示例

1. 仅撤销 mint 权限：
```bash {% title="Revoke mint" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

2. 同时撤销两项权限：
```bash {% title="Revoke both" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint --revokeFreeze
```

### 注意事项

- 撤销 mint 权限可确保再也无法铸造新代币
- 这些操作不可逆

## 常见错误 {% #common-errors %}

| 错误 | 原因 | 解决方法 |
|------|------|----------|
| Genesis already finalized | 在 `finalize` 之后尝试添加 bucket | finalize 不可逆——请创建新的 Genesis 账户 |
| `is not a launch pool or presale bucket` | 向 `set-behaviors` 传入了其他类型的 bucket | 传入 Launch Pool 或 Presale bucket 的地址 |
| `Behaviors cannot be changed on a finalized Genesis account` | 在 finalize 之后运行 `set-behaviors` | behavior 已锁定。如果有误，请创建新的 Genesis 账户 |
| Genesis not finalized | 在 finalize 之前尝试存款或领取 | 先运行 `genesis finalize` |
| Not the designated recipient | 用错误的钱包从 unlocked bucket 领取 | 使用创建 bucket 时通过 `--recipient` 指定的钱包 |
| No flags specified | 运行 `revoke` 时没有 `--revokeMint` 或 `--revokeFreeze` | 至少指定一个：`--revokeMint` 和/或 `--revokeFreeze` |
| Authority already revoked | 撤销已经撤销过的权限 | 无需操作——该权限已永久移除 |
| Claim period not active | 在 `claimStart` 之前从 unlocked bucket 领取 | 等到领取开始时间戳之后 |
| Invalid bucket type | 在 `bucket fetch` 中使用了错误的 `--type` 标志 | 使用 `launch-pool`、`presale`、`unlocked` 或 `bonding-curve`——或省略 `--type` 以自动检测 |

## 常见问题 {% #faq %}

**finalize 做什么？**
finalize 永久锁定 Genesis 配置。finalize 之后无法再添加 bucket，发行进入激活状态。配置的存款窗口开放后即可开始存款。

**可以撤销 finalize 吗？**
不可以。finalize 不可逆。运行 `genesis finalize` 前请仔细检查所有 bucket 配置。

**unlocked bucket 有什么用？**
unlocked bucket 让指定接收者领取代币或通过 end behavior 转发来的 SOL。常见用途：团队分配、金库、营销预算，或接收 Launch Pool end behavior 募集到的 SOL。

**撤销 mint 权限意味着什么？**
撤销 mint 权限可确保再也无法铸造新代币，从而永久固定总供应量。这是给代币持有者的信任信号。

**是否也应该撤销冻结权限？**
撤销冻结权限意味着用户钱包中的代币永远无法被冻结。是否撤销取决于项目需求——大多数公平发行会同时撤销两项权限。

**可以在不做任何修改的情况下查看发行状态吗？**
可以。随时使用 `genesis fetch` 和 `genesis bucket fetch` 查看 Genesis 账户和各个 bucket 的完整状态。

## 术语表 {% #glossary %}

| 术语 | 定义 |
|------|------|
| **Unlocked Bucket** | 用于团队/金库的 bucket 类型——指定接收者可直接领取代币或转发来的报价代币 |
| **Finalize** | 锁定 Genesis 配置并激活发行的不可逆操作 |
| **Mint Authority** | 创建新代币的权利——撤销后供应量永久固定 |
| **Freeze Authority** | 冻结用户钱包中代币的权利——撤销后无法再进行任何冻结 |
| **Recipient** | 被指定从 unlocked bucket 领取的钱包地址 |
| **Bucket Index** | Genesis 账户内同类型 bucket 的数字标识 |
