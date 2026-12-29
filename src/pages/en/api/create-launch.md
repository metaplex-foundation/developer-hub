---
title: Create Launch
metaTitle: Metaplex API - Create Launch | REST API | Metaplex
description: Build on-chain transactions for a new Genesis token launch. Returns unsigned transactions ready for signing and sending.
method: POST
created: '02-19-2026'
updated: '12-28-2026'
keywords:
  - Genesis API
  - create launch
  - token launch
  - launch transactions
about:
  - API endpoint
  - Launch creation
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

Build the on-chain transactions for a new Genesis token launch. Returns unsigned transactions that must be signed and sent before calling [Register Launch](/api/register). {% .lead %}

{% callout type="warning" title="Use the SDK instead" %}
Most integrators should use [`createAndRegisterLaunch`](/smart-contracts/genesis/sdk/api-client) from the SDK, which handles creating transactions, signing, sending, and registering the launch in a single call. This endpoint is only needed if you require direct HTTP access without the SDK.
{% /callout %}

{% callout type="note" %}
We recommend using the Create API to build launches programmatically, as [metaplex.com](https://www.metaplex.com) does not yet support the full feature set of the Genesis program. Mainnet launches created through the API will appear on metaplex.com once [registered](/api/register).
{% /callout %}

## Endpoint

```
POST /v1/launches/create
```

## Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `wallet` | `string` | Yes | Creator's wallet public key. Cannot be the all-zero address (`11111111111111111111111111111111`) |
| `launch` | `object` | Yes | Full launch configuration (see below) |
| `transactionVersion` | `number` | No | `0` (default) builds version 0 transactions. `1` builds [Solana V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1), which hold up to 4,096 bytes and cannot use Address Lookup Tables, so a request can come back as fewer transactions. Umi 1.6 or later can read and sign V1 transactions, and needs `@solana/web3.js` 1.99 or a later 1.x release. Those `@solana/web3.js` releases can read one on their own but cannot sign it; earlier releases cannot read it. Check that the signing wallet supports V1 before asking for it. Available on `solana-mainnet` and `solana-devnet`. |

The request body also accepts `includeBackendSigner`, `derivedSignerPublicKey`, `nonce`, and `buildAllTxs`. These drive the signing flow used by [metaplex.com](https://www.metaplex.com) itself; leave them unset when calling the API directly. When `nonce` comes from a signed-in session, the API records it for that user, and [Register Launch](/api/register#launches-created-from-a-signed-in-session) then accepts the launch only from that user's session, with one of their wallets as `creatorWallet`.

### Launch Configuration

The `launch` object describes the full token and launch setup:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | `string` | Yes | Token name, 1–32 characters |
| `symbol` | `string` | Yes | Token symbol, 1–10 characters |
| `image` | `string` | Yes | Token image URL (any host) |
| `description` | `string` | No | Token description, max 250 characters |
| `decimals` | `number` | No | Token decimals, 1–9 (defaults to 6). A new `launchpool` token must use 6, and an existing token must match its on-chain mint |
| `supply` | `number` | No | Total token supply (defaults to 1,000,000,000) |
| `network` | `string` | No | `'solana-mainnet'` (default) or `'solana-devnet'` |
| `quoteMint` | `string` | No | Quote token mint address (defaults to wrapped SOL) |
| `type` | `string` | Yes | Launch type (see [Launch Types](#launch-types)) |
| `finalize` | `boolean` | No | Whether to finalize the launch (defaults to `true`) |
| `allocations` | `array` | Yes | Array of allocation configurations |
| `externalLinks` | `object` | No | Website, Twitter, Telegram links |
| `publicKey` | `string` | Yes | Creator's wallet public key (must match the top-level `wallet` field) |
| `useExistingToken` | `boolean` | No | Launch an existing SPL token instead of minting a new one (see [Existing Tokens](#existing-tokens)) |
| `mintAddress` | `string` | No | Mint of the existing token. Required when `useExistingToken` is `true` |
| `isMutable` | `boolean` | No | Whether the token metadata stays mutable (defaults to `true`) |

For a new token, the allocation supplies must add up to exactly `supply`. A new token with a `supply` other than the 1,000,000,000 default returns `403` unless custom supply is enabled for your account.

### Launch Types

| `type` | Description |
|--------|-------------|
| `launchpool` | Proportional distribution pool. Allocations, in order: a `launchpoolV2`, an `unlockedV2`, then any `claimScheduleV2` allocations |
| `presale` | Fixed-price presale. Allocations, in order: a `presaleV2`, an `unlockedV2`, then any `claimScheduleV2` allocations. Tokens the sale does not sell, and the tokens its Raydium pool leaves unused at graduation, roll into the `unlockedV2` allocation and are claimed with it |
| `bondingCurve` | Bonding curve launch. Allocations: a `bondingCurveV2`. Fixed at 1,000,000,000 supply, 6 decimals, and a SOL quote |

The schema also defines `auction` and `custom`. `auction` is a placeholder that is not implemented yet, and `custom` is rejected by the public API with `400`.

### Launch Pool and Presale Allocation Rules

A `launchpool` or `presale` launch takes its allocations as a fixed sequence: the sale first, exactly one `unlockedV2` second, then up to 15 `claimScheduleV2` locks. A request that breaks any of these rules returns `400` with the error on `allocations`:

| Rule | Detail |
|------|--------|
| Order | `allocations[0]` is the sale (`launchpoolV2` or `presaleV2`), `allocations[1]` is the `unlockedV2`, and every later entry is a `claimScheduleV2` |
| One unlocked allocation | A second `unlockedV2`, or an `unlockedV2` after the locks, is rejected. It is required even when its `supply` is `0` |
| Unlocked allocation name | The `unlockedV2` is named `Unlocked Tokens`. Leave `name` unset to get it; any other value is rejected, including `Creator Allocation`, which older payloads used |
| Lock limit | At most 15 `claimScheduleV2` allocations, so at most 17 allocations in total |

Launch pool payloads built by `@metaplex-foundation/genesis` 0.43.5 or earlier are rejected in two cases: when the launch has locks, because they put the unlocked allocation after them, and when no supply remains for the unlocked allocation, because they leave it out. Payloads from releases up to 0.41.0 are also rejected because they name it `Creator Allocation`. Upgrade to 0.43.6 or later, or build the payload in the order above with the name `Unlocked Tokens`.

### Failed Sales Return Base Tokens to Unlocked Tokens

A launch pool or presale that ends below its graduation minimum (`minimumQuoteTokenThreshold`) returns its base tokens to the recipient of the `Unlocked Tokens` allocation. When the deposit period ends below the minimum, the API's ended job marks the follow-on buckets failed, moves the base tokens of the sale, the Raydium liquidity bucket and every `claimScheduleV2` lock into the `Unlocked Tokens` allocation, and claims them to that allocation's recipient. From Genesis program release 0.42.0 this includes a lock canceled before the sale failed, with the share that had vested before the cancel. On earlier releases the failure skips a lock that had already ended, and whatever that lock still holds stays in it. No graduation follows. Depositors take back their quote tokens on chain with `refundLaunchPoolV2` or `refundPresaleV2` (see [Soft Cap and Minimum Quote Token Threshold Together](/smart-contracts/genesis/launch-pool#soft-cap-and-minimum-quote-token-threshold-together)).

### Allocation Types

Each allocation in the `allocations` array has a `type` field, a `name`, a `supply`, and a configuration object keyed by the same type name:

- **`launchpoolV2`** — Proportional distribution pool
- **`presaleV2`** — Fixed-price presale
- **`bondingCurveV2`** — Bonding curve sale
- **`unlockedV2`** — Unlocked tokens to a recipient
- **`claimScheduleV2`** — Tokens released to a recipient on a vesting schedule, with an optional cliff

Raydium liquidity is configured as a fund flow on the sale allocation, not as its own allocation: a `RaydiumLP` flow creates a Raydium CPMM pool, and a `RaydiumClmmLP` flow creates a Raydium CLMM (concentrated liquidity) position. CLMM launches return `403` unless they are enabled for your account.

{% callout type="warning" title="Streamflow allocations are retired" %}
The earlier `lockedV2` (Streamflow) allocation type is no longer accepted. Use `claimScheduleV2` for locked and vesting allocations.
{% /callout %}

### Bonding Curve LP Burn

A `bondingCurve` launch burns its Raydium LP tokens at graduation by default. The `RaydiumLP` fund flow on the `bondingCurveV2` allocation takes an optional `burnLp` boolean:

| `burnLp` | Behaviour at graduation |
|----------|-------------------------|
| `true` (default) | The full LP token amount is burned, so the liquidity can never be withdrawn |
| `false` | The LP tokens are locked permanently. The flow's `lpLockSchedule` never opens |

Burning the LP does not affect creator fees. The flow's `creatorFee` is paid from Raydium's pool-creator fee, not from the LP tokens. `burnLp` applies only to bonding curve launches. `launchpool` and `presale` `RaydiumLP` flows do not accept it and drop the field.

Bonding curves created with `burnLp: false`, or before burning became the default, hold their LP as described in [Locked LP Tokens](/smart-contracts/genesis/locked-lp-tokens).

### Creator Rewards on Launch Pool and Presale

Creator rewards on the Raydium CPMM pool that a launch pool or presale graduates to are off by default. A `RaydiumLP` fund flow with no `creatorFee`, or with `creatorFee: { enabled: false }`, creates a standard CPMM pool with no creator share of the LP fees. Setting `creatorFee: { enabled: true, wallet }` returns `403` unless creator rewards are enabled for your account:

```json
{
  "success": false,
  "error": "Creator rewards on launch pool and presale graduation pools are not enabled for this account. Set creatorFee to { enabled: false }."
}
```

Bonding curve launches are not affected. Their `bondingCurveV2.creatorFee` and the `creatorFee` on their `RaydiumLP` flow are always `{ enabled: true, wallet }`, with the same `wallet` on both. See [Creator Fees](/smart-contracts/genesis/creator-fees) for how the fees accrue.

### Claim Schedule Start and Cliff Conditions

In a `claimScheduleV2` allocation, `startCondition` sets when linear vesting begins and `cliff.condition` sets when an enabled cliff unlocks. Each takes a `TimeAbsolute` condition for a fixed date or a `TimeRelativeToUnknownAddress` condition for a time after the launch's graduation.

Graduation is when the launch sets up its Raydium liquidity. For a CPMM launch, it is when the pool is created. For a CLMM launch, it is when the last of its positions opens. The launch's Raydium bucket records this moment as its `Graduate` time. The metaplex.com app labels it TGE. Claims always open at graduation, so `claimStartCondition` needs only `type`: `{ "type": "TimeRelativeToUnknownAddress" }`.

The SDK input [`claimScheduleAllocations`](/smart-contracts/genesis/sdk/api-client#claim-schedule-allocation-vesting-lock) builds `TimeAbsolute` conditions only, as of `@metaplex-foundation/genesis` 0.44.0. For a `TimeRelativeToUnknownAddress` start or cliff, send the `launch` object to this endpoint and to [Register Launch](/api/register) directly.

A `TimeAbsolute` condition names a fixed date:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | `string` | Yes | `'TimeAbsolute'` |
| `timestamp` | `string` | Yes | ISO 8601 date-time in UTC ending in `Z`, such as `'2027-01-01T00:00:00Z'`. An offset such as `+00:00` is rejected with `400` |

A `TimeRelativeToUnknownAddress` condition names the instant `timeOffset` seconds after graduation:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | `string` | Yes | `'TimeRelativeToUnknownAddress'` |
| `timeOffset` | `number` | Yes | Whole seconds after graduation, `0` or more |
| `bucketType` | `string` | No | `'raydiumV2'`, the default and only accepted value. It refers to the launch's Raydium bucket, for a CPMM pool or a CLMM position |
| `bucketIndex` | `number` | No | `0`, the default and only accepted value |
| `bucketTime` | `string` | No | `'Graduate'`, the default and only accepted value |

When `cliff.enabled` is `true`, `cliff.condition` must use the same `type` as `startCondition`. A `TimeRelativeToUnknownAddress` cliff must also use the same `timeOffset`. Any other pair returns `400`, with the message `Cliff must use the same start as the schedule` in `details`.

Set `timeOffset` to the number of seconds from graduation to the moment the cliff share unlocks and linear vesting begins. For a schedule with a cliff, that number includes the cliff period. `durationSeconds`, the length of the linear vesting, counts from that moment.

In the allocation below, a 30-day delay and a 90-day cliff add up to one `timeOffset` of 10,368,000 seconds (120 days), the same on both conditions. Nothing unlocks at day 30. When the 120 days have passed, 10% of its tokens unlock, and the remaining 90% vests in 365 daily steps:

```json
{
  "type": "claimScheduleV2",
  "name": "Team",
  "supply": 100000000,
  "claimScheduleV2": {
    "recipient": "RecipientWalletPublicKey...",
    "claimStartCondition": { "type": "TimeRelativeToUnknownAddress" },
    "startCondition": {
      "type": "TimeRelativeToUnknownAddress",
      "timeOffset": 10368000
    },
    "durationSeconds": 31536000,
    "periodSeconds": 86400,
    "cliff": {
      "enabled": true,
      "condition": {
        "type": "TimeRelativeToUnknownAddress",
        "timeOffset": 10368000
      },
      "amountBps": 1000
    }
  }
}
```

On chain, a `TimeRelativeToUnknownAddress` condition becomes a `TimeRelative` condition that points at the launch's Raydium bucket. The program counts it as met once [`triggerConditionsV2`](/smart-contracts/genesis/project-vesting#claim-gate-and-vesting-curve) runs on the allocation's bucket at or after graduation plus `timeOffset`. From Genesis program release 0.42.0, the reallocation after a cancel does the same when it runs at or after that moment. Until then, the program treats the allocation as unvested. A late trigger loses no vesting time, because the program records graduation plus `timeOffset` as the start, whenever the trigger runs. The metaplex.com claim transaction adds `triggerConditionsV2` when an allocation needs it. A `TimeAbsolute` condition needs no trigger.

If you build your own claim transaction, run `triggerConditionsV2` first, in the same transaction or an earlier one. Pass the launch's Raydium bucket to it as a writable remaining account. Anyone can run the instruction.

{% callout type="warning" title="Cancel only after graduation" %}
This applies to a `claimScheduleV2` allocation with a `TimeRelativeToUnknownAddress` start and `cancelable` or `cancelableByRecipient` set to `true`. Its unvested tokens can be [reallocated](/smart-contracts/genesis/project-vesting#reallocating-unvested-tokens-after-cancellation) only after graduation. Before graduation the reallocation fails with `ClaimScheduleConditionNotTriggered`. A cancel sent on its own before graduation leaves the unvested tokens in the allocation, and you must send the reallocation yourself after graduation. The metaplex.com app keeps **Cancel lock** disabled until graduation, then sends the cancel and the reallocation in one transaction.

From Genesis program release 0.42.0, the reallocation can run any time after graduation, including before graduation plus `timeOffset`. Add one more pair to the remaining accounts of `triggerBehaviorsV2`: the launch's Raydium bucket, then the associated token account of its bucket signer (`findRaydiumBucketSignerPda`) for the quote mint. Both can be read-only, and the token account must exist. A schedule canceled before its start has vested nothing, so the whole allocation moves. If the sale fails after a cancel, the failed sale returns the allocation's tokens with the rest.

On earlier releases, the reallocation needs the start triggered first, from graduation plus `timeOffset`, and an allocation canceled before graduation stays locked permanently if the sale then fails.
{% /callout %}

### Existing Tokens

Set `useExistingToken: true` and pass the token's `mintAddress` to launch a token you already minted. Create checks only that `decimals` matches the on-chain mint. [Register Launch](/api/register) then checks the token against the chain and answers `400` unless all of these hold:

- The mint has a Token Metadata account, and that metadata sets the `Fungible` token standard.
- `decimals` matches the mint.
- `supply` equals the mint's current supply in tokens (not base units), exactly. There is no tolerance, so read the supply from the mint just before you call create.
- `name`, `symbol` and `isMutable` match the on-chain metadata.

Register runs after the transactions have been sent, so a mismatch is refused only once the launch is funded on chain. Posting register again with values that match the chain registers the launch.

Unlike a new token, the allocations may fund only part of the supply: their total must be greater than 0 and no more than `supply`, and the rest stays in the creator's wallet. Existing-token launches return `403` unless they are enabled for your account, and are not available for the `bondingCurve` type.

### Agent Token Launches Are Retired {% #agent-launches %}

This endpoint no longer builds agent token launches. Any request body with a top-level `agent` key returns `400`:

```json
{
  "success": false,
  "error": "Agent token launches are no longer supported. Remove \"agent\" from the request to launch from the wallet instead."
}
```

Remove `agent` to launch from `wallet`. An agent launch that was started but not finished can no longer be finished through this endpoint. Existing agent tokens keep working, and [Register Launch](/api/register) still accepts `agent` for a launch that already exists on chain.

{% callout type="note" %}
The SDK's `buildCreateLaunchPayload` function handles converting the simplified `CreateLaunchInput` into this full payload format. See the [API Client](/smart-contracts/genesis/sdk/api-client) docs.
{% /callout %}

## Example Request — Launch Pool Type

```bash
curl -X POST https://api.metaplex.com/v1/launches/create \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "YourWalletPublicKey...",
    "launch": {
      "name": "My Token",
      "symbol": "MTK",
      "image": "https://ar-io.dev/...",
      "decimals": 6,
      "supply": 1000000000,
      "network": "solana-devnet",
      "quoteMint": "So11111111111111111111111111111111111111112",
      "type": "launchpool",
      "finalize": true,
      "publicKey": "YourWalletPublicKey...",
      "allocations": [...]
    }
  }'
```

## Success Response

```json
{
  "success": true,
  "transactions": [
    "base64-encoded-transaction-1...",
    "base64-encoded-transaction-2..."
  ],
  "blockhash": {
    "blockhash": "...",
    "lastValidBlockHeight": 123456789
  },
  "mintAddress": "MintPublicKey...",
  "genesisAccount": "GenesisAccountPDA..."
}
```

| Field | Type | Description |
|-------|------|-------------|
| `success` | `boolean` | `true` on success |
| `transactions` | `string[]` | Base64-encoded serialized transactions |
| `blockhash` | `object` | Blockhash for transaction confirmation |
| `mintAddress` | `string` | The token mint public key |
| `genesisAccount` | `string` | The genesis account PDA public key |

## Error Response

```json
{
  "success": false,
  "error": "Invalid request body",
  "details": [...]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `success` | `boolean` | `false` on error |
| `error` | `string` | Error message |
| `details` | `array?` | Validation error details (when applicable) |

## Error Codes

| Code | `error` | Cause |
|------|---------|-------|
| `400` | `Invalid request body` | The body failed validation. `details` is an array of issue objects. Each issue's `message` says what is wrong, for example `The all-zero address cannot sign transactions` for an all-zero `wallet` or `derivedSignerPublicKey`. |
| `400` | `Invalid JSON body` | The body is not valid JSON. |
| `400` | `Agent token launches are no longer supported. Remove "agent" from the request to launch from the wallet instead.` | Any body that carries `agent`. Agent token launches are no longer supported (see [Agent Token Launches Are Retired](#agent-launches)). |
| `400` | The refusal's own message | The request can't be built as sent, for example `Decimals do not match between form and mint on-chain: …` for an existing token. |
| `400` | `Upload is <size> bytes; the free upload limit is <limit> bytes.` | A new token only: the token metadata JSON the server builds from `name`, `symbol`, `description`, `image` and `externalLinks` is over the free upload size, so it is refused before any upload. Real metadata is far below the limit, because those fields have length limits. |
| `400` | `Not enough SOL to cover network fees` | The fee payer can't cover the transactions. The body also carries `code: "INSUFFICIENT_SOL"`. |
| `400` | The program's error message | A Solana program refused the transactions. The body also carries `programError: { programId, errorName }`. |
| `400` | The cluster's error | A simulation failed, an account the build reads doesn't exist, or an address points at an account of the wrong type (`The account at the provided address [...] is not of the expected type [...]`). |
| `403` | The refusal's own message | A requested option is not enabled for this account: an existing token, a custom supply, a Raydium CLMM pool, or creator rewards on a launch pool or presale graduation pool. |
| `422` | `Arweave storage refused the free upload. Try again in a minute.` | A new token only: the server uploads the token metadata to Arweave (through ArDrive Turbo) for free, and the storage service refused it. Retry the unchanged request after a minute. Before December 2026 this answered `500`. |
| `500` | `Failed to prepare create launch transactions` | An unexpected error, one that is none of the cases above. The underlying error is logged on the server, never returned. |

{% callout type="note" %}
Before December 2026, unexpected errors answered `400` with the internal error text. They now answer `500` with the fixed message above, so branch on the status code. A `500` can be a temporary fault, so retry a few times with a delay between attempts. Stop if the same request keeps failing: a presale allowlist that can't be built also answers `500`, and retrying an unchanged request will not fix it. Check the request, or report it with the time of the failure.
{% /callout %}

## Recommended: Use the SDK

Instead of calling this endpoint directly, use [`createAndRegisterLaunch`](/smart-contracts/genesis/sdk/api-client) which handles the entire flow — creating transactions, signing, sending, and registering — in one call:

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

See [API Client](/smart-contracts/genesis/sdk/api-client) for the full SDK documentation including all three integration modes.
