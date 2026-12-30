---
title: Raydium CLMM 毕业
metaTitle: 将 Genesis 发行毕业到 Raydium CLMM | Metaplex
description: 使用 Genesis JavaScript SDK 为 Genesis 发行添加 Raydium CLMM bucket，定义其集中流动性头寸，将其毕业为 Raydium CLMM 池，并开立这些头寸。
created: '12-14-2026'
updated: '12-30-2026'
keywords:
  - Raydium CLMM graduation
  - RaydiumClmmBucketV2
  - graduateToRaydiumClmmV2
  - openRaydiumClmmPositionV2
  - addRaydiumClmmBucketV2
  - concentrated liquidity
  - pool seed index
  - Genesis liquidity pool
about:
  - Raydium CLMM graduation
  - Genesis liquidity
  - Concentrated liquidity positions
proficiencyLevel: Advanced
programmingLanguage:
  - JavaScript
  - TypeScript
howToSteps:
  - 选择 Raydium CLMM AmmConfig、一个空闲的池种子索引和一个头寸计划
  - 在最终化之前添加 RaydiumClmmBucketV2，并将销售的 SendQuoteTokenPercentage 和 SendStartPrice 结束行为指向它
  - 销售结束后，运行 checkClmmLaunchReadiness，并发送 buildClmmGraduationPlan 生成的交易
  - 运行毕业后 crank，将未使用的基础代币 rollover，并清扫未部署的代币
howToTools:
  - Node.js
  - Umi framework
  - Genesis SDK
faqs:
  - q: Genesis 中 Raydium CPMM 毕业与 Raydium CLMM 毕业有什么区别？
    a: CPMM 毕业创建恒定乘积池，并按锁定、销毁或领取策略将 LP 代币保留在 Genesis 中。CLMM 毕业创建集中流动性池，并开立最多 8 个价格区间头寸，其头寸 NFT 发送到 positionNftOwner 钱包。Genesis 不会锁定 CLMM 流动性。
  - q: CLMM 毕业后流动性会被锁定吗？
    a: 不会。每个已开立的头寸都是发送到 bucket 的 positionNftOwner 的 Raydium 头寸 NFT，该钱包可以通过 Raydium 撤出流动性并收取交易费。如果流动性必须锁定，请使用带有 LP 锁定计划或 burnLp 的 CPMM bucket。
  - q: Raydium CLMM 毕业需要多少费用？
    a: 创建池只需支付账户租金，使用 SPL Token 铸币时约为 0.064 SOL；没有 Raydium 池创建费。每个头寸最多需要约 0.166 SOL 的租金，外加其头寸 NFT 的 Token Metadata 费用。除非 deferPoolCreationCost 为 true，否则由 addRaydiumClmmBucketV2 的支付者预先支付池创建费用；buildClmmGraduationPlan 会传入一个 payer，为每次头寸开立补足费用。
  - q: 如果其他人在我的池种子索引上创建了池，会怎样？
    a: 在 bucket 指向一个空闲索引之前，毕业会一直失败。checkClmmLaunchReadiness 会报告该冲突，findAvailableClmmPoolSeedIndex 会找到一个空闲索引，而带有 repointToSeedIndex 的 buildClmmGraduationPlan 会在同一笔交易中修改 bucket 并完成毕业。Genesis authority 或 bucket 的后端签名者可以签署该修改。
  - q: 发行可以通过 Metaplex API 毕业到 Raydium CLMM 吗？
    a: create-launch 端点接受 RaydiumClmmLP 资金流，但除非你的账户已启用 CLMM 发行，否则会返回 403。本页介绍的 Genesis 程序和 JavaScript SDK 指令没有此限制。
---

Raydium CLMM bucket 将 [Genesis](/zh/smart-contracts/genesis) 销售的一部分收益转化为 Raydium 集中流动性（CLMM）池，并围绕发行价格开立最多八个预先配置的流动性头寸。 {% .lead %}

{% callout title="你将构建的内容" %}
本指南为一次发行添加 `RaydiumClmmBucketV2`，围绕发行价格设置三个流动性区间，在销售结束后将其毕业为 Raydium CLMM 池，开立所有头寸，并清扫剩余代币。
{% /callout %}

## 摘要 {% #summary %}

`RaydiumClmmBucketV2` 从销售 bucket 接收报价代币和起始价格，`graduateToRaydiumClmmV2` 以该价格创建 Raydium CLMM 池，`openRaydiumClmmPositionV2` 则将配对的代币部署到 bucket 预先配置的价格区间中。

- 头寸在销售之前定义为相对于发行价格的价格区间，每个头寸分得已毕业基础代币和报价代币的一定份额
- 毕业和每次头寸开立都是无需许可的 crank；SDK 的 `buildClmmGraduationPlan` 会构建全部这些交易
- 头寸 NFT 发送到 bucket 的 `positionNftOwner` 钱包，因此流动性不会被 Genesis 锁定
- 适用于已部署 Genesis 程序和 `@metaplex-foundation/genesis@0.44.0` 上的 Genesis V2 Raydium CLMM bucket；恒定乘积池请参阅 [Raydium CPMM 毕业](/zh/smart-contracts/genesis/raydium-cpmm-graduation)

**跳转至：** [CPMM 与 CLMM 对比](#raydium-clmm-compared-with-raydium-cpmm) · [生命周期](#raydium-clmm-graduation-lifecycle) · [头寸](#clmm-position-plans) · [添加 Bucket](#adding-a-raydium-clmm-bucket) · [种子索引](#raydium-clmm-pool-seed-index) · [毕业](#graduating-and-opening-clmm-positions) · [修改](#amending-a-clmm-bucket-after-finalization) · [错误](#common-raydium-clmm-errors) · [参考](#quick-reference)

## Raydium CLMM 与 Raydium CPMM 对比 {% #raydium-clmm-compared-with-raydium-cpmm %}

Raydium CLMM 毕业将池的流动性集中在选定的价格区间内，而 [Raydium CPMM 毕业](/zh/smart-contracts/genesis/raydium-cpmm-graduation)则将流动性分布在所有价格上，并将 LP 代币保留在 Genesis 中。

| | Raydium CPMM bucket | Raydium CLMM bucket |
|---|---|---|
| Bucket | `RaydiumCpmmBucketV2` | `RaydiumClmmBucketV2` |
| Raydium 程序 | CP-Swap | CLMM（集中流动性） |
| 流动性形态 | 全价格区间 | 1 到 8 个头寸，每个都是围绕发行价格的价格区间 |
| Genesis 收到的内容 | LP 代币，由 bucket 签名者 PDA 持有 | 无：头寸 NFT 发送到 `positionNftOwner` |
| 流动性锁定 | `lpLockSchedule` 或 `burnLp` | 无；NFT 持有者控制流动性 |
| 交易费 | 通过 Genesis 费用指令收取 | 累积在头寸上；NFT 持有者在 Raydium 上收取 |
| 池地址 | 由 Genesis 派生的 PDA，无法被抢占 | 带有 `poolSeedIndex` 的 Raydium PDA，可能被其他池抢占 |
| 毕业所需交易数 | 1 | 1 到 3（先毕业，再开立头寸），使用带查找表的 v0 交易 |
| 毕业触发 `Graduate` 时间的时机 | 池创建时 | 最后一个头寸开立时 |
| 池创建费用 | 租金 + 0.15 SOL Raydium 费用 | 仅租金（约 0.064 SOL），外加每个头寸最多约 0.166 SOL 租金 |

两者的注资方式相同：销售 bucket 的 `SendQuoteTokenPercentage` 和 `SendStartPrice` [结束行为](/zh/smart-contracts/genesis/end-behaviors)负责送达报价代币和发行价格。

## Raydium CLMM 毕业生命周期 {% #raydium-clmm-graduation-lifecycle %}

Raydium CLMM 发行从添加 bucket 到部署完成的池共有五个步骤，除第一步外，其余步骤任何人都可以 crank。

| 步骤 | 指令 | 执行者 | 结果 |
|------|-------------|-----|--------|
| 1. 添加 bucket | `addRaydiumClmmBucketV2` | Genesis authority，在 `finalizeV2` 之前 | 存储 bucket、AmmConfig、池种子索引和头寸计划；预先支付池创建租金 |
| 2. 为 bucket 注资 | 对销售 bucket 运行 `triggerBehaviorsV2` | 任何人，在存款结束后 | 送达报价代币和起始价格 |
| 3. 毕业 | `graduateToRaydiumClmmV2` | 任何人（如已设置，还需后端签名者），在开始条件满足后 | 以发行价格创建 Raydium CLMM 池 |
| 4. 开立头寸 | `openRaydiumClmmPositionV2`，每个头寸一次，按顺序执行 | 任何人（如已设置，还需后端签名者） | 部署流动性；向 `positionNftOwner` 铸造头寸 NFT；最后一次开立记录 `Graduate` 时间 |
| 5. 后续操作 | 对 CLMM bucket 运行 `triggerBehaviorsV2` 和 `sweepRaydiumClmmBucketSignerV2`，对依赖的 bucket 运行 `triggerConditionsV2` | 任何人 | 未使用的基础代币完成 rollover；未部署的代币清扫到 `positionNftOwner`；相对于毕业的领取已开放 |

{% callout type="warning" %}
毕业创建池后，池上的交易立即开放。尚未开立的头寸可能会以已被推动的价格被交易。请像 `buildClmmGraduationPlan` 那样，将毕业与前两次开立一起发送，并紧接着发送其余交易；八个头寸的发行可以放入三笔交易中，并可作为单个 Jito bundle 发送。
{% /callout %}

## CLMM 头寸计划 {% #clmm-position-plans %}

头寸计划是在添加 bucket 时设定的 1 到 8 个价格区间的列表，每个区间分得已毕业基础代币和已毕业报价代币的一定份额。

- **区间是相对的。** 由于发行价格要到销售结束时才能确定，每个头寸存储的是相对于毕业 tick 的下限和上限 tick 偏移量。开立时，边界会扩展到池的 tick 间距。
- **单边性会被强制校验。** 完全位于发行价格之上的区间只持有基础代币，完全位于其下的区间只持有报价代币，而跨越发行价格的区间同时持有两者。
- **份额之和必须正确。** 基础代币份额和报价代币份额各自之和必须恰好为 10,000 个基点，且每个有注资的一侧至少为 100 个基点。
- **大部分资金必须被部署。** 程序会模拟该计划，并拒绝会使资金价值中超过 10% 未部署的计划（`ExcessivePlanResidue`）。
- **头寸按顺序开立**，最后一个头寸会接收前面头寸剩下的全部代币，因此跨越发行价格的宽区间最适合作为最后一个头寸。

手动编写 tick 和份额很容易出错，因为池会按地址对两个铸币排序，这会颠倒由哪种代币为价格之上的区间注资。SDK 的编写辅助函数会处理这一点：

| 辅助函数 | 输入 | 适用场景 |
|--------|-------|-------------|
| `clmmPositionsFromValueShares` | 围绕发行价格的百分比区间 + 每个区间所占资金价值的份额 | 默认选择。"将 60% 的价值放在 -50% 到 +100% 之间" |
| `clmmPositionsFromWeightedBands` | 百分比区间 + 相对流动性深度权重 | 你以流动性深度来思考，类似 DEX 的区间界面 |
| `clmmPositionsFromPriceBands` | 价格倍数 + 明确的基础代币和报价代币份额 | 你需要精确的代币拆分 |
| `simulateClmmDeployment` | 一个计划 + 一个募集情景 | 无需 RPC 即可试运行毕业和每次开立 |

`clmmPositionsFromValueShares` 返回的计划附带一个 `projection`，用于报告实际部署的价值与请求份额的吻合程度。当请求无法满足时它会抛出异常，例如要求将 70% 的价值放在发行价格之上的区间：毕业总是以等值的方式配对基础代币和报价代币，因此最多只有一半的价值可以位于一侧。

## 添加 Raydium CLMM Bucket {% #adding-a-raydium-clmm-bucket %}

`addRaydiumClmmBucketV2` 在 `finalizeV2` 之前创建 CLMM bucket，并确定其分配量、毕业开始时间、AmmConfig、池种子索引、头寸计划和结束行为。

{% code-tabs-imported from="genesis/add_raydium_clmm_bucket_v2" frameworks="umi" filename="addRaydiumClmmBucketV2" /%}

### Raydium CLMM Bucket 参数 {% #raydium-clmm-bucket-arguments %}

| 参数 | 必填 | 描述 |
|----------|----------|-------------|
| `ammConfig` | 是 | Raydium CLMM AmmConfig 账户：池的费率档位和 tick 间距。tick 间距会在添加时读取并存储。Raydium 在 `api-v3.raydium.io/main/clmm-config`（devnet 上为 `api-v3-devnet.raydium.io`）列出这些配置 |
| `baseTokenAllocation` | 是 | 毕业可配对的最大基础代币数量。按与 [CPMM bucket](/zh/smart-contracts/genesis/raydium-cpmm-graduation#raydium-bucket-arguments) 相同的方式确定：销售分配量 × 发送到此处的收益份额 |
| `startCondition` | 是 | 毕业最早可以运行的时间：`TimeAbsolute`、`TimeRelative` 或 `Always`。请参阅[条件](/zh/smart-contracts/genesis/conditions) |
| `positionNftOwner` | 是 | 接收每个头寸 NFT 以及清扫剩余代币的钱包。它控制已部署的流动性 |
| `positionCount`、`positions` | 是 | 头寸计划。传入 `buildClmmPositionPlan` 的输出，它会将计划填充到 8 个条目 |
| `poolSeedIndex` | 否 | Raydium 池地址的种子索引，取值 `1` 到 `65534`。默认为 `1`；使用 `findAvailableClmmPoolSeedIndex` 选择一个空闲索引 |
| `quoteMint` | 否 | 报价代币铸币。默认为 wrapped SOL |
| `bucketIndex` | 否 | PDA 种子 `["raydium_clmm_v2", genesisAccount, bucketIndex]` 中的索引。默认为 `0` |
| `collectFeeOn` | 否 | 池收取交易费所用的代币：`CollectFeeOn.Input`（默认，每笔兑换的输入代币）、`Base` 或 `Quote` |
| `dynamicFeeConfig` | 否 | Raydium `DynamicFeeConfig` 账户。传入后，创建的池会启用 Raydium 动态费用 |
| `backendSigner` | 否 | 毕业和每次头寸开立都必须共同签名的额外签名者。它还可以在最终化之后重新指定池种子索引 |
| `postponableStart` | 否 | 允许 Genesis authority 通过 `postponeStartRaydiumClmmBucketV2` 推迟毕业，规则与 [CPMM 推迟](/zh/smart-contracts/genesis/raydium-cpmm-graduation#postponing-graduation)相同 |
| `deferPoolCreationCost` | 否 | `false`（默认）由此支付者预先支付池创建租金；`true` 则由毕业时传入的 `payer` 承担 |
| `endBehaviors` | 否 | 通常是一个用于未使用基础代币的 `BaseTokenRollover`，以及一个用于销售失败的 `ReallocateBaseTokensOnFailure`，两者都发送到 [Unlocked bucket](/zh/smart-contracts/genesis/unlocked-bucket) |

{% callout type="note" %}
对于 `addRaydiumClmmBucketV2` 和 `updateRaydiumClmmBucketV2`，请将计算单元上限提高到约 400,000：程序会在存储头寸计划之前对其进行模拟。
{% /callout %}

添加 bucket 后，将销售 bucket 的 `SendQuoteTokenPercentage` 和 `SendStartPrice` 结束行为指向它，做法与[从销售为 Raydium Bucket 注资](/zh/smart-contracts/genesis/raydium-cpmm-graduation#funding-the-raydium-bucket-from-the-sale)完全相同。发行价格的设定方式与 CPMM 相同；请参阅 [Raydium 池起始价格](/zh/smart-contracts/genesis/raydium-cpmm-graduation#raydium-pool-starting-price)。

在 `finalizeV2` 之前，Genesis authority 可以使用 `updateRaydiumClmmBucketV2` 更改上述任何设置。更改 `ammConfig` 需要提供新的头寸计划，因为原计划是按旧的 tick 间距验证的。

## Raydium CLMM 池种子索引 {% #raydium-clmm-pool-seed-index %}

池种子索引是 Raydium 纳入 CLMM 池地址的一个数字，使同一铸币对和 AmmConfig 可以存在多个池。

Genesis 使用 Raydium 的 `CreateCustomizablePoolV2` 创建池，该指令无需许可。任何知道 bucket 种子索引的人都可以抢先在该地址创建池，此时毕业会失败，而不会接管一个并非由它创建的池。bucket 存储该索引，并且在毕业之前可以更改：

1. 添加 bucket 时，使用 `findAvailableClmmPoolSeedIndex` 选择一个空闲索引。它从一个随机索引开始查找，因此冲突的可能性很小。
2. 毕业之前，`checkClmmLaunchReadiness` 会在其 `pool-seed-index` 检查中报告已被占用的索引。
3. 使用 `buildClmmGraduationPlan(umi, ctx, { repointToSeedIndex })` 进行恢复。它会将 `updateRaydiumClmmBucketV2PostFinalize` 放入毕业交易中，因此新索引在池创建之前不会在链上可见。

仅收到过 lamports 的地址不算被占用；只有已创建的 Raydium 池才算。

## 毕业并开立 CLMM 头寸 {% #graduating-and-opening-clmm-positions %}

SDK 根据 bucket 的链上状态，将毕业和每次头寸开立构建为一个有序的交易列表。

{% code-tabs-imported from="genesis/graduate_to_raydium_clmm_v2" frameworks="umi" filename="graduateToRaydiumClmmV2" /%}

该示例使用了四个 SDK 辅助函数：

| 辅助函数 | 作用 |
|--------|--------------|
| `checkClmmLaunchReadiness` | RPC 预检，返回 `error` 和 `warning` 级别的检查：`amm-config`、`pool-seed-index`、`start-price`、`quote-funding`、`graduation-amounts`、`deployment-simulation`、`base-rollover`、`graduation-rent` |
| `fetchClmmGraduationContext` | 获取 bucket，并根据链上状态派生铸币、池账户和 bucket 签名者账户 |
| `buildClmmGraduationPlan` | 返回 `transactions`：毕业 + 前 2 次开立，之后每笔交易最多 3 次开立，每笔交易都带有计算单元上限和新的头寸 NFT 铸币签名者 |
| `buildClmmPostGraduationCrank` | 对 CLMM bucket 运行 `triggerBehaviorsV2`（基础代币 rollover），外加 `sweepRaydiumClmmBucketSignerV2` |

### 毕业交易大小与查找表 {% #graduation-transaction-size-and-lookup-tables %}

毕业交易无法放入旧版（legacy）交易中，因此必须作为带有[地址查找表](/zh/dev-tools/umi/toolbox/address-lookup-table)的 v0 交易发送。受 Solana 64 条指令跟踪条目的限制，一笔交易最多只能容纳毕业加两次开立，而只包含开立的交易可以容纳三次。由于 SDK 会根据注资数量预测毕业 tick，所有账户都可以在毕业上链之前派生出来。

### 毕业和头寸开立对链上状态的更改 {% #what-graduation-and-position-opens-change-onchain %}

毕业和开立分两个阶段更新 CLMM bucket。

- `graduateToRaydiumClmmV2` 将配对的基础代币转移到已持有报价代币的 bucket 签名者，以发行价格创建池，并记录 `poolState`、`graduationTick`、`graduatedBaseTokenAmount` 和 `graduatedQuoteTokenAmount`。
- 每次 `openRaydiumClmmPositionV2` 按顺序开立下一个头寸，向 `positionNftOwner` 铸造其头寸 NFT，并递增 `positionsOpened`。预算所能提供的流动性为零的头寸会被跳过，但仍会计数。
- 最后一次开立会触发 `graduateCondition`，从而使 `BucketTimes.Graduate` 可供 [`TimeRelative` 条件](/zh/smart-contracts/genesis/conditions#opening-claims-at-raydium-graduation)使用。之后请对依赖的 bucket 运行 `triggerConditionsV2`。

### CLMM Bucket 的毕业后 Crank {% #post-graduation-crank-for-clmm-buckets %}

最后一个头寸开立后，由两条无需许可的指令进行收尾。对 CLMM bucket 运行 `triggerBehaviorsV2` 会执行其 `BaseTokenRollover`，转移毕业未配对的基础代币分配量。`sweepRaydiumClmmBucketSignerV2` 将 Raydium 未取用的代币（主要是舍入和 tick 对齐产生的剩余）从 bucket 签名者发送到 `positionNftOwner` 钱包。在所有头寸开立之前，两者都会以 `InvalidBucketState` 失败。

## 最终化后修改 CLMM Bucket {% #amending-a-clmm-bucket-after-finalization %}

`updateRaydiumClmmBucketV2PostFinalize` 允许 Genesis authority 在销售进行期间、直到毕业之前，更改池的部署方式。

| 字段 | Genesis authority | 后端签名者 |
|-------|-------------------|----------------|
| `poolSeedIndex` | 是 | 是 |
| `positions`（新计划，验证规则与添加时相同） | 是 | 否（`BackendSignerSeedIndexOnly`） |
| `collectFeeOn` | 是 | 否 |
| `dynamicFeeConfigAction`（`0` 保持，`1` 禁用，`2` 设为传入的账户） | 是 | 否 |

分配量、开始条件、注资、AmmConfig 和 `positionNftOwner` 在最终化之后无法更改。一旦开始条件满足，无需许可的毕业可能会先于修改上链；请将修改与毕业捆绑发送，或设置后端签名者，使只有你的后端能够执行毕业。

## 不使用 SDK 辅助函数构建 CLMM 指令 {% #building-clmm-instructions-without-the-sdk-helpers %}

自行构建 CLMM 指令或使用早于 `0.43.5` 的 SDK 的调用方，需要注意两处账户列表变更。

- 由于池改为使用无需许可的 `CreateCustomizablePoolV2` 创建，`graduateToRaydiumClmmV2` 不再接收 Raydium `permission` 账户。`raydiumSigner` 之后的账户依次前移一位，`deriveRaydiumClmmPoolAccounts` 不再返回 `permission`，`checkClmmLaunchReadiness` 也不再包含 `permission-account` 检查。
- `openRaydiumClmmPositionV2` 需要池的 `TickArrayBitmapExtension` 账户（`tickArrayBitmapExtension`），该账户由 `deriveRaydiumClmmPositionAccounts` 返回。地址错误时会以 `InvalidTickArrayBitmapExtension` 失败。

更新指令将 `collectFeeOn` 编码为可选的 `u8`（`null` 保持已存储的值），将 `dynamicFeeConfigAction` 编码为一个字节；仅当操作为 `2` 时才传入 `dynamicFeeConfig` 账户。请使用 SDK 中的 `DYNAMIC_FEE_ACTION_*` 常量。

## 常见 Raydium CLMM 错误 {% #common-raydium-clmm-errors %}

Raydium CLMM 错误用于指出无效的头寸计划、过早或在已被占用的池地址上尝试的毕业，或由错误签名者执行的修改。

| 错误 | 原因 | 解决方法 |
|-------|-------|------------|
| `InvalidPositionShareBps` | 份额之和不等于 10,000 bps，某个区间由错误的代币注资，或某个有注资的一侧低于 100 bps | 使用 `clmmPositionsFromValueShares` 编写计划 |
| `ExcessivePlanResidue` | 该计划会使资金中超过 10% 未部署 | 使每个区间的注资与其形态相匹配；让 SDK 辅助函数推导份额 |
| `InvalidTickRange`、`InvalidPositionCount` | 下限不低于上限，或计划包含 0 个或超过 8 个头寸 | 修正计划 |
| `InvalidPoolSeedIndex` | 种子索引为 `0` | 使用 `1` 到 `65534` 之间的索引 |
| `GraduationNotStarted` | `startCondition` 未满足 | 等待；对于 `TimeRelative` 开始条件，先运行 `triggerConditionsV2` |
| `InvalidAmount` | 尚无报价代币或起始价格，或配对的基础代币数量超过 `baseTokenAllocation` | 先对销售 bucket 运行 `triggerBehaviorsV2`。分配不足在 `finalizeV2` 之后无法修复 |
| 毕业在池创建时失败 | 该种子索引上已存在另一个池 | 使用 `repointToSeedIndex` 重新指定（请参阅[池种子索引](#raydium-clmm-pool-seed-index)） |
| `PoolNotGraduated` | 头寸开立在毕业之前发送 | 先发送毕业，或在同一笔交易中发送 |
| `AllPositionsOpened` | 所有头寸都已开立 | 继续执行毕业后 crank |
| `InvalidBucketState` | rollover 或清扫在所有头寸开立之前发送 | 先开立剩余的头寸 |
| `BucketAlreadyGraduated` | 在池创建之后进行了更新或修改 | 部署已无法再更改 |
| `BackendSignerSeedIndexOnly` | 后端签名者尝试修改种子索引以外的内容 | 使用 Genesis authority 签名 |
| `MissingBackendSigner` | bucket 设有后端签名者，但其未签名 | 向 `buildClmmGraduationPlan` 传入 `backendSigner` |
| `InvalidTickArrayBitmapExtension` | 头寸开立时 `tickArrayBitmapExtension` 错误或缺失 | 使用 `deriveRaydiumClmmPositionAccounts` 派生，或升级 SDK |
| `InvalidCollectFeeOn`、`InvalidDynamicFeeConfig` | 费用设置超出范围，或 `dynamicFeeConfig` 账户与操作不匹配 | 使用 `CollectFeeOn` 和 `DYNAMIC_FEE_ACTION_*` 常量 |

## 快速参考 {% #quick-reference %}

| 项目 | 值 |
|------|-------|
| Genesis 程序 | `GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B` |
| Raydium CLMM（主网） | `CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK` |
| Raydium CLMM（devnet） | `DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH` |
| Bucket PDA 种子 | `"raydium_clmm_v2"`、Genesis 账户、`bucketIndex`（`u8`） |
| 池 PDA 种子 | `"pool"`、AmmConfig、token 0 铸币、token 1 铸币、`poolSeedIndex`（`u16`，小端序）（Raydium CLMM 程序） |
| 每个 bucket 的头寸数 | 1 到 8 |
| 池创建费用 | 使用 SPL Token 铸币时约 0.064 SOL 租金（`clmmGraduationRentLamports`）；无 Raydium 费用 |
| 头寸开立费用 | 最多约 0.166 SOL（`clmmPositionRentWorstCase`） |
| 交易 | 毕业 + 2 次开立，之后每笔 3 次开立；使用带地址查找表的 v0 交易 |
| JS SDK | `@metaplex-foundation/genesis@0.44.0` |
| 最后验证 | 2026-12-14 |

## 注意事项 {% #notes %}

- 毕业、头寸开立、基础代币 rollover 和清扫都无需许可。如果设置了后端签名者，它必须共同签署毕业和每次头寸开立；rollover 和清扫从不需要它。请从 keeper 或后端运行它们；不会有任何操作自动发生。
- Genesis 不会锁定 CLMM 流动性。`positionNftOwner` 钱包可以通过 Raydium 撤出流动性并收取交易费。Genesis 没有 CLMM 费用收取指令。
- 在 Raydium 一侧，池创建无需许可，因此池种子索引可能被抢占。毕业之前请使用 `checkClmmLaunchReadiness` 进行检查。
- 在 devnet 上，请向 `checkClmmLaunchReadiness`、`fetchClmmGraduationContext`、`findAvailableClmmPoolSeedIndex` 和 `deriveRaydiumClmmPoolAccounts` 传入 `{ env: 'devnet' }`，并使用 devnet 的 AmmConfig。
- 通过 [Metaplex API](/zh/api/create-launch) 创建并使用 `RaydiumClmmLP` 资金流的发行，除非你的账户已启用 CLMM，否则会返回 `403`。本页介绍的程序和 SDK 路径没有此限制。
- 本页示例已针对 `@metaplex-foundation/genesis@0.44.0` 进行类型检查，示例头寸计划已通过 SDK 的计划模拟验证。JavaScript SDK 参考请参阅 [Genesis JavaScript SDK](/zh/smart-contracts/genesis/sdk/javascript)。由 Metaplex Foundation 维护。
- 程序在 CLMM 毕业时接受 Token-2022 基础铸币，头寸 NFT 仍使用传统 SPL Token 程序。SDK 0.44.0 的辅助函数 `fetchClmmGraduationContext`、`buildClmmGraduationPlan` 和 `buildClmmPostGraduationCrank` 推导的是传统 SPL Token 账户，因此无法用于 Token-2022 基础铸币。如果你自行构建指令，请向 `graduateToRaydiumClmmV2`、`openRaydiumClmmPositionV2`、`triggerBehaviorsV2` 和 `sweepRaydiumClmmBucketSignerV2` 传入 `baseTokenProgram`，并用 Token-2022 程序推导以下账户：`genesisBaseTokenAccount`（毕业）、`bucketSignerBaseTokenAccount`（毕业、开仓和清扫）以及 `positionNftOwnerBaseTokenAccount`（清扫）。目前没有可运行的示例，这条路径也未经实际运行。[不使用 SDK 辅助函数构建 CLMM 指令](#building-clmm-instructions-without-the-sdk-helpers) 说明的是另外两项账户列表变更，不涉及 Token-2022。请参阅[Token-2022 基础铸币](/smart-contracts/genesis/sdk/javascript#token-2022-base-mints)。

## 常见问题 {% #faq %}

### Genesis 中 Raydium CPMM 毕业与 Raydium CLMM 毕业有什么区别？

CPMM 毕业创建恒定乘积池，并按锁定、销毁或领取策略将 LP 代币保留在 Genesis 中。CLMM 毕业创建集中流动性池，并开立最多 8 个价格区间头寸，其头寸 NFT 发送到 `positionNftOwner` 钱包。Genesis 不会锁定 CLMM 流动性。

### CLMM 毕业后流动性会被锁定吗？

不会。每个已开立的头寸都是发送到 bucket 的 `positionNftOwner` 的 Raydium 头寸 NFT，该钱包可以通过 Raydium 撤出流动性并收取交易费。如果流动性必须锁定，请使用带有 LP 锁定计划或 `burnLp` 的 [CPMM bucket](/zh/smart-contracts/genesis/raydium-cpmm-graduation)。

### Raydium CLMM 毕业需要多少费用？

创建池只需支付账户租金，使用 SPL Token 铸币时约为 0.064 SOL；没有 Raydium 池创建费。每个头寸最多需要约 0.166 SOL 的租金，外加其头寸 NFT 的 Token Metadata 费用。除非 `deferPoolCreationCost` 为 `true`，否则由 `addRaydiumClmmBucketV2` 的支付者预先支付池创建费用；`buildClmmGraduationPlan` 会传入一个 `payer`，为每次头寸开立补足费用。

### 如果其他人在我的池种子索引上创建了池，会怎样？

在 bucket 指向一个空闲索引之前，毕业会一直失败。`checkClmmLaunchReadiness` 会报告该冲突，`findAvailableClmmPoolSeedIndex` 会找到一个空闲索引，而带有 `repointToSeedIndex` 的 `buildClmmGraduationPlan` 会在同一笔交易中修改 bucket 并完成毕业。Genesis authority 或 bucket 的后端签名者可以签署该修改。

### 发行可以通过 Metaplex API 毕业到 Raydium CLMM 吗？

[create-launch 端点](/zh/api/create-launch)接受 `RaydiumClmmLP` 资金流，但除非你的账户已启用 CLMM 发行，否则会返回 `403`。本页介绍的 Genesis 程序和 JavaScript SDK 指令没有此限制。
