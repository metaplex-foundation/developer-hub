---
title: Locked LP Tokens
metaTitle: 毕业时 LP 代币的销毁与锁定 | Genesis Bonding Curve | Metaplex
description: Genesis 联合曲线毕业后，Raydium CPMM 的 LP 代币要么在毕业时被销毁（联合曲线的默认行为），要么被程序锁定在 Genesis Bucket 中。了解适用哪一种，以及如何在链上验证。
created: '04-22-2026'
updated: '12-12-2026'
keywords:
  - locked LP tokens
  - LP token lock
  - LP burn
  - burnLp
  - graduation
  - bonding curve graduation
  - Raydium CPMM
  - program locked
  - program locked liquidity
  - Genesis
  - liquidity lock
about:
  - LP token burning
  - LP token locking
  - Bonding curve graduation
  - Raydium CPMM liquidity
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: 毕业时 LP 代币是被销毁还是被锁定？
    a: 取决于 Raydium CPMM Bucket。当 Bucket 带有 BurnLp 扩展时，整个 LP 头寸会在毕业时被销毁。通过 Genesis API 或 metaplex.com 创建的联合曲线自 2026 年 10 月 29 日起默认设置该扩展。否则，LP 代币由 Bucket 签名者 PDA 持有，并由带有 Never 条件的锁定计划进行程序锁定。
  - q: 有钱包可以提取已毕业联合曲线的 LP 代币吗？
    a: 没有，两种结果都不能提取。被销毁的 LP 代币已不复存在。被程序锁定的 LP 代币处于 startCondition 和 cliffCondition 均为 Never 的 lpLockSchedule 之下，没有任何指令或权限可以释放它们。
  - q: 如何在链上验证 LP 代币的去向？
    a: 使用 Genesis SDK 获取 RaydiumCpmmBucketV2 账户。如果 extensions.burnLp 为 Some 且 lpTokensBurned 等于 lpTokenBalance，则 LP 已被销毁。如果 extensions.lpLockSchedule 为 Some 且 startCondition 与 cliffCondition 均为 Never，则 LP 被程序锁定。
  - q: 销毁 LP 代币与程序锁定它们有什么区别？
    a: 销毁通过 SPL Token 的 burn 指令摧毁代币，将其永久移出流通。程序锁定则将代币转移到归属设为 Never 的 PDA，代币仍存在于链上，但没有任何钱包可以提取。两种方式都使流动性永久存在。
---

[联合曲线毕业](/zh/smart-contracts/genesis/bonding-curve#lifecycle)期间创建的 LP 代币，要么在毕业时被销毁，要么被程序锁定在 Genesis 拥有的 Bucket 中。无论哪种情况，都没有钱包可以提取这部分流动性。 {% .lead %}

## 摘要

当 Genesis 联合曲线售罄并毕业到 [Raydium CPMM](/zh/smart-contracts/genesis/raydium-cpmm-graduation) 池时，由 `RaydiumCpmmBucketV2` 账户决定 LP 代币的去向：带有 `BurnLp` 扩展则销毁，否则由设为 `Never` 的锁定计划进行程序锁定。

- **新联合曲线默认销毁** — 通过 [Genesis API](/zh/api/create-launch#bonding-curve-lp-burn) 或 metaplex.com 创建的联合曲线自 2026 年 10 月 29 日起默认设置 `burnLp: true`，因此整个 LP 头寸会在毕业时被销毁
- **其余情况为程序锁定** — 在该日期之前创建的联合曲线，或设置了 `burnLp: false` 的联合曲线，会将 LP 代币保存在 Bucket 签名者 PDA 中，其 `lpLockSchedule` 的开始条件和悬崖条件均为 `Never`
- **可在链上验证** — 获取 `RaydiumCpmmBucketV2` 账户并读取 `extensions.burnLp`、`lpTokensBurned` 和 `extensions.lpLockSchedule`
- **自动发生** — 销毁或锁定在毕业指令内完成，无需手动步骤

## 毕业时 LP 代币的结果

Raydium CPMM Bucket 的配置（在创建 Bucket 时设定）决定结果。这两个选项互斥：同时设置会返回 `BurnLpConflictsWithLpLockSchedule`（263）。

| 结果 | Bucket 配置 | 毕业时发生的事 | 典型来源 |
|---------|---------------------|----------------------------|----------------|
| **销毁** | `extensions.burnLp` 为 `Some` | 铸造出的整个 LP 头寸从 Raydium 签名者处被销毁，`lpTokensBurned` 被设为 `lpTokenBalance`。不会创建 Bucket 签名者的 LP ATA | 自 2026 年 10 月 29 日起通过 Genesis API 或 metaplex.com 创建的联合曲线（`burnLp` 默认为 `true`） |
| **程序锁定** | `extensions.lpLockSchedule` 为 `Some`，且 `startCondition` 和 `cliffCondition` 为 `Never` | LP 代币被转入 Bucket 签名者的 ATA，没有任何钱包可以领取 | 2026 年 10 月 29 日之前创建的联合曲线，或设置了 `burnLp: false` 的联合曲线 |

直接用 SDK 构建的 Bucket 还可以让 LP 可领取或按计划归属；[Raydium CPMM 毕业](/zh/smart-contracts/genesis/raydium-cpmm-graduation#managing-raydium-lp-tokens)列出了所有 LP 策略。

{% callout type="note" %}
有些平台说的"销毁"其实指的是锁定。Genesis 按字面意思使用这两个术语：**被销毁**的头寸由 SPL Token 的 burn 指令摧毁，不留下任何 LP 代币；**被程序锁定**的头寸则仍存在于一个可验证的链上账户中，没有任何钱包可以访问。
{% /callout %}

## LP 代币销毁的工作方式

LP 销毁在 `graduateToRaydiumCpmmV2` 内摧毁整个 LP 头寸，因此池中的流动性永远无法被提取。

1. 联合曲线售罄（`baseTokenBalance` 降为零）
2. 毕业触发 — 累积的 SOL 和代币迁移到 Raydium CPMM 池
3. Raydium 将 LP 代币铸造到 Raydium 签名者 PDA
4. 由于 Bucket 带有 `BurnLp` 扩展，程序从 Raydium 签名者的 LP 账户中销毁全部 LP 数量
5. Bucket 记录 `lpTokenBalance`（铸造的 LP）和 `lpTokensBurned`（等于 `lpTokenBalance`）

销毁 LP 不影响创作者费用。毕业后的创作者费用来自 Raydium 的池创建者费用，而不是 LP 代币；请参阅[创作者费用](/zh/smart-contracts/genesis/creator-fees)。

使用 SDK 构建发行的开发者通过 `addRaydiumCpmmBucketV2` 的 `burnLp: true` 参数启用销毁，请参阅 [Raydium CPMM 毕业](/zh/smart-contracts/genesis/raydium-cpmm-graduation)。Genesis API 调用方通过联合曲线 `RaydiumLP` 资金流的 `burnLp` 字段控制，请参阅[联合曲线 LP 销毁](/zh/api/create-launch#bonding-curve-lp-burn)。

## LP 代币锁定的工作方式

程序锁定将 LP 代币存入由 **Bucket 签名者 PDA**（没有私钥的程序派生地址）拥有的 ATA。`RaydiumCpmmBucketV2` 账户把 `lpLockSchedule.startCondition` 和 `cliffCondition` 都设为 `{ __kind: 'Never' }`，从而阻止任何提取。

1. 联合曲线售罄（`baseTokenBalance` 降为零）
2. 毕业触发 — 累积的 SOL 和代币迁移到 Raydium CPMM 池
3. Raydium 将 LP 代币返还给 Genesis 程序
4. LP 代币被存入 Bucket 签名者的 ATA
5. `lpLockSchedule` 的开始条件和悬崖条件为 `Never`，因此 LP 代币保持程序锁定

## 在链上验证 LP 代币 {% #verifying-lp-tokens-onchain %}

获取 `RaydiumCpmmBucketV2` 账户即可看出已毕业联合曲线的 LP 是被销毁还是被程序锁定。

### 推导账户

涉及三个账户：

| 账户 | 描述 | 推导方式 |
|---------|-------------|---------------|
| **Raydium Bucket PDA** | 存储毕业状态和 LP 策略的 `RaydiumCpmmBucketV2` 账户 | `findRaydiumCpmmBucketV2Pda(umi, { genesisAccount, bucketIndex })` |
| **Bucket Signer PDA** | 在锁定路径上拥有 LP 代币 ATA 的 PDA — 没有私钥 | `findRaydiumBucketSignerPda(umi, { bucket })` |
| **Bucket Signer ATA** | 保存被程序锁定的 LP 代币的关联代币账户。销毁路径上不会创建 | 使用 Bucket 签名者 + LP mint 的标准 ATA 推导 |

### 获取并检查 Bucket

```typescript {% title="verify-lp-tokens.ts" showLineNumbers=true %}
import {
  genesis,
  findRaydiumCpmmBucketV2Pda,
  fetchRaydiumCpmmBucketV2,
  findRaydiumBucketSignerPda,
  findLpMintPda,
  RAYDIUM_CP_SWAP_PROGRAM_ID_MAINNET,
} from '@metaplex-foundation/genesis';
import { publicKey } from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';

const umi = createUmi('https://api.mainnet-beta.solana.com').use(genesis());

const genesisAccount = publicKey('YOUR_GENESIS_ACCOUNT_PUBKEY');

// 1. Derive the Raydium bucket PDA
const [raydiumBucketPda] = findRaydiumCpmmBucketV2Pda(umi, {
  genesisAccount,
  bucketIndex: 0,
});

// 2. Fetch the bucket account
const raydiumBucket = await fetchRaydiumCpmmBucketV2(umi, raydiumBucketPda);
console.log('LP token balance:', raydiumBucket.lpTokenBalance);

// 3. Burned? The BurnLp extension is set and every LP token was burned
if (raydiumBucket.extensions.burnLp.__option === 'Some') {
  console.log('LP policy: burned at graduation');
  console.log('LP tokens burned:', raydiumBucket.lpTokensBurned);
  // Expected after graduation: lpTokensBurned === lpTokenBalance
}

// 4. Program-locked? The lock schedule never opens
const lpLockSchedule = raydiumBucket.extensions.lpLockSchedule;
if (lpLockSchedule.__option === 'Some') {
  console.log('LP policy: program-locked');
  console.log('LP lock start condition:', lpLockSchedule.value.startCondition.__kind);
  console.log('LP lock cliff condition:', lpLockSchedule.value.cliffCondition.__kind);
  // Expected output: both "Never"

  // 5. Derive where the locked LP tokens are held
  const [bucketSignerPda] = findRaydiumBucketSignerPda(umi, {
    bucket: raydiumBucketPda,
  });
  const [lpMint] = findLpMintPda(umi, RAYDIUM_CP_SWAP_PROGRAM_ID_MAINNET, raydiumBucket.poolState);
  const [bucketSignerAta] = findAssociatedTokenPda(umi, {
    mint: lpMint,
    owner: bucketSignerPda,
  });

  console.log('Bucket signer (LP token owner):', bucketSignerPda);
  console.log('LP mint:', lpMint);
  console.log('Bucket signer ATA (holds LP tokens):', bucketSignerAta);
}
```

### 被销毁的 LP 头寸的预期输出

在毕业时销毁了 LP 的联合曲线会打印出相等的余额：

```
LP token balance: 123456789
LP policy: burned at graduation
LP tokens burned: 123456789
```

`lpTokensBurned` 等于 `lpTokenBalance`，证明整个 LP 头寸已在毕业时被摧毁。

### 被程序锁定的 LP 头寸的预期输出

将 LP 程序锁定的联合曲线会打印 `Never` 条件：

```
LP token balance: 123456789
LP policy: program-locked
LP lock start condition: Never
LP lock cliff condition: Never
Bucket signer (LP token owner): <PDA address>
LP mint: <LP mint address>
Bucket signer ATA (holds LP tokens): <ATA address>
```

`startCondition.__kind` 的值为 `Never` 确认不会开始归属，`cliffCondition` 为 `Never` 确认没有悬崖释放。两者合在一起，证明 LP 代币无法被提取。

## RaydiumCpmmBucketV2 账户字段

下列 `RaydiumCpmmBucketV2` 账户字段描述 LP 的结果：

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `lpTokenBalance` | `bigint` | 毕业时铸造到 Bucket 的 LP 代币数量 |
| `lpTokensBurned` | `bigint` | 累计销毁的 LP 代币 — LP 在毕业时被销毁时等于 `lpTokenBalance` |
| `lpClaimAuthority` | `Option<PublicKey>` | 可以领取或销毁 LP 代币的权限 — 未设置权限时为 `None` |
| `lpTokensClaimed` | `bigint` | 累计已领取的 LP 代币（销毁或完全锁定时为零） |
| `bucketSigner` | `PublicKey` | 拥有保存被程序锁定的 LP 代币的 ATA 的 PDA |
| `extensions.burnLp` | `Option<BurnLp>` | 毕业时销毁 LP 头寸则为 `Some` |
| `extensions.lpLockSchedule` | `Option<ClaimSchedule>` | LP 代币的归属计划 — 程序锁定时 `startCondition` 设为 `Never` |
| `poolState` | `PublicKey` | Raydium CPMM 池状态账户的地址（不是 LP mint — 需读取池状态才能获得 LP mint） |

### ClaimSchedule 字段

`lpLockSchedule` 扩展是一个具有以下字段的 `ClaimSchedule`：

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `startCondition` | `Condition` | 领取何时可以开始 — 程序锁定时为 `{ __kind: 'Never' }` |
| `duration` | `bigint` | 归属持续时间（秒）（开始为 `Never` 时无关） |
| `period` | `bigint` | 归属周期间隔（开始为 `Never` 时无关） |
| `cliffCondition` | `Condition` | 归属的悬崖条件 — LP 锁定时同样为 `{ __kind: 'Never' }` |
| `cliffAmountBps` | `number` | 悬崖解锁百分比（基点）（开始为 `Never` 时无关） |

{% callout type="note" %}
`duration`、`period` 和 `cliffAmountBps` 字段存在于 `ClaimSchedule` 结构体中，但当 `startCondition` 和 `cliffCondition` 都是 `Never` 时在功能上无关。归属和悬崖释放都无法开始。
{% /callout %}

## 注意事项

- 销毁默认值适用于自 2026 年 10 月 29 日起通过 Genesis API 或 metaplex.com 创建的联合曲线。更早创建的联合曲线保持程序锁定；结果在创建 Bucket 时就已确定，毕业后无法更改。
- 在 Genesis API 中，`burnLp` 仅适用于联合曲线发行。Launch Pool 和预售的 `RaydiumLP` 资金流不接受该字段。
- `burnLp` 和 `lpLockSchedule` 不能设置在同一个 Bucket 上（`BurnLpConflictsWithLpLockSchedule`，263）。
- 在销毁路径上不会创建 Bucket 签名者的 LP ATA，因此缺少 ATA 属于预期情况，并非错误。

## FAQ

### 毕业时 LP 代币是被销毁还是被锁定？

取决于 Raydium CPMM Bucket。当 Bucket 带有 `BurnLp` 扩展时，整个 LP 头寸会在毕业时被销毁。通过 Genesis API 或 metaplex.com 创建的联合曲线自 2026 年 10 月 29 日起默认设置该扩展。否则，LP 代币由 Bucket 签名者 PDA 持有，并由带有 `Never` 条件的锁定计划进行程序锁定。

### 有钱包可以提取已毕业联合曲线的 LP 代币吗？

没有，两种结果都不能提取。被销毁的 LP 代币已不复存在。被程序锁定的 LP 代币处于 `startCondition` 和 `cliffCondition` 均为 `Never` 的 `lpLockSchedule` 之下，没有任何指令或权限可以释放它们。

### 如何在链上验证 LP 代币的去向？

使用 Genesis SDK 获取 `RaydiumCpmmBucketV2` 账户。如果 `extensions.burnLp` 为 `Some` 且 `lpTokensBurned` 等于 `lpTokenBalance`，则 LP 已被销毁。如果 `extensions.lpLockSchedule` 为 `Some` 且 `startCondition` 与 `cliffCondition` 均为 `Never`，则 LP 被程序锁定。完整代码示例请参阅[在链上验证 LP 代币](#verifying-lp-tokens-onchain)。

### 销毁 LP 代币与程序锁定它们有什么区别？

销毁通过 SPL Token 的 burn 指令摧毁代币，将其永久移出流通。程序锁定则将代币转移到归属设为 `Never` 的 PDA，代币仍存在于链上，但没有任何钱包可以提取。两种方式都使流动性永久存在。

## 术语表

| 术语 | 定义 |
|------|------------|
| **Graduation** | 联合曲线售罄时触发的自动流程 — 将累积的 SOL 和代币迁移到 Raydium CPMM 池 |
| **LP Token** | 代表 Raydium CPMM 池份额的流动性提供者代币 |
| **BurnLp** | 在毕业时销毁整个 LP 头寸的 Raydium CPMM Bucket 扩展 |
| **Program-Locked** | 保存在没有提取路径的 PDA 所有账户中的代币 — 无法访问但可在链上验证 |
| **Bucket Signer PDA** | 拥有保存被程序锁定的 LP 代币的 ATA 的程序派生地址；没有私钥 |
| **ClaimSchedule** | 包含开始条件、持续时间、周期和悬崖的归属配置 — 用于 Raydium Bucket 定义 LP 代币的释放规则 |
| **Condition: Never** | 永远无法满足的条件变体 — 同时用作 `lpLockSchedule` 的 `startCondition` 和 `cliffCondition`，以阻止领取 LP 代币 |
| **RaydiumCpmmBucketV2** | 存储毕业后状态的 Genesis 账户，包括 Raydium 池引用、LP 代币余额、已销毁 LP 数量和 LP 策略 |
