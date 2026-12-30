---
title: Launch Pool
metaTitle: Launch Pool | Metaplex CLI
description: Create a launch pool bucket, deposit, withdraw, transition, and claim tokens using the Metaplex CLI.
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
  - q: How are tokens distributed in a launch pool?
    a: Tokens are distributed proportionally. If you deposited 10% of total quote tokens in the pool, you receive 10% of the bucket's base token allocation.
  - q: Can I withdraw after depositing?
    a: Yes, but only during the deposit period. After the deposit window closes, withdrawals are no longer possible.
  - q: What are end behaviors?
    a: End behaviors forward collected quote tokens from a launch pool to destination buckets (usually unlocked buckets) after the deposit period ends. The endBehavior flag is required and its percentages must total 10000 bps. Use the transition command to execute them.
  - q: What is a claim schedule?
    a: A claim schedule adds vesting to token claims — tokens are released gradually over time instead of all at once, with optional cliff periods.
  - q: What does the softCap flag do?
    a: The softCap flag caps the quote tokens a launch pool keeps. Deposits above the cap are still accepted and the launch still succeeds, but the excess is refunded pro-rata with the refund command. Token allocation is unaffected.
  - q: What is the difference between softCap and minimumQuoteTokenThreshold?
    a: softCap is a ceiling and never causes a launch to fail. minimumQuoteTokenThreshold is a floor — if deposits fall below it the launch fails and depositors can take a full refund. minimumQuoteTokenThreshold requires failureReallocation flags totalling 10000 bps. They can be used together, and softCap must be greater than or equal to minimumQuoteTokenThreshold.
  - q: What does the failureReallocation flag do?
    a: failureReallocation names the bucket or buckets that receive the launch pool's base tokens if the raise misses minimumQuoteTokenThreshold. It is required with minimumQuoteTokenThreshold, and its percentages must total 10000 bps, or the Genesis program refuses to finalize the launch.
  - q: When can the refund command be used?
    a: Only after the deposit window closes, and only when the launch missed its minimum quote token threshold or exceeded its soft cap. In any other case the command reports that the pool is not refundable.
---

{% callout title="What You'll Do" %}
Run the full launch pool lifecycle from the CLI:
- Add a launch pool bucket with allocation and time windows
- Configure optional penalties, vesting, and allowlists
- Deposit, withdraw, transition, and claim tokens
{% /callout %}

## Summary

A launch pool collects deposits during a window and distributes tokens proportionally. This page covers the full launch pool lifecycle — from creating the bucket to claiming tokens.

- **Distribution**: Proportional — your share of deposits determines your share of tokens
- **Commands**: `bucket add-launch-pool`, `bucket set-behaviors`, `deposit`, `withdraw`, `transition`, `claim`, `refund`
- **Required routing**: `--endBehavior` must send 100% (10000 bps) of the raised quote tokens to other buckets, or the Genesis program refuses to finalize
- **Optional features**: Soft cap, minimum threshold (with `--failureReallocation`), deposit/withdraw penalties, bonus schedules, claim vesting, allowlists
- **Quote token**: Wrapped SOL by default — wrap SOL before depositing

{% callout type="note" %}
This page covers launch pool buckets only. Presale and unlocked buckets, Genesis account creation and finalization are covered on their own CLI pages.
{% /callout %}

**Jump to:** [Add Bucket](#add-launch-pool-bucket) · [Soft Cap](#soft-cap-and-minimum-threshold) · [Deposit](#deposit) · [Withdraw](#withdraw) · [Transition](#transition) · [Claim](#claim) · [Refund](#refund) · [Full Lifecycle](#full-lifecycle-example) · [Common Errors](#common-errors) · [FAQ](#faq)

## Add Launch Pool Bucket

The `mplx genesis bucket add-launch-pool` command adds a launch pool bucket to a Genesis account, together with the [end behaviors](/smart-contracts/genesis/end-behaviors) that route its raised quote tokens.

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
`--endBehavior` is required, and its percentages must total exactly `10000` bps. The Genesis program refuses to finalize a launch whose launch pool routes less or more than 100% of its raised quote tokens (`IncompleteQuoteRouting`, error 277).

The destination is usually an [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket). Before it sends anything, the CLI reads each destination:

- An existing account must be a bucket of this Genesis account: an unlocked or Raydium bucket for `--endBehavior`, and an unlocked bucket for `--failureReallocation`. Otherwise the command fails.
- A destination that does not exist yet only prints a warning, so you can add that bucket afterwards. Finalize fails until it exists.

If the launch pool is created but setting its behaviors fails, the command prints a warning with the [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) command to retry.
{% /callout %}

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--allocation <string>` | `-a` | Base token allocation in base units | Yes |
| `--depositStart <string>` | | Unix timestamp when deposits open | Yes |
| `--depositEnd <string>` | | Unix timestamp when deposits close | Yes |
| `--claimStart <string>` | | Unix timestamp when claims open | Yes |
| `--claimEnd <string>` | | Unix timestamp when claims close | Yes |
| `--bucketIndex <integer>` | `-b` | Bucket index (default: 0) | No |
| `--endBehavior <string>` | | Where the raised quote tokens go. Format: `<destinationBucketAddress>:<percentageBps>` where `10000` = 100%. Each value must be an integer from 1 to 10000. Can be specified multiple times; must total `10000` | Yes |
| `--minimumDeposit <string>` | | Minimum deposit per transaction in base units | No |
| `--depositLimit <string>` | | Maximum deposit per user in base units | No |
| `--minimumQuoteTokenThreshold <string>` | | Floor: minimum total quote tokens required for the bucket to succeed. Requires `--failureReallocation` | No |
| `--failureReallocation <string>` | | Where the base tokens go if the raise fails. Format: `<destinationBucketAddress>:<percentageBps>`. Each value must be an integer from 1 to 10000. Can be specified multiple times; must total `10000` | With `--minimumQuoteTokenThreshold` |
| `--softCap <string>` | | Ceiling: maximum total quote tokens the bucket keeps. Deposits above this are refunded pro-rata | No |
| `--depositPenalty <json>` | | Penalty schedule JSON | No |
| `--withdrawPenalty <json>` | | Withdraw penalty schedule JSON (same format as depositPenalty) | No |
| `--bonusSchedule <json>` | | Bonus schedule JSON | No |
| `--claimSchedule <json>` | | Claim vesting schedule JSON | No |
| `--allowlist <json>` | | Allowlist configuration JSON | No |

### JSON Option Formats

**Penalty schedule** (deposit or withdraw):
```json {% title="Penalty schedule format" %}
{"slopeBps":0,"interceptBps":200,"maxBps":200,"startTime":0,"endTime":0}
```

**Bonus schedule**:
```json {% title="Bonus schedule format" %}
{"slopeBps":0,"interceptBps":0,"maxBps":0,"startTime":0,"endTime":0}
```

**Claim vesting schedule**:
```json {% title="Claim schedule format" %}
{"startTime":0,"endTime":0,"period":0,"cliffTime":0,"cliffAmountBps":0}
```

**Allowlist**:
```json {% title="Allowlist format" %}
{"merkleTreeHeight":10,"merkleRoot":"<hex>","endTime":0,"quoteCap":0}
```

### Examples

1. Basic launch pool routing all proceeds to one unlocked bucket:
```bash {% title="Basic launch pool" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

2. With split end behaviors and minimum deposit:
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

3. With claim vesting:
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

4. With a floor and a ceiling:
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

## Soft Cap and Minimum Threshold

The `--softCap` flag caps the quote tokens a launch pool keeps, and `--minimumQuoteTokenThreshold` sets the minimum it must raise to succeed. Both are optional, both are denominated in quote token quantum units (lamports for wrapped SOL), and they can be used together. A threshold also requires `--failureReallocation`.

| Flag | Role | Effect when breached |
|------|------|----------------------|
| `--minimumQuoteTokenThreshold` | Floor | Launch fails; every depositor can take a full refund |
| `--softCap` | Ceiling | Launch still succeeds; the excess above the cap is refunded pro-rata |

{% callout type="warning" %}
`--minimumQuoteTokenThreshold` requires one or more `--failureReallocation <destinationBucketAddress>:<percentageBps>` values totalling exactly `10000` bps. They name the bucket or buckets that receive the launch pool's base tokens if the raise fails, usually an unlocked bucket. Without them the Genesis program refuses to finalize the launch (`MissingFailureReallocationBehavior`, error 278, or `IncompleteFailureReallocation`, error 280), so the CLI rejects the command before sending any transaction. See [failure handling](/smart-contracts/genesis/end-behaviors#failure-handling-with-transmit-failure) for the underlying behavior.
{% /callout %}

A soft cap does not reject deposits at the cap. Deposits continue to be accepted for the whole window, the full base token allocation is still distributed proportionally, and only the excess quote tokens are returned. The effective price is therefore capped at `softCap / allocation` no matter how far deposits overshoot.

{% callout type="note" %}
`--softCap` must be greater than zero and greater than or equal to `--minimumQuoteTokenThreshold`. The CLI checks both before sending the transaction, so a misconfiguration fails immediately rather than returning `InvalidSoftCap` or `SoftCapBelowThreshold` from the program.
{% /callout %}

For the underlying protocol behaviour, including the pro-rata refund math and how a soft cap affects Raydium graduation pricing, see [Launch Pool Soft Cap](/smart-contracts/genesis/launch-pool#launch-pool-soft-cap).

## Deposit

The `mplx genesis deposit` command deposits quote tokens into a launch pool bucket during the deposit window. If using SOL as the quote token, wrap it first.

```bash {% title="Deposit into launch pool" %}
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--amount <string>` | `-a` | Amount of quote tokens in base units (e.g. lamports) | Yes |
| `--bucketIndex <integer>` | `-b` | Index of the launch pool bucket (default: 0) | No |

### Examples

1. Wrap SOL and deposit 10 SOL:
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## Withdraw

The `mplx genesis withdraw` command withdraws quote tokens from a launch pool bucket. Only available during the deposit period.

```bash {% title="Withdraw from launch pool" %}
mplx genesis withdraw <GENESIS_ADDRESS> --amount 5000000000 --bucketIndex 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--amount <string>` | `-a` | Amount of quote tokens to withdraw in base units | Yes |
| `--bucketIndex <integer>` | `-b` | Index of the launch pool bucket (default: 0) | No |

## Transition

The `mplx genesis transition` command executes end behaviors after the deposit period closes, moving collected quote tokens to destination buckets.

```bash {% title="Transition end behaviors" %}
mplx genesis transition <GENESIS_ADDRESS> --bucketIndex 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--bucketIndex <integer>` | `-b` | Index of the launch pool bucket | Yes |

### Notes

- Must be called after the deposit period ends
- Executes the end behaviors set with `--endBehavior`, which every launch pool has
- If the raise missed `--minimumQuoteTokenThreshold`, the same command moves the bucket's base tokens to the `--failureReallocation` destinations

## Claim

The `mplx genesis claim` command claims base tokens from a launch pool bucket. Users receive tokens proportional to their deposit.

```bash {% title="Claim from launch pool" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--bucketIndex <integer>` | `-b` | Index of the launch pool bucket (default: 0) | No |
| `--recipient <string>` | | Recipient address for claimed tokens (default: signer) | No |

### Examples

1. Claim to your own wallet:
```bash {% title="Claim to self" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. Claim to a different wallet:
```bash {% title="Claim to another wallet" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## Refund

The `mplx genesis refund` command returns quote tokens to a depositor after the deposit window closes. It takes no amount flag — the program derives the refundable amount.

```bash {% title="Refund a launch pool deposit" %}
mplx genesis refund <GENESIS_ADDRESS> --bucketIndex 0
```

Refunds are only available in two cases, and the command reports which one applied:

| Case | Refund | Effect on tokens |
|------|--------|------------------|
| Launch missed `--minimumQuoteTokenThreshold` | Full deposit | No tokens were claimable |
| Launch exceeded `--softCap` | Excess above the cap only | Token allocation unaffected |

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--bucketIndex <integer>` | `-b` | Index of the launch pool bucket (default: 0) | No |
| `--recipient <string>` | | Depositor being refunded (default: signer) | No |

### Notes

- Only the payer must sign, so a refund can be cranked on another wallet's behalf with `--recipient`.
- No fee or penalty is applied to a refund.
- An excess refund can be run before or after `mplx genesis claim` — the order does not matter.
- Each deposit can only be refunded once.
- If the pool met its floor and stayed under its cap, the command reports that the pool is not refundable rather than sending a transaction.

## Full Lifecycle Example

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

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Deposit period not active | Current time is outside `depositStart`–`depositEnd` | Check timestamps with `genesis bucket fetch` |
| Claim period not active | Claiming before `claimStart` | Wait until after the claim start timestamp |
| Withdrawal period ended | Trying to withdraw after deposit window closed | Withdrawals are only available during the deposit period |
| No wrapped SOL | Depositing native SOL instead of wrapped | Run `mplx toolbox sol wrap <amount>` first |
| Below minimum deposit | Deposit amount is less than `minimumDeposit` | Increase the deposit amount to meet the minimum |
| Exceeds deposit limit | User's total deposits exceed `depositLimit` | Reduce the deposit amount — you've hit the per-user cap |
| `Total supply must be fully allocated before finalize` | The bucket allocations add up to less than `totalSupply` | Allocate the rest of the supply to buckets, then finalize again |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | The address is a different kind of account | Use the `Bucket Address` of an unlocked bucket |
| `--endBehavior destination <ADDRESS> belongs to Genesis account ...` | The destination bucket is part of another launch | Use a bucket of this Genesis account |
| Missing required flag `endBehavior` | Ran `bucket add-launch-pool` without `--endBehavior` | Add `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"` |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | The `--endBehavior` values sum to more or less than 10000 | Adjust the percentages so they total exactly 10000 |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | An `--endBehavior` or `--failureReallocation` value is 0, above 10000, or not an integer | Use an integer from 1 to 10000 for each destination |
| `--minimumQuoteTokenThreshold needs at least one --failureReallocation ...` | Set a threshold without `--failureReallocation` | Add `--failureReallocation "<UNLOCKED_BUCKET_ADDRESS>:10000"` |
| `--failureReallocation percentages must total exactly 10000 bps (got N)` | The `--failureReallocation` values sum to more or less than 10000 | Adjust the percentages so they total exactly 10000 |
| End behavior not configured | Running `transition` on a bucket without end behaviors (created before `--endBehavior` was required) | Transition only executes buckets with end behaviors |
| Deposit period not ended | Running `transition` before deposits close | Wait until after `depositEnd` timestamp |
| `"softCap" must be greater than zero` | Passed `--softCap 0` | Omit the flag entirely to leave the launch uncapped |
| `"softCap" must be greater than or equal to "minimumQuoteTokenThreshold"` | Ceiling set below the floor | Raise `--softCap` or lower `--minimumQuoteTokenThreshold` |
| Launch pool is not refundable | Running `refund` on a pool that met its floor and stayed under its cap | Refunds only apply to a failed threshold or an exceeded soft cap |
| Deposit already refunded | Running `refund` twice for the same depositor | Each deposit can only be refunded once |
| No deposit found | Running `refund` or `claim` for a wallet that never deposited | Check the address passed to `--recipient` |

## FAQ

**How are tokens distributed in a launch pool?**
Tokens are distributed proportionally. If you deposited 10% of the total quote tokens in the pool, you receive 10% of the bucket's base token allocation.

**Can I withdraw after depositing?**
Yes, but only during the deposit period. After the deposit window closes, withdrawals are no longer possible.

**What are end behaviors?**
End behaviors forward collected quote tokens from a launch pool to destination buckets (usually unlocked buckets) after the deposit period ends. `--endBehavior` is required and its percentages must total 10000 bps. You must call `genesis transition` to execute them.

**What is a claim schedule?**
A claim schedule adds vesting to token claims. Instead of receiving all tokens at once, they are released gradually based on the configured `period`, `cliffTime`, and `cliffAmountBps`.

**What happens if minimumQuoteTokenThreshold is not met?**
If the total deposits don't reach the threshold, the bucket does not succeed and depositors reclaim their full deposit with `mplx genesis refund`. Run `mplx genesis transition` to move the bucket's base tokens to the `--failureReallocation` destinations.

**What does the softCap flag do?**
`--softCap` caps the quote tokens a launch pool keeps. Deposits above the cap are still accepted and the launch still succeeds, but the excess is refunded pro-rata with `mplx genesis refund`. Token allocation is unaffected.

**What is the difference between softCap and minimumQuoteTokenThreshold?**
`--softCap` is a ceiling and never causes a launch to fail. `--minimumQuoteTokenThreshold` is a floor — if deposits fall below it the launch fails and depositors can take a full refund. `--minimumQuoteTokenThreshold` requires `--failureReallocation` values totalling 10000 bps. They can be used together, and `--softCap` must be greater than or equal to `--minimumQuoteTokenThreshold`.

**What does the failureReallocation flag do?**
`--failureReallocation` names the bucket or buckets that receive the launch pool's base tokens if the raise misses `--minimumQuoteTokenThreshold`. It is required with `--minimumQuoteTokenThreshold`, and its percentages must total 10000 bps, or the Genesis program refuses to finalize the launch.

**When can the refund command be used?**
Only after the deposit window closes, and only when the launch missed its minimum quote token threshold or exceeded its soft cap. In any other case the command reports that the pool is not refundable.

**Can I split end behaviors across multiple destinations?**
Yes. Specify `--endBehavior` multiple times with different destination addresses and percentages (in basis points). The percentages must total exactly 10000.

## Glossary

| Term | Definition |
|------|------------|
| **Launch Pool** | Bucket type that distributes tokens proportionally based on deposit share |
| **End Behavior** | Rules forwarding collected quote tokens to destination buckets after deposits close |
| **Transition** | The command that executes end behaviors — must be called explicitly after the deposit period |
| **Claim Schedule** | Vesting configuration controlling gradual token release over time |
| **Deposit Penalty** | Fee applied to deposits, configured as basis points with optional time-based slope |
| **Withdraw Penalty** | Fee applied to withdrawals during the deposit period |
| **Bonus Schedule** | Extra token allocation for early or specific-timing deposits |
| **Allowlist** | Merkle-tree-based access control limiting who can deposit |
| **Soft Cap** | Ceiling on the quote tokens a launch pool keeps; the excess is refunded pro-rata |
| **Minimum Quote Token Threshold** | Floor below which a launch pool fails and full refunds open |
| **Failure Reallocation** | Rules sending a failed launch pool's base tokens to destination buckets; required with a minimum threshold |
| **Oversubscription** | State where total deposits exceed the configured soft cap |
| **Refund** | Return of a deposit, in full when the floor was missed or excess-only when the cap was exceeded |
| **Basis Points (bps)** | 1/100th of a percent — 10000 bps = 100%, 100 bps = 1% |
