---
title: Claim Creator Rewards
metaTitle: Metaplex API - Claim Creator Rewards | REST API | Metaplex
description: Claim accrued creator rewards for a wallet across all Genesis bonding-curve and Raydium buckets, or from one launch with genesisAccount, in a single API call. Returns ready-to-sign Solana transactions.
method: POST
created: '04-23-2026'
updated: '12-29-2026'
keywords:
  - Genesis API
  - claim creator rewards
  - creator fees
  - claimCreatorRewards
  - v1/creator-rewards/claim
  - payer
  - genesisAccount
about:
  - API endpoint
  - Creator rewards
  - Bonding curve fees
  - Raydium CPMM fees
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
  - Bash
---

Claim accrued creator rewards for a wallet across every Genesis bonding-curve and Raydium CPMM bucket the wallet is entitled to, in a single call, or from one launch when the request names its `genesisAccount`. The endpoint returns a list of base64-encoded Solana transactions that the wallet (or a designated payer) must sign and submit. {% .lead %}

{% callout type="note" title="SDK wrapper available" %}
Most integrators should use [`claimCreatorRewards`](/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) from the Genesis JavaScript SDK — it deserializes the transactions, handles error parsing, and plugs directly into a [Umi identity](/dev-tools/umi/getting-started#connecting-a-wallet) for signing. Call this endpoint directly only if you cannot depend on the SDK, or to [claim from one launch](#claim-creator-rewards-from-one-launch), which the SDK cannot do yet.
{% /callout %}

## Summary

`POST /v1/creator-rewards/claim` returns the Solana transactions needed to claim a wallet's accrued creator rewards across every bonding-curve and Raydium CPMM bucket in a single call, or from one launch's buckets when the request sets `genesisAccount`.

- **Aggregation** — one request claims across all eligible buckets, or only one launch's buckets with `genesisAccount`; the API packs the claims into as few transactions as fit
- **Signing** — response is base64-encoded Solana transactions the wallet (or optional `payer`) must sign and submit
- **Errors** — HTTP `400` `"No rewards available to claim"` when nothing has accrued; callers must branch on the error, not an empty array
- **SDK wrapper** — [`claimCreatorRewards`](/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) handles deserialization, typed errors, and Umi signing

## Endpoint

```
POST /v1/creator-rewards/claim
```

| Environment | Base URL |
|-------------|----------|
| Devnet & Mainnet | `https://api.metaplex.com` |

## Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `wallet` | `string` | Yes | Base58-encoded public key of the creator fee wallet to claim for. This is the wallet set as `creatorFeeWallet` on the bucket — or the launching wallet if no override was configured. The claims pay this wallet. It also signs the transactions when `payer` is omitted, so pass `payer` when `wallet` cannot sign (for example, an agent's wallet). The all-zero address (`11111111111111111111111111111111`) is refused. |
| `genesisAccount` | `string` | No | Base58-encoded [Genesis account](/smart-contracts/genesis) of one launch: `genesisAccount` from [`POST /launches/create`](/api/create-launch), or `genesisAddress` from [`GET /launches`](/api/list-launches). With it, the endpoint claims only that launch's creator fees (its bonding curve and Raydium CPMM buckets that pay `wallet`). Omit it to claim from every launch that pays `wallet`. Send the field as `genesisAccount`: a body with `genesisAddress` is refused. |
| `network` | `string` | No | `'solana-mainnet'` (default) or `'solana-devnet'`. |
| `payer` | `string` | No | Base58-encoded public key that signs the returned transactions and covers their fees and any account rent. Defaults to `wallet` when omitted. The all-zero address is refused. |
| `transactionVersion` | `number` | No | `0` (default) builds version 0 transactions. `1` builds [Solana V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1), which hold up to 4,096 bytes and cannot use Address Lookup Tables, so a request can come back as fewer transactions. Umi 1.6 or later can read and sign V1 transactions, and needs `@solana/web3.js` 1.99 or a later 1.x release. Those `@solana/web3.js` releases can read one on their own but cannot sign it; earlier releases cannot read it. Check that the signing wallet supports V1 before asking for it. Available on `solana-mainnet` and `solana-devnet`. |

### When to set `payer`

Set `payer` to a different wallet when the creator fee wallet does not hold SOL (for example, an agent PDA or a cold wallet). The payer must sign the returned transactions, so it is typically the wallet submitting the claim on behalf of the creator. The creator fee recipient still receives the claimed SOL — `payer` only covers fees and rent.

### Claim Creator Rewards from One Launch

Set `genesisAccount` to claim the creator fees of a single launch instead of every launch that pays `wallet`. The endpoint then builds claims only for that launch's bonding curve and Raydium CPMM buckets whose creator fee wallet is `wallet`. The response shape is the same.

```bash
curl -X POST https://api.metaplex.com/v1/creator-rewards/claim \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "CREATOR_FEE_WALLET_ADDRESS_HERE",
    "genesisAccount": "GENESIS_ACCOUNT_ADDRESS_HERE",
    "network": "solana-mainnet"
  }'
```

{% callout type="note" title="Single-launch claims through the SDK" %}
The Genesis SDK's [`claimCreatorRewards`](/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) does not send `genesisAccount` yet (`@metaplex-foundation/genesis` 0.44.0 sends `wallet`, `network` and `payer`). Until it does, call the endpoint directly to claim from one launch.
{% /callout %}

## Example Request

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi,curl,cli" defaultFramework="umi" /%}

## Success Response

```json
{
  "data": {
    "transactions": ["<base64 transaction>", "<base64 transaction>"],
    "blockhash": {
      "blockhash": "ERKYmtrmNSKaw3VpnFYAfK3jvWGnd15Nf9kJxZqJ7JHx",
      "lastValidBlockHeight": 445407640
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `data.transactions` | `string[]` | Base64-encoded Solana transactions. Each must be deserialized, signed by the payer (and the creator fee wallet if it is a separate signer), and submitted. |
| `data.blockhash.blockhash` | `string` | Recent blockhash the transactions were built against. Use this with `confirmTransaction` — do not replace it with a freshly fetched blockhash. |
| `data.blockhash.lastValidBlockHeight` | `number` | Slot height after which the blockhash expires. |

{% callout type="note" %}
The API packs the claims into as few transactions as fit, so one request can return one transaction or several, and `transactionVersion: 1` can fit more claims in each. Submit them sequentially; their order is not significant.
{% /callout %}

## Error Response

Errors use the shape below. Expected refusals answer `400`; any other error answers `500` with `Failed to claim creator rewards`, and the underlying error is logged on the server, never returned:

```json
{ "error": { "message": "No rewards available to claim" } }
```

### Known Error Messages

| Message | HTTP | Cause |
|---------|------|-------|
| `No rewards available to claim` | `400` | The wallet has no accrued-and-unclaimed creator rewards on any bucket. With `genesisAccount`, only that launch's buckets are checked. This is returned instead of an empty `transactions` array, so callers must handle it as a non-exceptional outcome. |
| `✖ Invalid wallet address` | `400` | `wallet` is not a valid base58 Solana public key. Invalid input answers with a readable summary of every issue, one `✖` line each. |
| `✖ Wallet cannot be the all-zero address` | `400` | `wallet` is `11111111111111111111111111111111`. |
| `✖ Payer cannot be the all-zero address` | `400` | `payer` is `11111111111111111111111111111111`. |
| `✖ Invalid genesis account address` | `400` | `genesisAccount` is not a valid base58 Solana public key. |
| `✖ Name the launch with genesisAccount, not genesisAddress` | `400` | The body sends `genesisAddress`. Rename the field to `genesisAccount`; the endpoint refuses it rather than claim from every launch. |
| `genesisAccount is not a genesis account on <network>` | `400` | Nothing at `genesisAccount` on that network is a Genesis account: no account, another owner, or another account type. |
| `This launch pays no creator fees to this wallet` | `400` | No bucket of the launch named by `genesisAccount` pays `wallet`. A launch on the V1 Genesis account gets this message too. |
| `Invalid JSON body` | `400` | The body is not valid JSON. |
| `Not enough SOL to cover network fees` | `400` | The wallet can't cover the claim transactions' fees. |
| The program's or cluster's error | `400` | A Solana program refused the claim, a simulation failed, an account doesn't exist, or an address points at an account of the wrong type (`The account at the provided address [...] is not of the expected type [...]`). |
| `Failed to claim creator rewards` | `500` | Any other error. Before December 2026 these answered `400` with the internal error text. |

{% callout type="warning" title="No-rewards is a 400, not an empty array" %}
The endpoint returns HTTP `400` with the message `No rewards available to claim` when a wallet has nothing to claim (with `genesisAccount`, nothing from that launch) — it does **not** return `200` with `transactions: []`. Callers must catch the error (or inspect `response.status` and `body.error.message`) and treat this case as "nothing to do" rather than a failure. The SDK surfaces this as a typed `GenesisApiError`; see [error handling](/smart-contracts/genesis/creator-fees#handling-the-no-rewards-case).
{% /callout %}

## Notes

- With `genesisAccount`, `No rewards available to claim` means that launch's buckets have nothing accrued for `wallet`; the wallet can still have rewards on other launches.
- The endpoint is idempotent at the bucket level — calling it again immediately after a successful claim returns `No rewards available to claim` until new fees accrue.
- The returned transactions use the blockhash in `data.blockhash`. If confirmation takes longer than ~60–90 seconds, the blockhash will expire and the call must be repeated to get a fresh set of transactions.
- Creator rewards accrue on every swap (bonding curve) and from LP trading activity (Raydium CPMM) — this endpoint aggregates both. For the underlying accrual mechanics and per-bucket fetch helpers, see [Creator Fees on the Genesis Bonding Curve](/smart-contracts/genesis/creator-fees).
- The creator fee wallet is set at bucket creation via `creatorFeeWallet` and cannot be changed after a curve goes live.
- Launch pool and presale launches have creator rewards off by default, so their Raydium CPMM pools accrue no creator rewards unless the launch was created with `creatorFee` enabled. See [Creator Rewards on Launch Pool and Presale](/api/create-launch#creator-rewards-on-launch-pool-and-presale).

## Recommended: Use the SDK

Instead of calling this endpoint directly, use [`claimCreatorRewards`](/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) from `@metaplex-foundation/genesis`. The exception is a claim from one launch: the SDK does not send `genesisAccount` yet, so its example claims from every launch that pays `wallet`.

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi" filename="claimCreatorRewards" /%}

See the [API Client](/smart-contracts/genesis/sdk/api-client) page for the full SDK surface, and [Creator Fees](/smart-contracts/genesis/creator-fees) for the end-to-end claim guide.
