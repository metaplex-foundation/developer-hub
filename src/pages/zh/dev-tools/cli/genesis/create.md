---
title: 创建 Genesis 账户
metaTitle: 创建 Genesis 账户 | Metaplex CLI
description: 使用 Metaplex CLI 创建新的 Genesis 账户和代币 mint。
keywords:
  - genesis create
  - create token launch
  - mplx genesis create
  - token mint CLI
  - Solana token creation
about:
  - Genesis account creation
  - token mint setup
  - Metaplex CLI
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-30-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Run mplx genesis create with name, symbol, totalSupply, and decimals
  - Optionally provide a metadata URI and custom quote mint
  - Save the Genesis Account address from the output for subsequent commands
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: mplx genesis create 做什么？
    a: 它在 Solana 上创建一个新的 Genesis 账户 PDA 和代币 mint。这是任何 Genesis 代币发行的第一步。
  - q: 如何以基本单位计算 totalSupply？
    a: 将期望的代币数量乘以 10 的 decimals 次方。对于 9 位小数的 100 万枚代币，totalSupply = 1000000 * 10^9 = 1000000000000000。
---

{% callout title="您将执行的操作" %}
创建 Genesis 账户和代币 mint——任何代币发行的第一步：
- 初始化管理整个发行的 Genesis PDA
- 创建新的代币 mint（或关联现有的 mint）
- 配置代币名称、符号、小数位数和供应量
{% /callout %}

## 摘要 {% #summary %}

`mplx genesis create` 命令创建一个新的 Genesis 账户和代币 mint。这是任何代币发行的第一步。

- **创建内容**：一个 Genesis 账户 PDA 和一个代币 mint
- **必需标志**：`--name`、`--symbol`、`--totalSupply`
- **默认小数位数**：9（1 枚代币 = 1,000,000,000 基本单位）

{% callout type="note" %}
本页仅涵盖 Genesis 账户的创建。bucket 配置、存款和领取在各自的 CLI 页面中介绍。
{% /callout %}

**跳转至：** [基本用法](#basic-usage) · [选项](#options) · [示例](#examples) · [输出](#output) · [常见错误](#common-errors) · [常见问题](#faq)

## 基本用法 {% #basic-usage %}

```bash {% title="Create a Genesis account" %}
mplx genesis create --name "My Token" --symbol "MTK" --totalSupply 1000000000000000 --decimals 9
```

或使用交互式向导进行引导设置：

```bash {% title="Wizard mode" %}
mplx genesis create --wizard
```

{% callout type="note" %}
当您对 "Register on the Metaplex platform? (creates a public launch page)" 回答 **No** 时，向导会自行在链上创建发行，并遵循以下规则：

- 当存在 Launch Pool 或 Presale bucket 但没有 unlocked bucket 时，它不接受 **Done**。
- 随后它运行 **Route Sale Proceeds** 步骤。对每个 Launch Pool 和 Presale bucket，它会询问由哪个 unlocked bucket 接收 100% 的募集报价代币。对设有最低报价代币阈值的 Launch Pool，它还会询问募集失败时由哪个 unlocked bucket 接收 100% 的基础代币。
- 如果设置某个 bucket 的 behavior 失败，向导会打印该 bucket 的 [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 命令，并跳过 finalize。
- 如果 Launch Pool 已创建但其可选设置（最低存款、存款上限、阈值或软上限）失败，向导会列出缺失的设置，并将 finalize 提示的默认值设为 No。CLI 无法将这些设置添加到现有 bucket。
- finalize 还要求各 bucket 的分配额之和等于总供应量。

要将募集款分配给多个 bucket，请在 [`bucket add-launch-pool`](/dev-tools/cli/genesis/launch-pool)、[`bucket add-presale`](/dev-tools/cli/genesis/presale) 或 `bucket set-behaviors` 上使用可重复的 `--endBehavior` 和 `--failureReallocation` 标志。
{% /callout %}

## 选项 {% #options %}

| 标志 | 简写 | 描述 | 必需 |
|------|------|------|------|
| `--name <string>` | `-n` | 代币名称 | 是 |
| `--symbol <string>` | `-s` | 代币符号 | 是 |
| `--totalSupply <string>` | | 以基本单位表示的总供应量 | 是 |
| `--uri <string>` | `-u` | 代币元数据 JSON 的 URI | 否 |
| `--decimals <integer>` | `-d` | 小数位数（默认：9） | 否 |
| `--quoteMint <string>` | | 报价代币 mint 地址（默认：Wrapped SOL） | 否 |
| `--fundingMode <new-mint\|transfer>` | | 创建新 mint 或使用现有 mint（默认：`new-mint`） | 否 |
| `--baseMint <string>` | | 基础代币 mint 地址（当 `fundingMode` 为 `transfer` 时必需） | 条件性 |
| `--wizard` | | 交互式引导设置向导 | 否 |
| `--genesisIndex <integer>` | | 同一 mint 上多次发行时的 Genesis 索引（默认：0） | 否 |
| `--apiUrl <string>` | | Genesis API 基础 URL（默认：`https://api.metaplex.com`） | 否 |

## 示例 {% #examples %}

1. 创建 9 位小数、总供应量 100 万枚的代币：
```bash {% title="Basic creation" %}
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9
```

2. 创建带元数据 URI 的代币：
```bash {% title="With metadata URI" %}
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9 \
  --uri "https://example.com/metadata.json"
```

3. 使用现有的代币 mint：
```bash {% title="Existing mint" %}
mplx genesis create \
  --name "Existing Token" \
  --symbol "EXT" \
  --totalSupply 1000000000000000 \
  --fundingMode transfer \
  --baseMint <EXISTING_MINT_ADDRESS>
```

## 输出 {% #output %}

```text {% title="Expected output" %}
--------------------------------
  Genesis Account: <genesis_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

请保存 `Genesis Account` 地址——后续每个命令都会用到它。

## 常见错误 {% #common-errors %}

| 错误 | 原因 | 解决方法 |
|------|------|----------|
| Missing required flag | 未提供 `--name`、`--symbol` 或 `--totalSupply` | 添加全部三个必需标志，或使用 `--wizard` 进行引导设置 |
| Invalid totalSupply | 值不是数字或为零 | 提供以基本单位表示的正整数 |
| baseMint required | 使用 `--fundingMode transfer` 但没有 `--baseMint` | 使用 transfer 模式时添加 `--baseMint <address>` |
| Insufficient SOL | SOL 不足以支付交易费用 | 为钱包充值 SOL 以支付费用 |

## 注意事项 {% #notes %}

- `totalSupply` 以基本单位表示。9 位小数时，`1000000000000000` = 1,000,000 枚代币
- 默认报价代币是 Wrapped SOL。使用 `--quoteMint` 指定其他 SPL 代币
- 使用 `--fundingMode transfer` 时，还必须通过 `--baseMint` 提供现有的代币 mint 地址
- 如果需要为同一代币 mint 创建多个 Genesis 发行，请使用 `--genesisIndex`

## 常见问题 {% #faq %}

**mplx genesis create 做什么？**
它在 Solana 上创建一个新的 Genesis 账户 PDA 和代币 mint。这是任何 Genesis 代币发行的第一步——后续所有命令都引用这一步得到的 Genesis 地址。

**如何以基本单位计算 totalSupply？**
将期望的代币数量乘以 10 的 decimals 次方。对于 9 位小数的 100 万枚代币：`1,000,000 × 10^9 = 1,000,000,000,000,000`。

**可以使用现有的代币 mint 而不是创建新的吗？**
可以。设置 `--fundingMode transfer`，并通过 `--baseMint` 提供现有 mint 地址。现有 mint 的权限必须可以转移给 Genesis 账户。

**genesisIndex 有什么用？**
它允许对同一代币 mint 进行多次 Genesis 发行。每次发行需要唯一的索引。默认值为 0。

## 术语表 {% #glossary %}

| 术语 | 定义 |
|------|------|
| **Genesis Account** | 管理代币发行的 PDA，由本命令创建 |
| **Base Units** | 最小面额——9 位小数时，1 枚代币 = 1,000,000,000 基本单位 |
| **Quote Mint** | 存款时作为支付方式接受的代币（默认：Wrapped SOL） |
| **Genesis Index** | 允许同一代币 mint 多次发行的数字索引 |
