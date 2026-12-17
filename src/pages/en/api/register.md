---
title: Register Launch
metaTitle: Metaplex API - Register Launch | REST API | Metaplex
description: Register a Genesis launch after on-chain transactions are confirmed. Validates the on-chain state and creates the launch listing.
method: POST
created: '01-15-2025'
updated: '12-17-2026'
keywords:
  - Genesis API
  - register launch
  - submit launch
  - launch metadata
about:
  - API endpoint
  - Launch registration
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

Register a Genesis launch after the on-chain transactions from [Create Launch](/api/create-launch) have been confirmed. The endpoint validates the on-chain state, creates the launch listing, and returns a launch page URL. {% .lead %}

{% callout type="warning" title="Use the SDK instead" %}
Most integrators should use [`createAndRegisterLaunch`](/smart-contracts/genesis/sdk/api-client) from the SDK, which handles creating transactions, signing, sending, and registering the launch in a single call. This endpoint is only needed if you require direct HTTP access without the SDK.
{% /callout %}

## Endpoint

```
POST /v1/launches/register
```

## Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `genesisAccount` | `string` | Yes | The genesis account public key (from Create Launch response) |
| `network` | `string` | No | `'solana-mainnet'` (default) or `'solana-devnet'` |
| `launch` | `object` | Yes | The same launch configuration used in Create Launch |
| `twitterVerificationToken` | `string` | No | Token from [Verify Twitter](/api/verify-twitter). When supplied, the launch's Twitter link is marked verified if the token's username matches `launch.externalLinks.twitter`. |
| `creatorWallet` | `string` | No | Wallet recorded as the launch's creator. Omitted, the genesis account's authority is recorded. For an [agent launch](/api/create-launch#agent-launches) it must own the `agent` asset, and the agent's wallet is recorded as the creator. For a [launch created from a signed-in session](#launches-created-from-a-signed-in-session) it is required and must be one of that user's wallets. Otherwise any wallet is accepted, such as the user you launched for. |
| `agent` | `object` | No | `{ mint }` of the [agent](/agents/) that an existing agent launch was created for. Send it only to register an agent launch that is already on chain. [Create Launch](/api/create-launch#agent-launches) no longer accepts `agent` |

The `launch` object must match what was sent to the Create Launch endpoint so the API can verify the on-chain state matches the expected configuration. The same [launch types](/api/create-launch#launch-types), [allocation rules](/api/create-launch#allocation-types), [claim schedule start and cliff conditions](/api/create-launch#claim-schedule-start-and-cliff-conditions), and [existing-token](/api/create-launch#existing-tokens) rules apply, including the `403` responses for features that are not enabled for your account (an existing token, a custom supply, a Raydium CLMM pool, or [creator rewards on a launch pool or presale](/api/create-launch#creator-rewards-on-launch-pool-and-presale)). The top-level `network` field determines which Solana cluster to verify against; the `network` inside `launch` should match.

### Launches Created from a Signed-In Session

A launch created with `derivedSignerPublicKey` and a `nonce` from a signed-in [metaplex.com](https://www.metaplex.com) session registers only from that same user's session. When [Create Launch](/api/create-launch) receives the `nonce` from a signed-in session before the genesis account is on chain, the API records the nonce for that user. Register then refuses the launch with `403` unless the call comes from that user's session and `creatorWallet` is one of their wallets. Direct API integrations that don't send a session `nonce` are not affected, and can register for any creator wallet.

## Example Request

```bash
curl -X POST https://api.metaplex.com/v1/launches/register \
  -H "Content-Type: application/json" \
  -d '{
    "genesisAccount": "GenesisAccountPDA...",
    "network": "solana-devnet",
    "launch": {
      "name": "My Token",
      "symbol": "MTK",
      "image": "https://gateway.irys.xyz/...",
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
  "existing": false,
  "launch": {
    "id": "uuid-launch-id",
    "link": "https://www.metaplex.com/token/MintPublicKey..."
  },
  "token": {
    "id": "uuid-token-id",
    "mintAddress": "MintPublicKey..."
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `success` | `boolean` | `true` on success |
| `existing` | `boolean?` | `true` if launch was already registered (idempotent) |
| `launch.id` | `string` | Unique launch ID |
| `launch.link` | `string` | Public launch page URL |
| `token.id` | `string` | Unique token ID |
| `token.mintAddress` | `string` | Token mint public key |

{% callout type="note" %}
If the launch has already been registered, the endpoint returns the existing record with `existing: true` rather than creating a duplicate.
{% /callout %}

{% callout type="note" %}
Mainnet launches will appear on [metaplex.com](https://www.metaplex.com) after registration. The returned `launch.link` points to the public launch page.
{% /callout %}

## Error Response

```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [...]
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `400` | Invalid input (`Invalid input data`, with `details`), a body that is not JSON (`Invalid JSON body`), an on-chain state mismatch, or genesis account not found |
| `400` | An [existing token](/api/create-launch#existing-tokens) that does not match the chain. The message names the mismatch, for example `Only tokens whose metadata lists the type "Fungible" can be launched, and this token's metadata lists the type "NonFungible". Choose a different mint.` or `Supply … does not match the token's on-chain supply ….` |
| `400` | The chain refused a read: not enough SOL (`code: "INSUFFICIENT_SOL"`), a program error (with `programError: { programId, errorName }`), a failed simulation, a missing account, or an account of the wrong type (`The account at the provided address [...] is not of the expected type [...]`) |
| `422` | `launch.network does not match the requested network`: the top-level `network` and `launch.network` differ. |
| `403` | The creator wallet can't be tied to the launch. The message is one of `Sign in as the creator of this launch to register it`, `creatorWallet is required for this genesis account` or `creatorWallet is not a wallet of this launch's creator`. |
| `403` | The launch uses a feature that is not enabled for your account (an existing token, a custom supply, a Raydium CLMM pool, or [creator rewards on a launch pool or presale](/api/create-launch#creator-rewards-on-launch-pool-and-presale)), or the agent is not owned by the connected wallet. See [Create Launch error codes](/api/create-launch#error-codes). |
| `500` | `Failed to register launch`: an unexpected error, one that is none of the cases above. The underlying error is logged on the server, never returned. |

{% callout type="note" %}
Before December 2026, unexpected errors answered `400` with the internal error text. They now answer `500` with `Failed to register launch`.
{% /callout %}

## Validation

The register endpoint performs extensive on-chain validation:

- Fetches the Genesis V2 account and verifies it exists
- Validates all bucket accounts match the expected allocations
- Verifies token metadata (name, symbol, image) matches the input
- Checks mint properties (supply, decimals, authorities)

## Recommended: Use the SDK

Instead of calling this endpoint directly, use [`createAndRegisterLaunch`](/smart-contracts/genesis/sdk/api-client) which handles the entire flow — creating transactions, signing, sending, and registering — in one call:

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

See [API Client](/smart-contracts/genesis/sdk/api-client) for the full SDK documentation including all three integration modes.
