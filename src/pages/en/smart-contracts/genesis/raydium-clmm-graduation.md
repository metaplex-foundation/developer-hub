---
title: Raydium CLMM Graduation
metaTitle: Graduate a Genesis Launch to Raydium CLMM | Metaplex
description: Add a Raydium CLMM bucket to a Genesis launch, define its concentrated liquidity positions, graduate it into a Raydium CLMM pool, and open the positions with the Genesis JavaScript SDK.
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
  - Pick a Raydium CLMM AmmConfig, a free pool seed index, and a position plan
  - Add a RaydiumClmmBucketV2 before finalizing and point the sale's SendQuoteTokenPercentage and SendStartPrice end behaviors at it
  - After the sale, run checkClmmLaunchReadiness and send the transactions from buildClmmGraduationPlan
  - Run the post-graduation crank to roll over unused base tokens and sweep undeployed tokens
howToTools:
  - Node.js
  - Umi framework
  - Genesis SDK
faqs:
  - q: What is the difference between Raydium CPMM and Raydium CLMM graduation in Genesis?
    a: CPMM graduation creates a constant-product pool and keeps the LP tokens in Genesis under a lock, burn, or claim policy. CLMM graduation creates a concentrated liquidity pool and opens up to 8 price-range positions, whose position NFTs go to the positionNftOwner wallet. Genesis does not lock CLMM liquidity.
  - q: Is the liquidity locked after CLMM graduation?
    a: No. Each opened position is a Raydium position NFT sent to the bucket's positionNftOwner, and that wallet can withdraw the liquidity and collect trading fees through Raydium. Use the CPMM bucket with an LP lock schedule or burnLp if the liquidity must be locked.
  - q: What does Raydium CLMM graduation cost?
    a: Pool creation costs only account rent, about 0.064 SOL with SPL Token mints; there is no Raydium pool creation fee. Each position costs up to about 0.166 SOL in rent and the Token Metadata fee for its position NFT. The payer of addRaydiumClmmBucketV2 pre-funds pool creation unless deferPoolCreationCost is true, and buildClmmGraduationPlan passes a payer that tops up each position open.
  - q: What happens if someone else creates a pool at my pool seed index?
    a: Graduation fails until the bucket points at a free index. checkClmmLaunchReadiness reports the collision, findAvailableClmmPoolSeedIndex finds a free index, and buildClmmGraduationPlan with repointToSeedIndex amends the bucket and graduates in the same transaction. The Genesis authority or the bucket's backend signer can sign the amendment.
  - q: Can a launch graduate to Raydium CLMM through the Metaplex API?
    a: The create-launch endpoint accepts a RaydiumClmmLP fund flow but returns 403 unless CLMM launches are enabled for your account. The Genesis program and JavaScript SDK instructions on this page have no such restriction.
---

A Raydium CLMM bucket turns part of a [Genesis](/smart-contracts/genesis) sale's proceeds into a Raydium concentrated liquidity (CLMM) pool and opens up to eight preconfigured liquidity positions around the launch price. {% .lead %}

{% callout title="What You'll Build" %}
This guide adds a `RaydiumClmmBucketV2` to a launch with three liquidity bands around the launch price, graduates it into a Raydium CLMM pool after the sale, opens every position, and sweeps leftover tokens.
{% /callout %}

## Summary

`RaydiumClmmBucketV2` receives quote tokens and a start price from a sale bucket, `graduateToRaydiumClmmV2` creates a Raydium CLMM pool at that price, and `openRaydiumClmmPositionV2` deploys the paired tokens into the bucket's preconfigured price ranges.

- Positions are defined before the sale as price ranges relative to the launch price, with a share of the graduated base and quote tokens each
- Graduation and every position open are permissionless cranks; the SDK's `buildClmmGraduationPlan` builds all of them
- Position NFTs go to the bucket's `positionNftOwner` wallet, so the liquidity is not locked by Genesis
- Applies to Genesis V2 Raydium CLMM buckets on the deployed Genesis program and `@metaplex-foundation/genesis@0.44.0`; for constant-product pools see [Raydium CPMM Graduation](/smart-contracts/genesis/raydium-cpmm-graduation)

**Jump to:** [CPMM vs CLMM](#raydium-clmm-compared-with-raydium-cpmm) · [Lifecycle](#raydium-clmm-graduation-lifecycle) · [Positions](#clmm-position-plans) · [Add the Bucket](#adding-a-raydium-clmm-bucket) · [Seed Index](#raydium-clmm-pool-seed-index) · [Graduate](#graduating-and-opening-clmm-positions) · [Amend](#amending-a-clmm-bucket-after-finalization) · [Errors](#common-raydium-clmm-errors) · [Reference](#quick-reference)

## Raydium CLMM Compared with Raydium CPMM

Raydium CLMM graduation concentrates the pool's liquidity in chosen price ranges, while [Raydium CPMM graduation](/smart-contracts/genesis/raydium-cpmm-graduation) spreads it over every price and keeps the LP tokens in Genesis.

| | Raydium CPMM bucket | Raydium CLMM bucket |
|---|---|---|
| Bucket | `RaydiumCpmmBucketV2` | `RaydiumClmmBucketV2` |
| Raydium program | CP-Swap | CLMM (concentrated liquidity) |
| Liquidity shape | Full price range | 1 to 8 positions, each a price range around the launch price |
| What Genesis receives | LP tokens, held by the bucket signer PDA | Nothing: position NFTs go to `positionNftOwner` |
| Liquidity lock | `lpLockSchedule` or `burnLp` | None; the NFT owner controls the liquidity |
| Trading fees | Collected through Genesis fee instructions | Accrue to the positions; the NFT owner collects them on Raydium |
| Pool address | Genesis-derived PDA, cannot be taken | Raydium PDA with a `poolSeedIndex`, can be taken by another pool |
| Transactions to graduate | 1 | 1 to 3 (graduate, then position opens), v0 with a lookup table |
| Graduation fires the `Graduate` time | At pool creation | When the last position opens |
| Pool creation cost | Rent + 0.15 SOL Raydium fee | Rent only (~0.064 SOL), plus up to ~0.166 SOL rent per position |

Funding is the same for both: the sale bucket's `SendQuoteTokenPercentage` and `SendStartPrice` [end behaviors](/smart-contracts/genesis/end-behaviors) deliver the quote tokens and the launch price.

## Raydium CLMM Graduation Lifecycle

A Raydium CLMM launch goes from adding the bucket to a deployed pool in five steps, all but the first of which anyone can crank.

| Step | Instruction | Who | Result |
|------|-------------|-----|--------|
| 1. Add the bucket | `addRaydiumClmmBucketV2` | Genesis authority, before `finalizeV2` | Bucket, AmmConfig, pool seed index, and position plan stored; pool creation rent pre-funded |
| 2. Fund the bucket | `triggerBehaviorsV2` on the sale bucket | Anyone, after deposits close | Quote tokens and start price delivered |
| 3. Graduate | `graduateToRaydiumClmmV2` | Anyone (plus the backend signer if set), after the start is met | Raydium CLMM pool created at the launch price |
| 4. Open positions | `openRaydiumClmmPositionV2`, once per position, in order | Anyone (plus the backend signer if set) | Liquidity deployed; position NFTs minted to `positionNftOwner`; the last open records the `Graduate` time |
| 5. Follow-up | `triggerBehaviorsV2` and `sweepRaydiumClmmBucketSignerV2` on the CLMM bucket, `triggerConditionsV2` on dependent buckets | Anyone | Unused base tokens rolled over; undeployed tokens swept to `positionNftOwner`; graduation-relative claims opened |

{% callout type="warning" %}
Trading on the pool opens as soon as graduation creates it. Positions that are not yet open can be traded against at a moved price. Send graduation together with the first two opens, as `buildClmmGraduationPlan` does, and land the rest right after; an eight-position launch fits in three transactions, which can go out as a single Jito bundle.
{% /callout %}

## CLMM Position Plans

A position plan is a list of 1 to 8 price ranges set when the bucket is added, each with a share of the graduated base tokens and of the graduated quote tokens.

- **Ranges are relative.** Each position stores a lower and upper tick offset from the graduation tick, because the launch price is unknown until the sale ends. At open time the bounds are widened to the pool's tick spacing.
- **Sidedness is enforced.** A range entirely above the launch price holds only base tokens, a range entirely below holds only quote tokens, and a range around the launch price holds both.
- **Shares must add up.** Base shares and quote shares each sum to exactly 10,000 basis points, and every funded side is at least 100 basis points.
- **Most of the pot must deploy.** The program simulates the plan and rejects one that would leave more than 10% of the pot's value undeployed (`ExcessivePlanResidue`).
- **Positions open in order**, and the last one receives whatever the earlier ones left, so a wide range around the launch price works best as the last position.

Writing ticks and shares by hand is error-prone because the pool orders the two mints by address, which flips which token funds a range above the price. The SDK's authoring helpers handle that:

| Helper | Input | Use it when |
|--------|-------|-------------|
| `clmmPositionsFromValueShares` | Percent ranges around the launch price + share of the pot's value per range | Default. "Put 60% of the value between -50% and +100%" |
| `clmmPositionsFromWeightedBands` | Percent ranges + relative liquidity depth weights | You think in liquidity depth, like a DEX range UI |
| `clmmPositionsFromPriceBands` | Price multiples + explicit base and quote shares | You need exact token splits |
| `simulateClmmDeployment` | A plan + a raise scenario | Dry-run graduation and every open without RPC |

`clmmPositionsFromValueShares` returns the plan with a `projection` that reports how closely the deployed value matches the requested shares. It throws when the request cannot be met, for example 70% of the value in a range above the launch price: graduation always pairs base and quote tokens of equal value, so at most half the value can sit on one side.

## Adding a Raydium CLMM Bucket

`addRaydiumClmmBucketV2` creates the CLMM bucket before `finalizeV2` and fixes its allocation, graduation start, AmmConfig, pool seed index, position plan, and end behaviors.

{% code-tabs-imported from="genesis/add_raydium_clmm_bucket_v2" frameworks="umi" filename="addRaydiumClmmBucketV2" /%}

### Raydium CLMM Bucket Arguments

| Argument | Required | Description |
|----------|----------|-------------|
| `ammConfig` | Yes | Raydium CLMM AmmConfig account: the pool's fee tier and tick spacing. The tick spacing is read and stored at add time. Raydium lists them at `api-v3.raydium.io/main/clmm-config` (`api-v3-devnet.raydium.io` on devnet) |
| `baseTokenAllocation` | Yes | Maximum base tokens graduation can pair. Size it like a [CPMM bucket](/smart-contracts/genesis/raydium-cpmm-graduation#raydium-bucket-arguments): sale allocation × share of proceeds sent here |
| `startCondition` | Yes | Earliest time graduation can run: `TimeAbsolute`, `TimeRelative`, or `Always`. See [Conditions](/smart-contracts/genesis/conditions) |
| `positionNftOwner` | Yes | Wallet that receives every position NFT and the swept leftovers. It controls the deployed liquidity |
| `positionCount`, `positions` | Yes | The position plan. Pass the output of `buildClmmPositionPlan`, which pads it to 8 entries |
| `poolSeedIndex` | No | Seed index of the Raydium pool address, `1` to `65534`. Defaults to `1`; pick a free one with `findAvailableClmmPoolSeedIndex` |
| `quoteMint` | No | Quote token mint. Defaults to wrapped SOL |
| `bucketIndex` | No | Index for the PDA seeds `["raydium_clmm_v2", genesisAccount, bucketIndex]`. Defaults to `0` |
| `collectFeeOn` | No | Token the pool collects trading fees in: `CollectFeeOn.Input` (default, each swap's input token), `Base`, or `Quote` |
| `dynamicFeeConfig` | No | A Raydium `DynamicFeeConfig` account. When passed, the pool is created with Raydium dynamic fees enabled |
| `backendSigner` | No | Extra co-signer required for graduation and every position open. It can also repoint the pool seed index after finalization |
| `postponableStart` | No | Lets the Genesis authority delay graduation with `postponeStartRaydiumClmmBucketV2`, with the same rules as [CPMM postponement](/smart-contracts/genesis/raydium-cpmm-graduation#postponing-graduation) |
| `deferPoolCreationCost` | No | `false` (default) pre-funds pool creation rent from this payer; `true` charges it to the `payer` passed at graduation |
| `endBehaviors` | No | Usually a `BaseTokenRollover` for unused base tokens and a `ReallocateBaseTokensOnFailure` for a failed sale, both to an [Unlocked bucket](/smart-contracts/genesis/unlocked-bucket) |

{% callout type="note" %}
Raise the compute unit limit to about 400,000 for `addRaydiumClmmBucketV2` and `updateRaydiumClmmBucketV2`: the program simulates the position plan before storing it.
{% /callout %}

After adding the bucket, point the sale bucket's `SendQuoteTokenPercentage` and `SendStartPrice` end behaviors at it, exactly as in [Funding the Raydium Bucket from the Sale](/smart-contracts/genesis/raydium-cpmm-graduation#funding-the-raydium-bucket-from-the-sale). The launch price is set the same way as for CPMM; see [Raydium Pool Starting Price](/smart-contracts/genesis/raydium-cpmm-graduation#raydium-pool-starting-price).

Until `finalizeV2`, the Genesis authority can change any of these settings with `updateRaydiumClmmBucketV2`. Changing `ammConfig` requires a new position plan, because the plan was validated against the old tick spacing.

## Raydium CLMM Pool Seed Index

The pool seed index is the number Raydium folds into the CLMM pool address, so several pools can exist for the same mint pair and AmmConfig.

Genesis creates the pool with Raydium's `CreateCustomizablePoolV2`, which is permissionless. Anyone who knows the bucket's seed index can create a pool at that address first, and graduation then fails instead of adopting a pool it did not create. The bucket stores the index, and it can be changed until graduation:

1. Choose a free index with `findAvailableClmmPoolSeedIndex` when adding the bucket. It starts at a random index, which makes collisions unlikely.
2. Before graduating, `checkClmmLaunchReadiness` reports a taken index in its `pool-seed-index` check.
3. Recover with `buildClmmGraduationPlan(umi, ctx, { repointToSeedIndex })`. It puts `updateRaydiumClmmBucketV2PostFinalize` in the graduation transaction, so the new index is not visible onchain before the pool exists.

An address that only received lamports does not count as taken; only a created Raydium pool does.

## Graduating and Opening CLMM Positions

The SDK builds graduation and every position open as an ordered list of transactions from the bucket's onchain state.

{% code-tabs-imported from="genesis/graduate_to_raydium_clmm_v2" frameworks="umi" filename="graduateToRaydiumClmmV2" /%}

The example uses four SDK helpers:

| Helper | What it does |
|--------|--------------|
| `checkClmmLaunchReadiness` | RPC preflight returning `error` and `warning` checks: `amm-config`, `pool-seed-index`, `start-price`, `quote-funding`, `graduation-amounts`, `deployment-simulation`, `base-rollover`, `graduation-rent` |
| `fetchClmmGraduationContext` | Fetches the bucket and derives the mints, pool accounts, and bucket signer accounts from chain state |
| `buildClmmGraduationPlan` | Returns `transactions`: graduation + the first 2 opens, then up to 3 opens per transaction, each with a compute unit limit and a fresh position NFT mint signer |
| `buildClmmPostGraduationCrank` | `triggerBehaviorsV2` on the CLMM bucket (base token rollover) plus `sweepRaydiumClmmBucketSignerV2` |

### Graduation Transaction Size and Lookup Tables

The graduation transactions do not fit in a legacy transaction, so they must be sent as v0 transactions with an [address lookup table](/dev-tools/umi/toolbox/address-lookup-table). Graduation plus two opens is the most that fits in one transaction, limited by Solana's 64-entry instruction trace, and a transaction with only opens fits three. Every account can be derived before graduation lands, because the SDK predicts the graduation tick from the funded amounts.

### What Graduation and Position Opens Change Onchain

Graduation and the opens update the CLMM bucket in two stages.

- `graduateToRaydiumClmmV2` moves the paired base tokens to the bucket signer, which already holds the quote tokens, creates the pool at the launch price, and records `poolState`, `graduationTick`, `graduatedBaseTokenAmount`, and `graduatedQuoteTokenAmount`.
- Each `openRaydiumClmmPositionV2` opens the next position in order, mints its position NFT to `positionNftOwner`, and increments `positionsOpened`. A position whose budget funds zero liquidity is skipped but still counted.
- The last open triggers `graduateCondition`, which makes `BucketTimes.Graduate` available to [`TimeRelative` conditions](/smart-contracts/genesis/conditions#opening-claims-at-raydium-graduation). Run `triggerConditionsV2` on dependent buckets after that.

### Post-Graduation Crank for CLMM Buckets

Two permissionless instructions clean up after the last position opens. `triggerBehaviorsV2` on the CLMM bucket runs its `BaseTokenRollover`, moving base allocation graduation did not pair. `sweepRaydiumClmmBucketSignerV2` sends tokens Raydium did not take, mostly rounding and tick-alignment leftovers, from the bucket signer to the `positionNftOwner` wallet. Both fail with `InvalidBucketState` until every position is open.

## Amending a CLMM Bucket After Finalization

`updateRaydiumClmmBucketV2PostFinalize` lets the Genesis authority change how the pool is deployed while the sale runs, up until graduation.

| Field | Genesis authority | Backend signer |
|-------|-------------------|----------------|
| `poolSeedIndex` | Yes | Yes |
| `positions` (new plan, same validation as at add time) | Yes | No (`BackendSignerSeedIndexOnly`) |
| `collectFeeOn` | Yes | No |
| `dynamicFeeConfigAction` (`0` keep, `1` disable, `2` set to the passed account) | Yes | No |

The allocation, start condition, funding, AmmConfig, and `positionNftOwner` cannot change after finalization. Once the start condition is met, a permissionless graduation can land before the amendment; bundle the amendment with graduation, or set a backend signer so that only your backend can graduate.

## Building CLMM Instructions Without the SDK Helpers

Callers that build the CLMM instructions themselves, or use an SDK older than `0.43.5`, need two account-list changes.

- `graduateToRaydiumClmmV2` no longer takes a Raydium `permission` account, since pools are created with the permissionless `CreateCustomizablePoolV2`. The accounts after `raydiumSigner` move up by one, `deriveRaydiumClmmPoolAccounts` no longer returns `permission`, and `checkClmmLaunchReadiness` no longer has a `permission-account` check.
- `openRaydiumClmmPositionV2` requires the pool's `TickArrayBitmapExtension` account (`tickArrayBitmapExtension`), returned by `deriveRaydiumClmmPositionAccounts`. A wrong address fails with `InvalidTickArrayBitmapExtension`.

The update instructions encode `collectFeeOn` as an optional `u8` (`null` keeps the stored value) and `dynamicFeeConfigAction` as a byte; pass the `dynamicFeeConfig` account only when the action is `2`. Use the `DYNAMIC_FEE_ACTION_*` constants from the SDK.

## Common Raydium CLMM Errors

Raydium CLMM errors point to an invalid position plan, a graduation attempted too early or at a taken pool address, or an amendment by the wrong signer.

| Error | Cause | Resolution |
|-------|-------|------------|
| `InvalidPositionShareBps` | Shares do not sum to 10,000 bps, a range is funded with the wrong token, or a funded side is below 100 bps | Author the plan with `clmmPositionsFromValueShares` |
| `ExcessivePlanResidue` | The plan would leave more than 10% of the pot undeployed | Match each range's funding to its shape; let the SDK helpers derive the shares |
| `InvalidTickRange`, `InvalidPositionCount` | Lower bound is not below the upper bound, or the plan has 0 or more than 8 positions | Fix the plan |
| `InvalidPoolSeedIndex` | Seed index `0` | Use an index from `1` to `65534` |
| `GraduationNotStarted` | `startCondition` is not met | Wait, or run `triggerConditionsV2` first for a `TimeRelative` start |
| `InvalidAmount` | No quote tokens or start price yet, or the paired base amount exceeds `baseTokenAllocation` | Run `triggerBehaviorsV2` on the sale bucket first. An undersized allocation cannot be fixed after `finalizeV2` |
| Graduation fails at pool creation | Another pool exists at the seed index | Repoint with `repointToSeedIndex` (see [Pool Seed Index](#raydium-clmm-pool-seed-index)) |
| `PoolNotGraduated` | A position open was sent before graduation | Send graduation first, or in the same transaction |
| `AllPositionsOpened` | Every position is already open | Continue with the post-graduation crank |
| `InvalidBucketState` | The rollover or sweep was sent before every position opened | Open the remaining positions first |
| `BucketAlreadyGraduated` | An update or amendment after the pool was created | The deployment can no longer change |
| `BackendSignerSeedIndexOnly` | The backend signer tried to amend more than the seed index | Sign with the Genesis authority |
| `MissingBackendSigner` | The bucket has a backend signer that did not sign | Pass `backendSigner` to `buildClmmGraduationPlan` |
| `InvalidTickArrayBitmapExtension` | Wrong or missing `tickArrayBitmapExtension` on a position open | Derive it with `deriveRaydiumClmmPositionAccounts`, or upgrade the SDK |
| `InvalidCollectFeeOn`, `InvalidDynamicFeeConfig` | Fee setting out of range, or the `dynamicFeeConfig` account does not match the action | Use `CollectFeeOn` and the `DYNAMIC_FEE_ACTION_*` constants |

## Quick Reference

| Item | Value |
|------|-------|
| Genesis program | `GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B` |
| Raydium CLMM (mainnet) | `CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK` |
| Raydium CLMM (devnet) | `DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH` |
| Bucket PDA seeds | `"raydium_clmm_v2"`, Genesis account, `bucketIndex` (`u8`) |
| Pool PDA seeds | `"pool"`, AmmConfig, token 0 mint, token 1 mint, `poolSeedIndex` (`u16`, little-endian) (Raydium CLMM program) |
| Positions per bucket | 1 to 8 |
| Pool creation cost | ~0.064 SOL rent with SPL Token mints (`clmmGraduationRentLamports`); no Raydium fee |
| Position open cost | Up to ~0.166 SOL (`clmmPositionRentWorstCase`) |
| Transactions | Graduate + 2 opens, then 3 opens each; v0 with an address lookup table |
| JS SDK | `@metaplex-foundation/genesis@0.44.0` |
| Last verified | 2026-12-14 |

## Notes

- Graduation, position opens, the base token rollover, and the sweep are permissionless. A backend signer, if set, must co-sign graduation and every position open; the rollover and the sweep never need it. Run them from a keeper or backend; nothing happens automatically.
- Genesis does not lock CLMM liquidity. The `positionNftOwner` wallet can withdraw it and collect trading fees through Raydium. Genesis has no CLMM fee collection instructions.
- Pool creation is permissionless on Raydium's side, so the pool seed index can be taken. Check it with `checkClmmLaunchReadiness` before graduating.
- Pass `{ env: 'devnet' }` to `checkClmmLaunchReadiness`, `fetchClmmGraduationContext`, `findAvailableClmmPoolSeedIndex`, and `deriveRaydiumClmmPoolAccounts` on devnet, and use a devnet AmmConfig.
- Launches created through the [Metaplex API](/api/create-launch) with a `RaydiumClmmLP` fund flow return `403` unless CLMM is enabled for your account. The program and SDK path on this page has no such restriction.
- The examples on this page are type-checked against `@metaplex-foundation/genesis@0.44.0`, and the example position plan was validated with the SDK's plan simulation. For the JavaScript SDK reference see [Genesis JavaScript SDK](/smart-contracts/genesis/sdk/javascript). Maintained by Metaplex Foundation.
- The program accepts a Token-2022 base mint for CLMM graduation, and the position NFT stays on the legacy SPL Token program. The SDK 0.44.0 helpers `fetchClmmGraduationContext`, `buildClmmGraduationPlan` and `buildClmmPostGraduationCrank` derive legacy SPL Token accounts, so they do not work with a Token-2022 base mint. If you build the instructions yourself, pass `baseTokenProgram` to `graduateToRaydiumClmmV2`, `openRaydiumClmmPositionV2`, `triggerBehaviorsV2` and `sweepRaydiumClmmBucketSignerV2`, and derive these accounts with the Token-2022 program: `genesisBaseTokenAccount` (graduation), `bucketSignerBaseTokenAccount` (graduation, position opens and sweep) and `positionNftOwnerBaseTokenAccount` (sweep). There is no worked example, and this path has not been run. [Building CLMM Instructions Without the SDK Helpers](#building-clmm-instructions-without-the-sdk-helpers) covers two other account-list changes, not Token-2022. See [Token-2022 base mints](/smart-contracts/genesis/sdk/javascript#token-2022-base-mints).

## FAQ

### What is the difference between Raydium CPMM and Raydium CLMM graduation in Genesis?

CPMM graduation creates a constant-product pool and keeps the LP tokens in Genesis under a lock, burn, or claim policy. CLMM graduation creates a concentrated liquidity pool and opens up to 8 price-range positions, whose position NFTs go to the `positionNftOwner` wallet. Genesis does not lock CLMM liquidity.

### Is the liquidity locked after CLMM graduation?

No. Each opened position is a Raydium position NFT sent to the bucket's `positionNftOwner`, and that wallet can withdraw the liquidity and collect trading fees through Raydium. Use the [CPMM bucket](/smart-contracts/genesis/raydium-cpmm-graduation) with an LP lock schedule or `burnLp` if the liquidity must be locked.

### What does Raydium CLMM graduation cost?

Pool creation costs only account rent, about 0.064 SOL with SPL Token mints; there is no Raydium pool creation fee. Each position costs up to about 0.166 SOL in rent and the Token Metadata fee for its position NFT. The payer of `addRaydiumClmmBucketV2` pre-funds pool creation unless `deferPoolCreationCost` is `true`, and `buildClmmGraduationPlan` passes a `payer` that tops up each position open.

### What happens if someone else creates a pool at my pool seed index?

Graduation fails until the bucket points at a free index. `checkClmmLaunchReadiness` reports the collision, `findAvailableClmmPoolSeedIndex` finds a free index, and `buildClmmGraduationPlan` with `repointToSeedIndex` amends the bucket and graduates in the same transaction. The Genesis authority or the bucket's backend signer can sign the amendment.

### Can a launch graduate to Raydium CLMM through the Metaplex API?

The [create-launch endpoint](/api/create-launch) accepts a `RaydiumClmmLP` fund flow but returns `403` unless CLMM launches are enabled for your account. The Genesis program and JavaScript SDK instructions on this page have no such restriction.
