---
title: End Behaviors
metaTitle: Genesis End Behaviors and triggerBehaviorsV2 | Metaplex
description: Reference for Genesis end behaviors — SendQuoteTokenPercentage, SendStartPrice, BaseTokenRollover, TransmitFailure, and reallocation — and when to run the permissionless triggerBehaviorsV2 crank.
created: '10-29-2026'
updated: '12-23-2026'
keywords:
  - Genesis end behaviors
  - triggerBehaviorsV2
  - SendQuoteTokenPercentage
  - SendStartPrice
  - BaseTokenRollover
  - TransmitFailure
  - ReallocateBaseTokensOnFailure
  - token launch proceeds routing
about:
  - Genesis end behaviors
  - Launch proceeds routing
  - Launch failure handling
proficiencyLevel: Advanced
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: What is an end behavior in Genesis?
    a: An end behavior is an action stored on a bucket that moves tokens or data to another bucket after the source bucket ends, such as sending sale proceeds to a treasury or to a Raydium graduation bucket. Behaviors run when someone calls triggerBehaviorsV2.
  - q: Who can call triggerBehaviorsV2?
    a: Any wallet. triggerBehaviorsV2 only requires a fee payer signature. Each behavior runs at most once because the program marks it processed. From Genesis program release 0.42.0 there is one exception. A transmitted sale failure lets an ended lock's ReallocateBaseTokensOnCancel run again.
  - q: What happens to end behaviors if a Launch Pool misses its minimum threshold?
    a: The Launch Pool enters failure mode. Only ReallocateBaseTokensOnFailure and TransmitFailure behaviors run, so deposited SOL stays in the bucket for depositor refunds.
  - q: Can I change end behaviors after finalizing?
    a: No. Configure behaviors when adding the bucket or with the matching set*BucketV2Behaviors instruction before finalizeV2. The program rejects behavior changes after finalization.
  - q: Why are there leftover base tokens after Raydium graduation?
    a: Graduation only moves the base tokens needed to match the quote tokens at the start price. Any remainder of the Raydium bucket allocation stays in Genesis until a BaseTokenRollover behavior on the Raydium bucket moves it to another bucket.
---

[Genesis](/smart-contracts/genesis) end behaviors are post-phase actions stored on a bucket, such as routing sale proceeds to a treasury or a Raydium pool, and `triggerBehaviorsV2` is the permissionless crank that executes them. {% .lead %}

## Summary

An end behavior moves quote tokens, base tokens, a price, or a failure flag from a source bucket to a destination bucket once the source bucket has ended.

- Six behavior types cover proceeds routing, graduation pricing, leftover tokens, and failure handling
- Behaviors are configured before `finalizeV2` and cannot change afterwards
- `triggerBehaviorsV2` runs every unprocessed behavior on one source bucket and needs only a fee payer
- A sale that misses its minimum threshold runs only its failure behaviors

**Jump to:** [Behavior Types](#genesis-end-behavior-types) · [Configuring](#configuring-end-behaviors) · [triggerBehaviorsV2](#running-end-behaviors-with-trigger-behaviors-v2) · [Graduation Routing](#routing-proceeds-to-raydium-graduation) · [Failure Handling](#failure-handling-with-transmit-failure)

## Genesis End Behavior Types

Genesis has six end behavior types, and each is allowed only on specific source bucket types.

| Behavior | What it does | Allowed source buckets |
|----------|--------------|------------------------|
| `SendQuoteTokenPercentage` | Sends `percentageBps` of the collected quote tokens (such as SOL) to the destination | Launch Pool, Presale, Bonding curve |
| `SendStartPrice` | Writes the sale's final price to a Raydium bucket as its pool start price | Launch Pool, Presale, Bonding curve |
| `BaseTokenRollover` | Sends `percentageBps` of the remaining base tokens to the destination | Presale, Raydium CPMM, Raydium CLMM |
| `ReallocateBaseTokensOnFailure` | Failure mode only: sends `percentageBps` of the remaining base tokens to the destination | Launch Pool, Presale, Raydium CPMM, Raydium CLMM |
| `TransmitFailure` | Failure mode only: marks a follow-on bucket as failed | Launch Pool, Presale |
| `ReallocateBaseTokensOnCancel` | Sends a canceled or completed vesting bucket's unvested remainder to the destination | Claim schedule |

The program rejects a behavior on an unsupported source bucket with `BehaviorNotSupportedForBucketType`.

### Behavior Object Shapes

Each behavior is a tagged object with a fixed `padding` length. Pass `processed: false` when configuring.

{% totem %}

```typescript {% title="endBehaviors.ts" %}
const endBehaviors = [
  { __kind: 'SendQuoteTokenPercentage', padding: Array(4).fill(0), destinationBucket, percentageBps: 8_000, processed: false },
  { __kind: 'SendStartPrice', padding: Array(6).fill(0), destinationBucket, processed: false },
  { __kind: 'BaseTokenRollover', padding: Array(4).fill(0), destinationBucket, percentageBps: 10_000, processed: false },
  { __kind: 'ReallocateBaseTokensOnFailure', padding: Array(4).fill(0), destinationBucket, percentageBps: 10_000, processed: false },
  { __kind: 'TransmitFailure', padding: Array(6).fill(0), destinationBucket, processed: false },
  { __kind: 'ReallocateBaseTokensOnCancel', padding: Array(6).fill(0), destinationBucket, processed: false },
]
```

{% /totem %}

`percentageBps` uses basis points, where `10_000` is 100%. Each `SendQuoteTokenPercentage` is calculated from the sale's total proceeds (deposits, capped at the soft cap when one is set), and each `BaseTokenRollover` from the same snapshotted balance, so two behaviors of `2_000` and `8_000` send 20% and 80% of the same amount.

A sale bucket's `SendQuoteTokenPercentage` values must total exactly `10_000`, because any unrouted share stays in the sale bucket with no exit. Genesis `main` rejects a different total at `finalizeV2` with `IncompleteQuoteRouting`; the deployed v0.41.0 program does not check it.

## Configuring End Behaviors

End behaviors are set on the source bucket with the matching `set*BucketV2Behaviors` instruction, or for Raydium CPMM and claim schedule buckets also in their `add*BucketV2` instruction, and both must happen before `finalizeV2`.

| Source bucket | Set at creation | Replace before finalize |
|---------------|-----------------|-------------------------|
| Launch Pool | `setLaunchPoolBucketV2Behaviors` after `addLaunchPoolBucketV2Base` | `setLaunchPoolBucketV2Behaviors` |
| Presale | `setPresaleBucketV2Behaviors` after `addPresaleBucketV2Base` | `setPresaleBucketV2Behaviors` |
| Raydium CPMM | `addRaydiumCpmmBucketV2({ endBehaviors })` | `setRaydiumCpmmBucketV2Behaviors` |
| Claim schedule | `addClaimScheduleBucketV2({ endBehaviors })` | `setClaimScheduleBucketV2Behaviors` |

Launch Pool and Presale buckets are created with their `Base` instruction, because the combined `addLaunchPoolBucketV2` and `addPresaleBucketV2` instructions exceed Solana's 1,232-byte transaction size limit. A destination can be a bucket that has not been created yet. Derive its PDA first, for example with `findRaydiumCpmmBucketV2Pda` or `findUnlockedBucketV2Pda`, so the buckets can reference each other in any order.

{% callout type="warning" %}
Behaviors are permanent after `finalizeV2`. Check every destination address and percentage before finalizing.
{% /callout %}

## Running End Behaviors with triggerBehaviorsV2

`triggerBehaviorsV2` executes every unprocessed behavior on one source bucket (`primaryBucket`) and marks each one processed so it can never run twice. From Genesis program release 0.42.0 there is one exception: `TransmitFailure` clears `processed` on an ended lock's `ReallocateBaseTokensOnCancel`, so that behavior can run again.

| Property | Value |
|----------|-------|
| Signer | Fee payer only (permissionless) |
| Source | One bucket per instruction (`primaryBucket`) |
| Remaining accounts | One `(destination bucket, destination quote token account)` pair per distinct destination, all writable |
| Re-running | Safe; processed behaviors are skipped |

The destination quote token account is the [associated token account](/solana/understanding-solana-accounts#associated-token-accounts-atas) for the quote mint. It is owned by the destination bucket itself, except for Raydium buckets, where it is owned by the Raydium bucket signer PDA (`findRaydiumBucketSignerPda`).

{% code-tabs-imported from="genesis/trigger_launch_pool_graduation_v2" frameworks="umi" filename="triggerBehaviorsV2" /%}

### When Each Source Bucket Can Run Behaviors

Each source bucket type accepts `triggerBehaviorsV2` only after it has ended.

| Source bucket | Ready when | Error if too early |
|---------------|------------|--------------------|
| Launch Pool | `depositEndCondition` is met | `LaunchPoolNotEnded` |
| Presale | `depositEndCondition` is met | `PresaleBucketNotEnded` |
| Bonding curve | `swapEndCondition` is met (sell-out) | `BondingCurveNotEnded` |
| Raydium CPMM | The pool has graduated, or the bucket was marked failed | `InvalidBucketState` |
| Claim schedule | `claimEndCondition` is met (cancellation, completed vesting, or a transmitted failure) | `ClaimScheduleBucketNotEnded` |

{% callout type="note" %}
Run `triggerBehaviorsV2` on the sale bucket before the team claims proceeds. Raised SOL stays in the sale bucket until its `SendQuoteTokenPercentage` behaviors run, although depositors can still claim their base tokens.
{% /callout %}

## Routing Proceeds to Raydium Graduation

A Raydium CPMM bucket needs exactly one `SendQuoteTokenPercentage` and exactly one `SendStartPrice` behavior pointing at it, both from the same source bucket.

`SendQuoteTokenPercentage` supplies the quote side of the pool, and `SendStartPrice` supplies the ratio used to size the base side. For a Launch Pool the start price is `baseTokenAllocation / quoteTokenDepositTotal`, using the soft cap amount instead of the deposit total when the pool is oversubscribed.

At graduation the base tokens paired into the pool are `quoteTokenInSigner × priceNumerator / priceDenominator`, where `quoteTokenInSigner` is the quote amount the Raydium bucket actually received. Size the Raydium bucket's `baseTokenAllocation` to the Launch Pool allocation multiplied by the percentage sent to the pool: when 20% of the proceeds go to the pool, use 20% of the Launch Pool allocation. A Launch Pool forwards proceeds without a fee by default (launch fees are charged when the creator claims proceeds, see [Protocol Fees](/smart-contracts/genesis#protocol-fees)), so graduation then pairs the whole allocation. Add a `BaseTokenRollover` behavior anyway, so rounding dust or a fee override on the sale bucket cannot strand base tokens.

{% callout type="warning" %}
Never point two sale buckets at the same Raydium bucket. `SendStartPrice` can be written only once per destination, and graduation needs a single consistent source for the quote tokens and the price.
{% /callout %}

### Recovering Unused Raydium Base Tokens with BaseTokenRollover

Base tokens in the Raydium bucket allocation that graduation did not use stay in Genesis until a `BaseTokenRollover` behavior on the Raydium bucket moves them.

Add the behavior when creating the Raydium bucket, together with a `ReallocateBaseTokensOnFailure` for the case where the sale fails (see [Failure Handling with TransmitFailure](#failure-handling-with-transmit-failure)). Then run `triggerBehaviorsV2` with the Raydium bucket as `primaryBucket` after graduation.

{% code-tabs-imported from="genesis/rollover_raydium_cpmm_base_tokens_v2" frameworks="umi" filename="baseTokenRollover" /%}

## Failure Handling with TransmitFailure

A Launch Pool or Presale with a `minimumQuoteTokenThreshold` enters failure mode when total deposits end below the threshold, and only its failure behaviors run.

In failure mode, quote tokens stay in the sale bucket so depositors can reclaim them: `refundLaunchPoolV2` for a Launch Pool and `refundPresaleV2` for a Presale. Both take the `genesisAccount`, the sale `bucket` and the `baseMint`, and return the depositor's quote tokens. The two failure behaviors handle everything downstream:

| Behavior | Effect on the destination |
|----------|---------------------------|
| `ReallocateBaseTokensOnFailure` | Moves unsold base tokens from the sale bucket to the destination, usually an Unlocked bucket |
| `TransmitFailure` → Raydium CPMM | Marks the Raydium bucket failed, so graduation is closed (`BucketLaunchFailed`) and its own `ReallocateBaseTokensOnFailure` can run |
| `TransmitFailure` → Claim schedule | Ends the vesting bucket as failed, so its `ReallocateBaseTokensOnCancel` returns the full remaining balance. From Genesis program release 0.42.0, a schedule that already ended (for example a lock canceled before the sale failed) is also marked failed, and its `ReallocateBaseTokensOnCancel` can run again to sweep the whole remaining balance; earlier releases left an ended schedule unchanged. The failure only marks the schedule and re-arms that behavior. The behavior runs when someone calls `triggerBehaviorsV2` with the lock as `primaryBucket`, after the sale's own trigger |
| `TransmitFailure` → Unlocked | Opens the Unlocked bucket's claim immediately, bypassing its claim start condition |

The `ReallocateBaseTokensOnFailure` behaviors on a threshold sale must total exactly `10_000` bps, because each one is a share of the same base allocation and any remainder would stay in the failed bucket. Genesis `main` rejects a threshold sale at `finalizeV2` with `MissingFailureReallocationBehavior` when it has no such behavior, and with `IncompleteFailureReallocation` when the total is not `10_000`; the deployed v0.41.0 program checks neither.

{% code-tabs-imported from="genesis/launch_pool_failure_handling_v2" frameworks="umi" filename="launchPoolFailureHandling" /%}

{% callout type="warning" %}
Give every Raydium CPMM bucket that can receive `TransmitFailure` its own `ReallocateBaseTokensOnFailure`. A failed Raydium bucket skips `BaseTokenRollover`, so that behavior is the only way its base tokens can leave, and behaviors cannot be added after `finalizeV2`. After the sale's behaviors run, call `triggerBehaviorsV2` a second time with the Raydium bucket as `primaryBucket` to move its allocation.
{% /callout %}

{% callout type="note" %}
An Unlocked bucket that receives late rollover or failure credits should use `createNeverCondition()` as its `claimEndCondition`. Base tokens credited after a closed claim window can never be claimed.
{% /callout %}

## Common End Behavior Errors

End behavior errors identify an unsupported behavior, a mismatched remaining-account list, or a source bucket that has not ended yet.

| Error | Cause | Resolution |
|-------|-------|------------|
| `BehaviorNotSupportedForBucketType` | The behavior is not allowed on that source bucket | Use a source from the [behavior table](#genesis-end-behavior-types) |
| `InvalidRemainingAccountsLength` | Remaining accounts are not `(bucket, quote token account)` pairs | Pass exactly one pair per destination |
| `InvalidSecondaryBucket` | A remaining account is not a valid destination bucket | Pass the destination bucket PDA from the behavior |
| `InvalidAtaDerivation` | The destination quote token account is not the canonical ATA | Derive it with `findAssociatedTokenPda` using the correct owner |
| `LaunchPoolNotEnded` | The Launch Pool deposit window is still open | Wait for `depositEndCondition` |
| `StartPriceAlreadySet` | A second `SendStartPrice` targeted the same Raydium bucket | Use one sale bucket per Raydium bucket |
| `InvalidTokenAccountProgramOwner` | A destination's quote token account does not exist, for example a wrapped SOL ATA closed by a claim | Recreate the ATA with `createIdempotentAssociatedToken` from `@metaplex-foundation/mpl-toolbox` before the trigger |
| `IncompleteQuoteRouting` | At `finalizeV2`, a sale bucket's `SendQuoteTokenPercentage` values do not total exactly `10_000` (Genesis `main` only, not in v0.41.0) | Route 100% of proceeds across the destinations |
| `MissingFailureReallocationBehavior` | At `finalizeV2`, a Launch Pool or Presale with a `minimumQuoteTokenThreshold` has no `ReallocateBaseTokensOnFailure` (Genesis `main` only, not in v0.41.0) | Add a `ReallocateBaseTokensOnFailure` to an Unlocked bucket before finalizing |
| `IncompleteFailureReallocation` | At `finalizeV2`, a threshold sale bucket's `ReallocateBaseTokensOnFailure` values do not total exactly `10_000` (Genesis `main` only, not in v0.41.0) | Reallocate 100% of the base allocation across the destinations |
| `MissingCancelReallocationBehavior` | At `finalizeV2`, a `cancelable` or `cancelableByRecipient` claim schedule has no `ReallocateBaseTokensOnCancel` (Genesis `main` only, not in v0.41.0) | Add a `ReallocateBaseTokensOnCancel` to an Unlocked bucket before finalizing |

## Notes

- `SendQuoteTokenPercentage`, `BaseTokenRollover`, and `ReallocateBaseTokensOnCancel` move token balances only. `ReallocateBaseTokensOnFailure` also moves allocation: it debits the source bucket's `baseTokenAllocation` and credits the destination's.
- A bucket can carry several behaviors of the same type with different destinations, for example to split proceeds. Two exceptions: a Raydium bucket accepts exactly one `SendQuoteTokenPercentage` and one `SendStartPrice`, and a claim schedule bucket allows at most one `ReallocateBaseTokensOnCancel`.
- With a wrapped SOL quote mint, claiming an Unlocked bucket closes its quote token account. Recreate the ATA before any `triggerBehaviorsV2` that lists that bucket as a destination, including base-token rollovers and failure reallocations: the instruction checks every destination's quote token account and returns `InvalidTokenAccountProgramOwner` for a closed one.
- Fees that apply when proceeds leave a sale bucket are listed in [Protocol Fees](/smart-contracts/genesis#protocol-fees).
- Examples were run on devnet with `@metaplex-foundation/genesis@0.44.0` against the deployed Genesis program release `genesis v0.41.0` (`GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B`). Source: [metaplex-foundation/genesis](https://github.com/metaplex-foundation/genesis).

## FAQ

### What is an end behavior in Genesis?

An end behavior is an action stored on a bucket that moves tokens or data to another bucket after the source bucket ends, such as sending sale proceeds to a treasury or to a Raydium graduation bucket. Behaviors run when someone calls `triggerBehaviorsV2`.

### Who can call triggerBehaviorsV2?

Any wallet. `triggerBehaviorsV2` only requires a fee payer signature. Each behavior runs at most once because the program marks it processed. From Genesis program release 0.42.0 there is one exception: `TransmitFailure` clears `processed` on an ended lock's `ReallocateBaseTokensOnCancel`, so that behavior can run again.

### What happens to end behaviors if a Launch Pool misses its minimum threshold?

The Launch Pool enters failure mode. Only `ReallocateBaseTokensOnFailure` and `TransmitFailure` behaviors run, so deposited SOL stays in the bucket for depositor refunds.

### Can I change end behaviors after finalizing?

No. Configure behaviors when adding the bucket or with the matching `set*BucketV2Behaviors` instruction before `finalizeV2`. The program rejects behavior changes after finalization.

### Why are there leftover base tokens after Raydium graduation?

Graduation only moves the base tokens needed to match the quote tokens at the start price. Any remainder of the Raydium bucket allocation stays in Genesis until a `BaseTokenRollover` behavior on the Raydium bucket moves it to another bucket.

## Glossary

| Term | Definition |
|------|------------|
| **End behavior** | An action stored on a source bucket that runs after the bucket ends |
| **Source bucket** | The bucket whose behaviors run, passed as `primaryBucket` |
| **Destination bucket** | The bucket that receives tokens, a price, or a failure flag |
| **Failure mode** | The state of a sale that ended below its `minimumQuoteTokenThreshold` |
| **Start price** | The `priceNumerator / priceDenominator` ratio a Raydium bucket uses to size the pool |
| **Processed flag** | Per-behavior marker that prevents a behavior from running twice. From release 0.42.0, `TransmitFailure` clears it on an ended lock's `ReallocateBaseTokensOnCancel` |
