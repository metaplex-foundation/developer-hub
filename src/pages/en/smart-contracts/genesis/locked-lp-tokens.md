---
title: Locked LP Tokens
metaTitle: Burned and Locked LP Tokens on Graduation | Genesis Bonding Curve | Metaplex
description: When a Genesis bonding curve graduates, the Raydium CPMM LP tokens are either burned at graduation (the default for bonding curves) or program-locked in a Genesis bucket. Learn which applies and how to verify it onchain.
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
  - q: Are LP tokens burned or locked during graduation?
    a: It depends on the Raydium CPMM bucket. When the bucket has the BurnLp extension, the whole LP position is burned at graduation. Bonding curves created through the Genesis API or metaplex.com set it by default since October 29, 2026. Otherwise the LP tokens are held by the bucket signer PDA, and a lock schedule with Never conditions program-locks them.
  - q: Can any wallet withdraw the LP tokens of a graduated bonding curve?
    a: No, for both outcomes. Burned LP tokens no longer exist. Program-locked LP tokens sit under an lpLockSchedule whose startCondition and cliffCondition are Never, so no instruction or authority can release them.
  - q: How can I verify what happened to the LP tokens onchain?
    a: Fetch the RaydiumCpmmBucketV2 account with the Genesis SDK. If extensions.burnLp is Some and lpTokensBurned equals lpTokenBalance, the LP was burned. If extensions.lpLockSchedule is Some with startCondition and cliffCondition both Never, the LP is program-locked.
  - q: What is the difference between burning LP tokens and program-locking them?
    a: Burning destroys the tokens with an SPL Token burn instruction, permanently removing them from circulation. Program-locking transfers them to a PDA with vesting set to Never, so the tokens still exist onchain but no wallet can withdraw them. Both make the liquidity permanent.
---

LP tokens created during [bonding curve graduation](/smart-contracts/genesis/bonding-curve#lifecycle) are either burned at graduation or program-locked in a Genesis-owned bucket. In both cases no wallet can withdraw the liquidity. {% .lead %}

## Summary

When a Genesis bonding curve sells out and graduates into a [Raydium CPMM](/smart-contracts/genesis/raydium-cpmm-graduation) pool, the `RaydiumCpmmBucketV2` account decides what happens to the LP tokens: the `BurnLp` extension burns them, and otherwise a lock schedule set to `Never` program-locks them.

- **Burned by default for new bonding curves** — bonding curves created through the [Genesis API](/api/create-launch#bonding-curve-lp-burn) or metaplex.com set `burnLp: true` by default since October 29, 2026, so the full LP position is burned at graduation
- **Program-locked otherwise** — bonding curves created before that date, or with `burnLp: false`, hold the LP tokens in a bucket signer PDA whose `lpLockSchedule` start and cliff conditions are `Never`
- **Verifiable onchain** — fetch the `RaydiumCpmmBucketV2` account and read `extensions.burnLp`, `lpTokensBurned` and `extensions.lpLockSchedule`
- **Happens automatically** — the burn or the lock happens inside the graduation instruction with no manual step

## LP Token Outcomes at Graduation

The Raydium CPMM bucket's configuration, set when the bucket is created, decides the outcome. The two options are mutually exclusive: setting both returns `BurnLpConflictsWithLpLockSchedule` (263).

| Outcome | Bucket configuration | What happens at graduation | Typical source |
|---------|---------------------|----------------------------|----------------|
| **Burned** | `extensions.burnLp` is `Some` | The entire minted LP position is burned from the Raydium signer; `lpTokensBurned` is set to `lpTokenBalance`. The bucket signer's LP ATA is never created | Bonding curves created through the Genesis API or metaplex.com since October 29, 2026 (`burnLp` defaults to `true`) |
| **Program-locked** | `extensions.lpLockSchedule` is `Some` with `startCondition` and `cliffCondition` set to `Never` | LP tokens are transferred to the bucket signer's ATA, where no wallet can claim them | Bonding curves created before October 29, 2026, or with `burnLp: false` |

A bucket built directly with the SDK can also leave the LP claimable or vesting; [Raydium CPMM Graduation](/smart-contracts/genesis/raydium-cpmm-graduation#managing-raydium-lp-tokens) lists every LP policy.

{% callout type="note" %}
Some platforms say "burning" when they mean locking. Genesis uses both terms literally: a **burned** position is destroyed with an SPL Token burn instruction and leaves no LP tokens behind, while a **program-locked** position still exists in a verifiable onchain account that no wallet can access.
{% /callout %}

## How LP Token Burning Works

LP burning destroys the whole LP position inside `graduateToRaydiumCpmmV2`, so the pool's liquidity can never be withdrawn.

1. Bonding curve sells out (`baseTokenBalance` reaches zero)
2. Graduation fires — accumulated SOL and tokens migrate to a Raydium CPMM pool
3. Raydium mints the LP tokens to the Raydium signer PDA
4. Because the bucket has the `BurnLp` extension, the program burns the entire LP amount from the Raydium signer's LP account
5. The bucket records `lpTokenBalance` (LP minted) and `lpTokensBurned` (equal to `lpTokenBalance`)

Burning the LP does not affect creator fees. Post-graduation creator fees come from Raydium's pool-creator fee, not from the LP tokens; see [Creator Fees](/smart-contracts/genesis/creator-fees).

Developers building launches with the SDK enable the burn with the `burnLp: true` argument of `addRaydiumCpmmBucketV2`; see [Raydium CPMM Graduation](/smart-contracts/genesis/raydium-cpmm-graduation). Genesis API callers control it with the `burnLp` field of the bonding curve's `RaydiumLP` fund flow; see [Bonding Curve LP Burn](/api/create-launch#bonding-curve-lp-burn).

## How LP Token Locking Works

Program-locking deposits the LP tokens into an ATA owned by a **bucket signer PDA**, a program-derived address with no private key. The `RaydiumCpmmBucketV2` account sets both `lpLockSchedule.startCondition` and `cliffCondition` to `{ __kind: 'Never' }`, preventing any withdrawal.

1. Bonding curve sells out (`baseTokenBalance` reaches zero)
2. Graduation fires — accumulated SOL and tokens migrate to a Raydium CPMM pool
3. Raydium returns LP tokens to the Genesis program
4. LP tokens are deposited into the bucket signer's ATA
5. The `lpLockSchedule` start and cliff conditions are `Never`, so the LP tokens stay program-locked

## Verifying LP Tokens Onchain

Fetching the `RaydiumCpmmBucketV2` account shows whether a graduated bonding curve's LP was burned or program-locked.

### Deriving the Accounts

Three accounts are involved:

| Account | Description | How to Derive |
|---------|-------------|---------------|
| **Raydium Bucket PDA** | The `RaydiumCpmmBucketV2` account storing graduation state and the LP policy | `findRaydiumCpmmBucketV2Pda(umi, { genesisAccount, bucketIndex })` |
| **Bucket Signer PDA** | The PDA that owns the LP token ATA on the lock path — has no private key | `findRaydiumBucketSignerPda(umi, { bucket })` |
| **Bucket Signer ATA** | The associated token account holding program-locked LP tokens. Not created on the burn path | Standard ATA derivation using the bucket signer + LP mint |

### Fetching and Checking the Bucket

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

### Expected Output for a Burned LP Position

A bonding curve that burned its LP at graduation prints matching balances:

```
LP token balance: 123456789
LP policy: burned at graduation
LP tokens burned: 123456789
```

`lpTokensBurned` equal to `lpTokenBalance` proves that the whole LP position was destroyed at graduation.

### Expected Output for a Program-Locked LP Position

A bonding curve that program-locked its LP prints `Never` conditions:

```
LP token balance: 123456789
LP policy: program-locked
LP lock start condition: Never
LP lock cliff condition: Never
Bucket signer (LP token owner): <PDA address>
LP mint: <LP mint address>
Bucket signer ATA (holds LP tokens): <ATA address>
```

The `startCondition.__kind` value of `Never` confirms that no vesting begins, and the `cliffCondition` of `Never` confirms there is no cliff release. Together they prove the LP tokens cannot be withdrawn.

## RaydiumCpmmBucketV2 Account Fields

The `RaydiumCpmmBucketV2` account fields below describe the LP outcome:

| Field | Type | Description |
|-------|------|-------------|
| `lpTokenBalance` | `bigint` | Number of LP tokens minted to the bucket at graduation |
| `lpTokensBurned` | `bigint` | Cumulative LP tokens burned — equal to `lpTokenBalance` when the LP was burned at graduation |
| `lpClaimAuthority` | `Option<PublicKey>` | Authority that could claim or burn LP tokens — `None` when no authority is set |
| `lpTokensClaimed` | `bigint` | Cumulative LP tokens claimed (zero when burned or fully locked) |
| `bucketSigner` | `PublicKey` | PDA that owns the ATA holding program-locked LP tokens |
| `extensions.burnLp` | `Option<BurnLp>` | `Some` when graduation burns the LP position |
| `extensions.lpLockSchedule` | `Option<ClaimSchedule>` | Vesting schedule for LP tokens — `startCondition` set to `Never` for a program lock |
| `poolState` | `PublicKey` | Address of the Raydium CPMM pool state account (not the LP mint — read the pool state to obtain the LP mint) |

### ClaimSchedule Fields

The `lpLockSchedule` extension is a `ClaimSchedule` with these fields:

| Field | Type | Description |
|-------|------|-------------|
| `startCondition` | `Condition` | When claims can begin — `{ __kind: 'Never' }` for program lock |
| `duration` | `bigint` | Vesting duration in seconds (irrelevant when start is `Never`) |
| `period` | `bigint` | Vesting period interval (irrelevant when start is `Never`) |
| `cliffCondition` | `Condition` | Cliff condition for vesting — also `{ __kind: 'Never' }` for LP lock |
| `cliffAmountBps` | `number` | Cliff unlock percentage in basis points (irrelevant when start is `Never`) |

{% callout type="note" %}
The `duration`, `period`, and `cliffAmountBps` fields are present in the `ClaimSchedule` struct but are functionally irrelevant when both `startCondition` and `cliffCondition` are `Never`. Neither vesting nor cliff release can begin.
{% /callout %}

## Notes

- The burn default applies to bonding curves created through the Genesis API or metaplex.com from October 29, 2026. Bonding curves created earlier keep their program lock; the outcome is fixed when the bucket is created and cannot change after graduation.
- `burnLp` applies only to bonding curve launches in the Genesis API. Launch pool and presale `RaydiumLP` fund flows do not accept it.
- `burnLp` and an `lpLockSchedule` cannot be set on the same bucket (`BurnLpConflictsWithLpLockSchedule`, 263).
- On the burn path the bucket signer's LP ATA is never created, so a missing ATA is expected and not an error.

## FAQ

### Are LP tokens burned or locked during graduation?

It depends on the Raydium CPMM bucket. When the bucket has the `BurnLp` extension, the whole LP position is burned at graduation. Bonding curves created through the Genesis API or metaplex.com set it by default since October 29, 2026. Otherwise the LP tokens are held by the bucket signer PDA, and a lock schedule with `Never` conditions program-locks them.

### Can any wallet withdraw the LP tokens of a graduated bonding curve?

No, for both outcomes. Burned LP tokens no longer exist. Program-locked LP tokens sit under an `lpLockSchedule` whose `startCondition` and `cliffCondition` are `Never`, so no instruction or authority can release them.

### How can I verify what happened to the LP tokens onchain?

Fetch the `RaydiumCpmmBucketV2` account with the Genesis SDK. If `extensions.burnLp` is `Some` and `lpTokensBurned` equals `lpTokenBalance`, the LP was burned. If `extensions.lpLockSchedule` is `Some` with `startCondition` and `cliffCondition` both `Never`, the LP is program-locked. See [Verifying LP Tokens Onchain](#verifying-lp-tokens-onchain) for the full code example.

### What is the difference between burning LP tokens and program-locking them?

Burning destroys the tokens with an SPL Token burn instruction, permanently removing them from circulation. Program-locking transfers them to a PDA with vesting set to `Never`, so the tokens still exist onchain but no wallet can withdraw them. Both make the liquidity permanent.

## Glossary

| Term | Definition |
|------|------------|
| **Graduation** | The automatic process triggered when a bonding curve sells out — migrates accumulated SOL and tokens into a Raydium CPMM pool |
| **LP Token** | Liquidity provider token representing a share of a Raydium CPMM pool |
| **BurnLp** | The Raydium CPMM bucket extension that burns the entire LP position at graduation |
| **Program-Locked** | Tokens held in a PDA-owned account with no withdrawal path — inaccessible but verifiable onchain |
| **Bucket Signer PDA** | A program-derived address that owns the ATA holding program-locked LP tokens; has no private key |
| **ClaimSchedule** | A vesting configuration with start condition, duration, period, and cliff — used on the Raydium bucket to define LP token release rules |
| **Condition: Never** | A condition variant that can never be satisfied — used as both the `startCondition` and `cliffCondition` on `lpLockSchedule` to prevent LP token claims |
| **RaydiumCpmmBucketV2** | The Genesis account that stores post-graduation state including the Raydium pool reference, LP token balance, burned LP count and LP policy |
