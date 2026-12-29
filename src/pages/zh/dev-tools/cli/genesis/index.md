---
title: 概述
metaTitle: Genesis 概述 | Metaplex CLI
description: 使用 Metaplex CLI (mplx) 发行代币的 Genesis CLI 命令概述。
keywords:
  - Genesis CLI
  - token launch CLI
  - mplx genesis
  - Solana token launch
  - Metaplex CLI
about:
  - Genesis token launches
  - Metaplex CLI
  - token distribution
  - launch pools
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
faqs:
  - q: 什么是 mplx genesis 命令？
    a: mplx genesis 命令组让您可以在终端中完成整个 Genesis 代币发行——创建账户、配置 bucket、存款、领取和撤销权限。
  - q: Genesis 中有哪些 bucket 类型？
    a: Genesis 有四种 bucket 类型——Launch Pool（按存款比例分发）、Presale（固定价格代币销售）、unlocked（可直接领取的团队/金库分配）和 bonding curve（可即时交易的恒定乘积 AMM）。
  - q: 存款前需要包装 SOL 吗？
    a: 需要。如果使用 SOL 作为报价代币，在向任何 bucket 存款前请先用 mplx toolbox sol wrap 包装。
  - q: 可以撤销 finalize 吗？
    a: 不可以。finalize 不可逆。finalize 之后无法再添加 bucket，配置会被锁定。
  - q: 代币数量如何指定？
    a: 所有数量均以基本单位表示。9 位小数时，1,000,000 枚代币 = 1000000000000000 基本单位。存款金额使用报价代币的基本单位（SOL 为 lamports）。
---

{% callout title="本页内容" %}
Genesis 代币发行的完整 CLI 参考：
- **API 流程**：通过 Genesis API 用一条命令创建并注册发行
- **手动流程**：创建 Genesis 账户、配置 bucket、存款、领取和撤销权限
{% /callout %}

## 摘要 {% #summary %}

`mplx genesis` 命令让您可以在终端中完成整个 Genesis 代币发行——创建账户、配置 bucket、存款、领取和撤销权限。

- **工具**：带 `genesis` 命令组的 Metaplex CLI (`mplx`)
- **Bucket 类型**：Launch Pool（按比例）、Presale（固定价格）、unlocked（金库）、bonding curve（恒定乘积 AMM）
- **报价代币（手动流程）**：默认为 Wrapped SOL，支持任意 SPL 代币 mint 地址
- **报价代币（API 流程）**：目前仅支持 SOL 或 USDC
- **不可逆操作**：`finalize` 和 `revoke` 无法撤销
- **finalize 要求**：各 bucket 的分配额之和必须等于 `totalSupply`，每个 Launch Pool 和 Presale 必须用 `--endBehavior` 分配 100% 的募集报价代币，设有 `--minimumQuoteTokenThreshold` 的 Launch Pool 还需要合计 100% 的 `--failureReallocation`

**跳转至：** [前提条件](#prerequisites) · [总体流程](#general-flow) · [命令参考](#command-reference) · [常见错误](#common-errors) · [常见问题](#faq) · [术语表](#glossary)

## 前提条件 {% #prerequisites %}

- 已安装 Metaplex CLI 且位于 `PATH` 中
- 一个 Solana 密钥对文件（例如 `~/.config/solana/id.json`）
- 用于支付交易费用的 SOL
- 通过 `mplx config rpc add` 配置或用 `-r` 传入的 RPC 端点

检查您的设置：

```bash {% title="Check CLI" %}
mplx genesis --help
```

## 总体流程 {% #general-flow %}

使用 Genesis CLI 发行代币有两种方式：

### API 流程（推荐）

使用 `genesis launch create` 走一体化流程：调用 Genesis API、构建并签名交易、在 Metaplex 平台注册您的发行——全部由一条命令完成。有两种发行类型可选：**launchpool**（默认，48 小时存款窗口）和 **bonding-curve**（即时交易）。通过 API 创建的发行与 [metaplex.com](https://www.metaplex.com) 兼容，并会带着公开的发行页面出现在该平台上。

```bash {% title="Launchpool (default)" %}
mplx genesis launch create \
  --name "My Token" --symbol "MTK" \
  --image "https://gateway.irys.xyz/abc123" \
  --tokenAllocation 500000000 \
  --depositStartTime 2025-03-01T00:00:00Z \
  --raiseGoal 250 --raydiumLiquidityBps 5000 \
  --fundsRecipient <WALLET_ADDRESS>
```

```bash {% title="Bonding curve (instant)" %}
mplx genesis launch create --launchType bonding-curve \
  --name "My Token" --symbol "MTK" \
  --image "https://gateway.irys.xyz/abc123"
```

完整说明请参阅 [Launch (API)](/dev-tools/cli/genesis/launch)。

### 手动流程

如需完全控制每个步骤：

1. **创建** — `genesis create` 建立 Genesis 账户和代币 mint。
2. **添加 Bucket** — 添加一个或多个 bucket 来定义代币的分发方式。按比例分发用 `bucket add-launch-pool`，固定价格销售用 `bucket add-presale`，团队/金库分配用 `bucket add-unlocked`。Launch Pool 和 Presale bucket 需要合计 `10000` bps 的 `--endBehavior` 值，将募集的报价代币转到另一个 bucket，通常是 unlocked bucket。
3. **Finalize** — `genesis finalize` 锁定配置。各 bucket 的分配额之和必须等于 `totalSupply`。此步骤之后无法再添加 bucket。
4. **存款** — 用户在存款窗口期间用 `genesis deposit` 或 `genesis presale deposit` 将报价代币（例如 Wrapped SOL）存入 bucket。
5. **提取**（可选） — 用户可在存款期间用 `genesis withdraw` 从 Launch Pool 提取。
6. **转换** — 存款关闭后，对每个 Launch Pool 调用 `genesis transition`。它将募集的报价代币转发到 `--endBehavior` bucket；如果募集未达到阈值，则将基础代币转到 `--failureReallocation` bucket。它不处理 Presale bucket（请参阅 [Presale](/dev-tools/cli/genesis/presale#end-behaviors-on-a-presale)）。
7. **领取** — 领取期开放后，用户用 `genesis claim` 或 `genesis presale claim` 领取基础代币。金库钱包使用 `genesis claim-unlocked`。
8. **撤销权限**（可选） — `genesis revoke` 永久撤销代币的 mint 权限和/或冻结权限。

如果您使用了手动流程并且想要公开的发行页面，请用 `genesis launch register` 在 Metaplex 平台上注册您的 Genesis 账户。

您可以随时用 `genesis fetch` 和 `genesis bucket fetch` 查看发行状态。

## 命令参考 {% #command-reference %}

| 命令 | 描述 |
|------|------|
| `genesis launch create` | 通过 Genesis API 创建并注册发行（一体化） |
| `genesis launch register` | 在 Metaplex 平台注册现有的 Genesis 账户 |
| `genesis create` | 创建新的 Genesis 账户和代币 |
| `genesis finalize` | 锁定配置并激活发行 |
| `genesis fetch` | 获取 Genesis 账户详情 |
| `genesis revoke` | 撤销 mint/冻结权限 |
| `genesis bucket add-launch-pool` | 添加 Launch Pool bucket |
| `genesis bucket add-presale` | 添加 Presale bucket |
| `genesis bucket add-unlocked` | 添加 unlocked（金库）bucket |
| [`genesis bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) | 设置 Launch Pool 或 Presale bucket 的 end behavior |
| `genesis bucket fetch` | 按类型获取 bucket 详情 |
| `genesis bucket index` | 列出并索引某个 Genesis 账户的 bucket |
| [`genesis swap`](/dev-tools/cli/genesis/bonding-curve#swap-buy-and-sell) | 在 bonding curve 上买入或卖出代币 |
| `genesis deposit` | 向 Launch Pool 存款 |
| `genesis withdraw` | 从 Launch Pool 提取 |
| `genesis transition` | 在存款期后执行 end behavior |
| `genesis claim` | 从 Launch Pool 领取代币 |
| `genesis claim-unlocked` | 从 unlocked bucket 领取 |
| `genesis presale deposit` | 向 Presale bucket 存款 |
| `genesis presale claim` | 从 Presale bucket 领取代币 |

## 注意事项 {% #notes %}

- `totalSupply` 和 `allocation` 以基本单位表示——9 位小数时，`1000000000000000` = 1,000,000 枚代币
- 存款和提取金额以报价代币的基本单位表示（SOL 为 lamports，1 SOL = 1,000,000,000 lamports）
- 如果使用 SOL 作为报价代币，请先用 `mplx toolbox sol wrap <amount>` 包装
- finalize 不可逆——运行 `genesis finalize` 前请仔细检查所有 bucket 配置
- 如果任何 Launch Pool 或 Presale 的报价代币分配合计不是 `10000` bps，或任何设有最低报价代币阈值的 bucket 的 failure reallocation 合计不是 `10000` bps，`genesis finalize` 就会失败。bucket 命令会在发送交易前检查这两项
- 如果交易未被确认，`genesis create`、`genesis bucket` 的添加和设置命令以及 `genesis finalize` 会报告失败
- 当某个步骤失败时，CLI 打印的重试命令会重复您的 `--config`、`--keypair`、`--payer` 和 `--rpc` 标志。可能包含 API 密钥的 RPC URL 会打印为 `<YOUR_RPC_URL>`，运行命令前请将其替换。localhost 和 Solana 公共端点会原样打印
- 在任意命令上运行 `mplx genesis <command> --help` 查看完整的标志说明
- 概念、生命周期细节和 SDK 指南请参阅 [Genesis 文档](/smart-contracts/genesis)

## 常见错误 {% #common-errors %}

| 错误 | 原因 | 解决方法 |
|------|------|----------|
| Account not found | Genesis 地址错误或网络错误 | 核对地址，并用 `mplx config rpc list` 检查 RPC 端点 |
| Genesis already finalized | 在 `finalize` 之后尝试添加 bucket | finalize 不可逆——如果配置有误，请创建新的 Genesis 账户 |
| Allocation exceeds total supply | bucket 分配额之和超过 `totalSupply` | 减少分配额，使其总和不超过 `totalSupply` |
| Deposit period not active | 在存款窗口之外存款 | 用 `genesis bucket fetch` 检查时间戳——只能在 `depositStart` 和 `depositEnd` 之间存款 |
| Claim period not active | 在领取窗口开放前领取 | 等到 `claimStart` 时间戳之后 |
| Insufficient funds | 钱包中的 SOL 或报价代币不足 | 为钱包充值，必要时用 `mplx toolbox sol wrap` 包装 SOL |
| No wrapped SOL | 存入未包装的 SOL | 先包装 SOL：`mplx toolbox sol wrap <amount>` |
| `Total supply must be fully allocated before finalize` | bucket 分配额之和小于 `totalSupply` | 继续添加 bucket，直到分配额之和等于 `totalSupply` |
| `InvalidBehaviorDestination`（错误 269） | behavior 指向一个不存在或无法接收的 bucket | 添加该 bucket，或用 `bucket set-behaviors` 让 behavior 指向另一个 bucket |
| `MissingCancelReallocationBehavior`（错误 279） | 可取消的 claim schedule bucket 没有 cancel reallocation。CLI 无法创建或设置它 | 使用 [Genesis SDK](/smart-contracts/genesis/sdk/javascript) 的 `setClaimScheduleBucketV2Behaviors` 设置 |
| `IncompleteQuoteRouting`（错误 277） | `genesis finalize` 发现某个 Launch Pool 或 Presale 的 `--endBehavior` 百分比合计不是恰好 10000 bps | finalize 前分配该 bucket 100% 的募集款（见下文） |
| `MissingFailureReallocationBehavior`（错误 278） | `genesis finalize` 发现某个 bucket 设有 `--minimumQuoteTokenThreshold` 但没有 `--failureReallocation` | finalize 前添加合计 10000 bps 的 failure reallocation（见下文） |
| `IncompleteFailureReallocation`（错误 280） | `genesis finalize` 发现某个阈值 bucket 的 `--failureReallocation` 百分比合计不是恰好 10000 bps | finalize 前使 failure reallocation 合计恰好为 10000 bps（见下文） |

### 在 finalize 之前修复不完整的 end behavior {% #fixing-incomplete-end-behaviors-before-finalize %}

使用 [`genesis bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 设置或替换 Launch Pool 或 Presale bucket 的 end behavior，然后再次运行 `genesis finalize`。发生错误 269、277、278 和 280 时，Genesis 账户仍未 finalize，因此您仍可修复 behavior。CLI 会在原始错误上方打印错误名称和提示，例如：

```text {% title="genesis finalize error 277" %}
IncompleteQuoteRouting: a launch pool or presale bucket's end behaviors (--endBehavior) do not total exactly 10000 bps. The Genesis account is not finalized, so the behaviors can still be fixed with "mplx genesis bucket set-behaviors <GENESIS> --bucket <BUCKET> ..." before finalizing again.
```

当某个 bucket 的 behavior 交易失败、目标 bucket 从未添加，或该 bucket 是用旧版 CLI 或其他客户端创建的时，就需要执行此操作。规则请参阅 [End Behaviors](/smart-contracts/genesis/end-behaviors)。

## 常见问题 {% #faq %}

**什么是 mplx genesis 命令？**
`mplx genesis` 命令组让您可以在终端中完成整个 Genesis 代币发行——创建账户、配置 bucket、存款、领取和撤销权限。

**Genesis 中有哪些 bucket 类型？**
Genesis 有四种 bucket 类型：**Launch Pool**（按存款比例分发）、**Presale**（固定价格代币销售）、**unlocked**（可直接领取的团队/金库分配）和 **bonding curve**（可即时交易的恒定乘积 AMM）。

**存款前需要包装 SOL 吗？**
需要。如果使用 SOL 作为报价代币，在向任何 bucket 存款前请先用 `mplx toolbox sol wrap <amount>` 包装。

**可以撤销 finalize 吗？**
不可以。finalize 不可逆。finalize 之后无法再添加 bucket，配置会被锁定。运行 `genesis finalize` 前请仔细检查所有内容。

**代币数量如何指定？**
所有数量均以基本单位表示。9 位小数时，1,000,000 枚代币 = `1000000000000000` 基本单位。存款金额使用报价代币的基本单位（SOL 为 lamports，1 SOL = 1,000,000,000 lamports）。

**可以有多个同类型的 bucket 吗？**
可以。使用 `--bucketIndex` 标志为同类型的每个 bucket 指定不同的索引。

## 术语表 {% #glossary %}

| 术语 | 定义 |
|------|------|
| **Genesis Account** | 管理整个代币发行的 PDA——保存配置、bucket 引用和 mint 权限 |
| **Bucket** | Genesis 发行中的分发渠道，定义一部分代币如何分配和分发 |
| **Launch Pool** | 在窗口期收集存款并按比例向存款人分发代币的 bucket 类型 |
| **Presale** | 以 `quoteCap / allocation` 决定的固定价格销售代币的 bucket 类型 |
| **Unlocked Bucket** | 用于团队/金库的 bucket 类型——指定接收者可直接领取代币或转发来的报价代币 |
| **Quote Token** | 用户为换取基础代币而存入的代币（通常为 Wrapped SOL） |
| **Base Token** | 正在发行并分发给存款人的代币 |
| **Base Units** | 代币的最小面额——9 位小数时，1 枚代币 = 1,000,000,000 基本单位 |
| **End Behavior** | Launch Pool 或 Presale 上的规则，将募集的报价代币（募集失败时为基础代币）转发到目标 bucket |
| **Failure Reallocation** | 募集失败时将阈值 bucket 的基础代币发送到目标 bucket 的规则；合计必须为 10000 bps |
| **Finalize** | 锁定 Genesis 配置并激活发行的不可逆操作 |
| **Claim Schedule** | 控制领取期开放后代币如何随时间释放的归属规则 |
| **Allocation** | 分配给特定 bucket 的基础代币数量，以基本单位指定 |
