---
title: Withdraw from Agent
metaTitle: Metaplex API - Withdraw from Agent Wallet | REST API | Metaplex
description: Build a transaction that withdraws SOL from an agent's wallet back to its owner. Owner-only.
method: POST
created: '08-01-2026'
updated: '12-28-2026'
keywords:
  - Agent API
  - withdraw
  - agent wallet
  - execute
about:
  - API endpoint
  - Agent finance
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

Build a transaction that transfers SOL from an agent's signer PDA wallet back to the agent's owner. Only the current owner of the agent's Core asset can withdraw. {% .lead %}

## Summary

- Wraps a SOL transfer in an `execute` instruction so the agent's wallet PDA can sign
- Ownership is verified server-side against the Core asset before the transaction is built
- Returns an unsigned transaction for the owner to sign and submit

## Quick Reference

| Item | Value |
|------|-------|
| **Method** | `POST` |
| **Path** | `/agents/{address}/withdraw` |
| **Auth** | None (ownership enforced on-chain and at build time) |
| **Response** | Serialized transaction |

## Endpoint

```
POST /agents/{address}/withdraw
```

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | `string` | Yes | The agent's Core asset mint address (base58). |

## Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sender` | `string` | Yes | The agent owner's wallet (base58). Receives the SOL and signs the transaction. Cannot be the all-zero address (`11111111111111111111111111111111`). |
| `amount` | `number` | Yes | Amount in SOL, from `0.000001` to `18446744073`. |
| `network` | `string` | No | `solana-mainnet` (default) or `solana-devnet`. |
| `transactionVersion` | `number` | No | `0` (default) builds version 0 transactions. `1` builds [Solana V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1), which hold up to 4,096 bytes and cannot use Address Lookup Tables, so a request can come back as fewer transactions. Umi 1.6 or later can read and sign V1 transactions, and needs `@solana/web3.js` 1.99 or a later 1.x release. Those `@solana/web3.js` releases can read one on their own but cannot sign it; earlier releases cannot read it. Check that the signing wallet supports V1 before asking for it. Available on `solana-mainnet` and `solana-devnet`. |

## Example Request

```bash
curl -X POST "https://api.metaplex.com/v1/agents/7nE9GvcwsqzYcPUYfm5gxzCKfmPqi68FM7gPaSfG6EQN/withdraw" \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "4Nd1mYvJ9jVexjIXG5oJhanoGWyF7Cz6XkY8dEc4RsyG",
    "amount": 0.25
  }'
```

## Response

```json
{
  "success": true,
  "tx": "<base64-encoded transaction>",
  "blockhash": {
    "blockhash": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    "lastValidBlockHeight": 123456789
  }
}
```

The owner deserializes, signs, and submits the transaction — see [Signing and Submitting](/api/mint-agent#signing-and-submitting).

## Errors

| Status | Body | Meaning |
|--------|------|---------|
| `400` | `{ "success": false, "error": "Invalid input data", "details": [...] }` | The body or address failed validation: an invalid public key, an all-zero `sender`, or an `amount` outside the allowed range. `details` is an array of issue objects. Each issue's `message` says what is wrong, for example `The all-zero address cannot sign transactions`, `Amount must be at least 0.000001 SOL` or `Amount must be at most 18446744073 SOL`. |
| `400` | `{ "success": false, "error": "Invalid JSON body" }` | The body is not valid JSON. |
| `403` | `{ "success": false, "error": "Only the agent owner can withdraw funds" }` | `sender` does not own the agent's Core asset. |
| `404` | `{ "success": false, "error": "Agent not found" }` | No Core asset at this address on the given network. |
| `400` | `{ "success": false, "error": "<message>" }` | The chain refused the build: a missing account, an account of the wrong type (`The account at the provided address [...] is not of the expected type [...]`), a program error (with `programError: { programId, errorName }`), a failed simulation, or not enough SOL (with `code: "INSUFFICIENT_SOL"`). |
| `500` | `{ "success": false, "error": "Failed to prepare withdraw transaction" }` | Any other error. The underlying error is logged on the server, never returned. |

## Notes

- The build-time ownership check is a convenience; the `execute` instruction enforces ownership on-chain regardless, so a forged request cannot move funds.
- The withdrawal destination is always the `sender` (the owner) — funds cannot be redirected to a third party.
- To add funds, see [Fund Agent](/api/fund-agent).
