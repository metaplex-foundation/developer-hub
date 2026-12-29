---
title: Manage
metaTitle: Manage | Metaplex CLI
description: Finalize, fetch, manage unlocked buckets, set sale bucket behaviors, and revoke authorities for a Genesis account using the Metaplex CLI.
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
  - q: What does finalize do?
    a: Finalize locks the Genesis configuration permanently. After finalization, no more buckets can be added and the launch becomes active.
  - q: Can I undo finalization?
    a: No. Finalization is irreversible. Double-check all bucket configurations before running genesis finalize.
  - q: What is an unlocked bucket used for?
    a: Unlocked buckets let a designated recipient claim tokens or SOL forwarded via end behaviors. They are typically used for team or treasury allocations.
  - q: What does revoking mint authority mean?
    a: Revoking mint authority ensures no new tokens can ever be minted, permanently fixing the total supply.
---

{% callout title="What This Covers" %}
Genesis account management commands:
- Adding unlocked (treasury) buckets
- Setting the end behaviors of launch pool and presale buckets
- Finalizing configuration
- Fetching account and bucket state
- Claiming from unlocked buckets
- Revoking mint/freeze authorities
{% /callout %}

## Summary

These commands handle Genesis account management — adding unlocked buckets, finalizing configuration, fetching state, claiming from unlocked buckets, fetching bucket details, and revoking authorities.

- **Unlocked buckets**: Designated recipient claims tokens or forwarded quote tokens directly
- **Set behaviors**: Fix where a launch pool or presale sends its tokens, before finalize
- **Finalize**: Irreversible lock that activates the launch
- **Fetch**: Inspect Genesis account and individual bucket state
- **Revoke**: Permanently remove mint and/or freeze authority

{% callout type="note" %}
This page covers account management. Launch pool and presale configuration, deposits and withdrawals are covered on their own CLI pages.
{% /callout %}

**Jump to:** [Unlocked Bucket](#add-unlocked-bucket) · [Set Behaviors](#set-bucket-behaviors) · [Finalize](#finalize) · [Fetch](#fetch) · [Fetch Bucket](#fetch-bucket) · [Claim Unlocked](#claim-unlocked) · [Revoke](#revoke) · [Common Errors](#common-errors) · [FAQ](#faq)

## Add Unlocked Bucket

The `mplx genesis bucket add-unlocked` command adds an unlocked bucket. Unlocked buckets let a designated recipient claim tokens or SOL forwarded via end behaviors.

```bash {% title="Add an unlocked bucket" %}
mplx genesis bucket add-unlocked <GENESIS_ADDRESS> \
  --recipient <RECIPIENT_WALLET_ADDRESS> \
  --claimStart 1704153601 \
  --allocation 0
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--recipient <string>` | | Wallet address that can claim from this bucket | Yes |
| `--claimStart <string>` | | Unix timestamp when claims open | Yes |
| `--claimEnd <string>` | | Unix timestamp when claims close (defaults to far future) | No |
| `--allocation <string>` | `-a` | Base token allocation in base units (default: 0) | No |
| `--bucketIndex <integer>` | `-b` | Bucket index | No |

### Notes

- `--allocation 0` means this bucket doesn't hold base tokens — it only receives quote tokens via end behaviors
- Typically used as the destination for launch pool and presale end behaviors (`--endBehavior`) so the team/treasury can claim collected SOL, and for a launch pool's `--failureReallocation`

## Set Bucket Behaviors

The `mplx genesis bucket set-behaviors` command sets the end behaviors of an existing launch pool or presale bucket. Use it before finalize to fix behaviors that were not set, or that point at the wrong bucket. It replaces all behaviors on the bucket, so pass every destination you want to keep.

```bash {% title="Set bucket behaviors" %}
mplx genesis bucket set-behaviors <GENESIS_ADDRESS> \
  --bucket <SALE_BUCKET_ADDRESS> \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

### Options

| Flag | Description | Required |
|------|-------------|----------|
| `--bucket <string>` | Address of the launch pool or presale bucket | Yes |
| `--endBehavior <string>` | Where the raised quote tokens go: `<destinationBucketAddress>:<percentageBps>`. Repeatable. The percentages must total `10000` | Yes |
| `--failureReallocation <string>` | Where the base tokens go if the raise fails, in the same format. Repeatable. Must total `10000` | If the bucket has a minimum quote token threshold |

### Notes

- The command reads the bucket type and its threshold from the chain.
- Destinations are checked before anything is sent: `--endBehavior` accepts an unlocked or Raydium bucket of this Genesis account, and `--failureReallocation` an unlocked bucket. A bucket that does not exist yet only prints a warning.
- It does not work on a finalized Genesis account.

## Finalize

The `mplx genesis finalize` command locks the Genesis configuration. After finalization, no more buckets can be added.

```bash {% title="Finalize Genesis" %}
mplx genesis finalize <GENESIS_ADDRESS>
```

No additional flags. This action is irreversible — double-check all bucket configurations before running this command.

{% callout type="warning" %}
Finalize fails if the bucket allocations do not add up to the total supply, if any launch pool or presale does not route exactly `10000` bps of its raised quote tokens (error 277), if a bucket with a minimum quote token threshold lacks failure reallocation totalling `10000` bps (errors 278 and 280), or if a behavior points at a missing or unsuitable bucket (error 269). The Genesis account stays unfinalized in that case. See [Fixing Incomplete End Behaviors Before Finalize](/dev-tools/cli/genesis#fixing-incomplete-end-behaviors-before-finalize).
{% /callout %}

## Fetch

The `mplx genesis fetch` command retrieves Genesis account details including bucket count, total supply, finalization status, and base/quote mints.

```bash {% title="Fetch Genesis account" %}
mplx genesis fetch <GENESIS_ADDRESS>
```

No additional flags.

## Fetch Bucket

The `mplx genesis bucket fetch` command retrieves details for a specific bucket.

```bash {% title="Fetch bucket details (auto-detect type)" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

When `--type` is not specified, the command auto-detects the bucket type by trying all known types at the given index.

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--bucketIndex <integer>` | `-b` | Index of the bucket to fetch (default: 0) | No |
| `--type <launch-pool\|presale\|unlocked\|bonding-curve>` | `-t` | Bucket type (auto-detected if not specified) | No |

### Examples

1. Auto-detect bucket type:
```bash {% title="Auto-detect" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

2. Fetch a specific bucket index:
```bash {% title="Fetch bucket at index 1" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> -b 1
```

3. Fetch a presale bucket:
```bash {% title="Fetch presale" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type presale -b 0
```

4. Fetch a bonding curve bucket:
```bash {% title="Fetch bonding curve" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type bonding-curve
```

5. Fetch an unlocked bucket:
```bash {% title="Fetch unlocked" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type unlocked -b 1
```

## Claim Unlocked

The `mplx genesis claim-unlocked` command claims tokens or SOL from an unlocked bucket. Typically used by team/treasury wallets to claim quote tokens forwarded via end behaviors.

```bash {% title="Claim from unlocked bucket" %}
mplx genesis claim-unlocked <GENESIS_ADDRESS> --bucketIndex 1
```

### Options

| Flag | Short | Description | Required |
|------|-------|-------------|----------|
| `--bucketIndex <integer>` | `-b` | Index of the unlocked bucket (default: 0) | No |
| `--recipient <string>` | | Recipient address for claimed tokens (default: signer) | No |

## Revoke

The `mplx genesis revoke` command revokes mint and/or freeze authority on the token. At least one flag must be specified.

```bash {% title="Revoke mint authority" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

### Options

| Flag | Description |
|------|-------------|
| `--revokeMint` | Revoke the mint authority (no more tokens can be minted) |
| `--revokeFreeze` | Revoke the freeze authority (tokens cannot be frozen) |

### Examples

1. Revoke mint authority only:
```bash {% title="Revoke mint" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

2. Revoke both authorities:
```bash {% title="Revoke both" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint --revokeFreeze
```

### Notes

- Revoking mint authority ensures no new tokens can ever be minted
- These actions are irreversible

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Genesis already finalized | Trying to add buckets after `finalize` | Finalization is irreversible — create a new Genesis account |
| `is not a launch pool or presale bucket` | `set-behaviors` was given another bucket type | Pass the address of a launch pool or presale bucket |
| `Behaviors cannot be changed on a finalized Genesis account` | `set-behaviors` run after finalize | Behaviors are locked. Create a new Genesis account if they are wrong |
| Genesis not finalized | Trying to deposit or claim before finalizing | Run `genesis finalize` first |
| Not the designated recipient | Claiming from an unlocked bucket with the wrong wallet | Use the wallet specified as `--recipient` when the bucket was created |
| No flags specified | Running `revoke` without `--revokeMint` or `--revokeFreeze` | Specify at least one: `--revokeMint` and/or `--revokeFreeze` |
| Authority already revoked | Revoking an authority that was already revoked | No action needed — the authority is already permanently removed |
| Claim period not active | Claiming from an unlocked bucket before `claimStart` | Wait until after the claim start timestamp |
| Invalid bucket type | Using wrong `--type` flag in `bucket fetch` | Use `launch-pool`, `presale`, `unlocked`, or `bonding-curve` — or omit `--type` for auto-detection |

## FAQ

**What does finalize do?**
Finalize locks the Genesis configuration permanently. After finalization, no more buckets can be added and the launch becomes active. Deposits can begin once the configured deposit windows open.

**Can I undo finalization?**
No. Finalization is irreversible. Double-check all bucket configurations before running `genesis finalize`.

**What is an unlocked bucket used for?**
Unlocked buckets let a designated recipient claim tokens or SOL forwarded via end behaviors. Common uses: team allocation, treasury, marketing budget, or receiving collected SOL from launch pool end behaviors.

**What does revoking mint authority mean?**
Revoking mint authority ensures no new tokens can ever be minted, permanently fixing the total supply. This is a trust signal for token holders.

**Should I revoke freeze authority too?**
Revoking freeze authority means tokens can never be frozen in user wallets. Whether to revoke depends on your project's requirements — most fair launches revoke both.

**Can I check the state of my launch without modifying anything?**
Yes. Use `genesis fetch` and `genesis bucket fetch` to inspect the full state of your Genesis account and individual buckets at any time.

## Glossary

| Term | Definition |
|------|------------|
| **Unlocked Bucket** | Bucket type for team/treasury — the designated recipient can claim tokens or forwarded quote tokens directly |
| **Finalize** | Irreversible action that locks the Genesis configuration and activates the launch |
| **Mint Authority** | The right to create new tokens — revoking it permanently fixes the supply |
| **Freeze Authority** | The right to freeze tokens in user wallets — revoking prevents any future freezing |
| **Recipient** | The wallet address designated to claim from an unlocked bucket |
| **Bucket Index** | Numeric identifier for buckets of the same type within a Genesis account |
