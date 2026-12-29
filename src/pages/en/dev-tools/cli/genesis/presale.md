---
title: Presale
metaTitle: Presale | Metaplex CLI
description: Create a presale bucket, deposit, and claim tokens from a Genesis presale using the Metaplex CLI.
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
  - q: How is the presale price determined?
    a: The price is calculated as quoteCap divided by allocation. For example, 100 SOL quoteCap with 1,000,000 token allocation = 0.0001 SOL per token.
  - q: What happens if the presale doesn't fill completely?
    a: Users who deposited still receive tokens at the fixed price. Unsold tokens remain in the bucket.
  - q: Can I set deposit limits on a presale?
    a: Yes. Use minimumDeposit for a per-transaction minimum and depositLimit for a per-user maximum.
  - q: How do I calculate my token allocation from a presale?
    a: Your tokens = (your deposit / quoteCap) * allocation. If you deposited 1 SOL into a 100 SOL cap with 1M token allocation, you receive 10,000 tokens.
  - q: Why does bucket add-presale require endBehavior?
    a: The Genesis program refuses to finalize a launch whose presale bucket does not route exactly 10000 bps of its raised quote tokens to other buckets (IncompleteQuoteRouting, error 277). The CLI therefore requires endBehavior and checks the total before sending any transaction.
---

{% callout title="What You'll Do" %}
Run the full presale lifecycle from the CLI:
- Add a presale bucket with fixed-price token allocation
- Deposit quote tokens during the sale window
- Claim base tokens at the predetermined price
{% /callout %}

## Summary

A presale sells tokens at a fixed price determined by `quoteCap / allocation`. This page covers the full presale lifecycle — from creating the bucket to claiming tokens.

- **Distribution**: Fixed price — `quoteCap / allocation` determines the per-token cost
- **Commands**: `bucket add-presale`, `bucket set-behaviors`, `presale deposit`, `presale claim`
- **Required routing**: `--endBehavior` must send 100% (10000 bps) of the raised quote tokens to other buckets, or the Genesis program refuses to finalize
- **Price example**: 100 SOL quote cap / 1,000,000 tokens = 0.0001 SOL per token
- **Quote token**: Wrapped SOL by default — wrap SOL before depositing

{% callout type="note" %}
This page covers presale buckets only. Launch pool and unlocked buckets, Genesis account creation and finalization are covered on their own CLI pages.
{% /callout %}

**Jump to:** [Add Bucket](#add-presale-bucket) · [Deposit](#deposit) · [Claim](#claim) · [Full Lifecycle](#full-lifecycle-example) · [Common Errors](#common-errors) · [FAQ](#faq)

## Add Presale Bucket

The `mplx genesis bucket add-presale` command adds a presale bucket to a Genesis account, together with the [end behaviors](/smart-contracts/genesis/end-behaviors) that route its raised quote tokens.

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
`--endBehavior` is required, and its percentages must total exactly `10000` bps. The Genesis program refuses to finalize a launch whose presale routes less or more than 100% of its raised quote tokens (`IncompleteQuoteRouting`, error 277).

The destination is usually an [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket). Before it sends anything, the CLI reads each destination:

- An existing account must be a bucket of this Genesis account: an unlocked or Raydium bucket for `--endBehavior`. Otherwise the command fails.
- A destination that does not exist yet only prints a warning, so you can add that bucket afterwards. Finalize fails until it exists.

If the presale is created but setting its behaviors fails, the command prints a warning with the [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) command to retry.
{% /callout %}

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--allocation <string>` | `-a` | Base token allocation in base units | Yes |
| `--quoteCap <string>` | | Total quote tokens accepted — determines price | Yes |
| `--bucketIndex <integer>` | `-b` | Bucket index | Yes |
| `--depositStart <string>` | | Unix timestamp when deposits open | Yes |
| `--depositEnd <string>` | | Unix timestamp when deposits close | Yes |
| `--claimStart <string>` | | Unix timestamp when claims open | Yes |
| `--endBehavior <string>` | | Where the raised quote tokens go. Format: `<destinationBucketAddress>:<percentageBps>` where `10000` = 100%. Each value must be an integer from 1 to 10000. Can be specified multiple times; must total `10000` | Yes |
| `--claimEnd <string>` | | Unix timestamp when claims close (defaults to far future) | No |
| `--minimumDeposit <string>` | | Minimum deposit per transaction in quote token base units | No |
| `--depositLimit <string>` | | Maximum deposit per user in quote token base units | No |

### Examples

1. Route all presale proceeds to one unlocked bucket:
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

2. Split presale proceeds 80/20 across two buckets:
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

### End Behaviors on a Presale

`--endBehavior` records where the raised quote tokens go, but `mplx genesis transition` does not move them for a presale. It only handles launch pool buckets. After the deposit window closes, run `triggerBehaviorsV2` from the Genesis SDK, as shown in [Triggering End Behaviors](/smart-contracts/genesis/presale#triggering-end-behaviors). Until then the quote tokens stay in the presale bucket.

### Pricing

Price is calculated as:
```text {% title="Price formula" %}
price per token = quoteCap / allocation
```

**Example**: 100 SOL quote cap (`100000000000` lamports) / 1,000,000 tokens (`1000000000000000` base units) = 0.0001 SOL per token

## Deposit

The `mplx genesis presale deposit` command deposits quote tokens into a presale bucket during the deposit window.

```bash {% title="Deposit into presale" %}
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--amount <string>` | `-a` | Amount of quote tokens in base units (e.g. lamports) | Yes |
| `--bucketIndex <integer>` | `-b` | Index of the presale bucket (default: 0) | No |

### Examples

1. Wrap SOL and deposit 10 SOL:
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## Claim

The `mplx genesis presale claim` command claims base tokens from a presale bucket after the claim period starts.

Token allocation is calculated as:
```text {% title="Claim formula" %}
userTokens = (userDeposit / quoteCap) * allocation
```

```bash {% title="Claim from presale" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--bucketIndex <integer>` | `-b` | Index of the presale bucket (default: 0) | No |
| `--recipient <string>` | | Recipient address for claimed tokens (default: signer) | No |

### Examples

1. Claim to your own wallet:
```bash {% title="Claim to self" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. Claim to a different wallet:
```bash {% title="Claim to another wallet" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## Full Lifecycle Example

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

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Deposit period not active | Current time is outside `depositStart`–`depositEnd` | Check timestamps with `genesis bucket fetch --type presale` |
| Claim period not active | Claiming before `claimStart` | Wait until after the claim start timestamp |
| Presale full | Total deposits have reached `quoteCap` | The presale is fully subscribed — no more deposits accepted |
| No wrapped SOL | Depositing native SOL instead of wrapped | Run `mplx toolbox sol wrap <amount>` first |
| Below minimum deposit | Deposit amount is less than `minimumDeposit` | Increase the deposit amount to meet the minimum |
| Exceeds deposit limit | User's total deposits exceed `depositLimit` | Reduce the deposit amount — you've hit the per-user cap |
| `Total supply must be fully allocated before finalize` | The bucket allocations add up to less than `totalSupply` | Allocate the rest of the supply to buckets, then finalize again |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | The address is a different kind of account | Use the `Bucket Address` of an unlocked bucket |
| Missing required flag `endBehavior` | Ran `bucket add-presale` without `--endBehavior` | Add `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"` |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | The `--endBehavior` values sum to more or less than 10000 | Adjust the percentages so they total exactly 10000 |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | An `--endBehavior` value is 0, above 10000, or not an integer | Use an integer from 1 to 10000 for each destination |
| Nothing to claim | User has no deposits in this presale bucket | Verify the correct `--bucketIndex` and that you deposited during the window |

## FAQ

**How is the presale price determined?**
The price is calculated as `quoteCap / allocation`. For example, 100 SOL quote cap with 1,000,000 token allocation = 0.0001 SOL per token.

**What happens if the presale doesn't fill completely?**
Users who deposited still receive tokens at the fixed price. Unsold tokens remain in the bucket.

**Can I set deposit limits on a presale?**
Yes. Use `--minimumDeposit` for a per-transaction minimum and `--depositLimit` for a per-user maximum.

**How do I calculate my token allocation from a presale?**
Your tokens = `(your deposit / quoteCap) * allocation`. If you deposited 1 SOL into a 100 SOL cap with 1M token allocation, you receive 10,000 tokens.

**What's the difference between a presale and a launch pool?**
A presale has a fixed price set by `quoteCap / allocation`. A launch pool has a dynamic price — tokens are distributed proportionally based on each user's share of total deposits.

**Why does bucket add-presale require endBehavior?**
The Genesis program refuses to finalize a launch whose presale bucket does not route exactly 10000 bps of its raised quote tokens to other buckets (`IncompleteQuoteRouting`, error 277). The CLI therefore requires `--endBehavior` and checks the total before sending any transaction.

## Glossary

| Term | Definition |
|------|------------|
| **Presale** | Bucket type that sells tokens at a fixed price determined by `quoteCap / allocation` |
| **Quote Cap** | Maximum total quote tokens the presale accepts — together with allocation, determines the token price |
| **Allocation** | Base token amount available in this presale bucket, in base units |
| **Deposit Limit** | Maximum quote tokens a single user can deposit |
| **Minimum Deposit** | Minimum quote tokens per deposit transaction |
| **End Behavior** | Rule forwarding a share of the presale's raised quote tokens to a destination bucket; all shares must total 10000 bps |
| **Fixed Price** | The per-token cost, calculated as `quoteCap / allocation` — does not change with demand |
