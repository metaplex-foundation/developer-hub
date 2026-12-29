---
title: Fund Agent
metaTitle: Metaplex API - Fund Agent Wallet | REST API | Metaplex
description: Build a SOL transfer transaction that funds a registered agent's wallet, with an on-chain memo.
method: POST
created: '08-01-2026'
updated: '12-28-2026'
keywords:
  - Agent API
  - fund agent
  - agent wallet
  - SOL transfer
about:
  - API endpoint
  - Agent finance
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

Build a transaction that transfers SOL from a sender wallet to an agent's signer PDA wallet, tagged with an on-chain memo. Anyone can fund any agent. {% .lead %}

## Summary

- Transfers SOL to the agent's wallet PDA (resolved server-side from the agent address)
- Attaches a required memo instruction, signed by the sender, for attribution
- Returns an unsigned transaction for the sender to sign and submit

## Quick Reference

| Item | Value |
|------|-------|
| **Method** | `POST` |
| **Path** | `/agents/{address}/fund` |
| **Auth** | None |
| **Response** | Serialized transaction |

## Endpoint

```
POST /agents/{address}/fund
```

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `address` | `string` | Yes | The agent's Core asset mint address (base58). |

## Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sender` | `string` | Yes | Wallet sending the SOL (base58). Signs the transaction. Cannot be the all-zero address (`11111111111111111111111111111111`). |
| `amount` | `number` | Yes | Amount in SOL, from `0.000001` to `18446744073`. |
| `memo` | `string` | Yes | Memo recorded on-chain, 1–256 characters. |
| `network` | `string` | No | `solana-mainnet` (default) or `solana-devnet`. |
| `transactionVersion` | `number` | No | `0` (default) builds version 0 transactions. `1` builds [Solana V1 transactions](/dev-tools/umi/guides/migrate-to-transaction-v1), which hold up to 4,096 bytes and cannot use Address Lookup Tables, so a request can come back as fewer transactions. Umi 1.6 or later can read and sign V1 transactions, and needs `@solana/web3.js` 1.99 or a later 1.x release. Those `@solana/web3.js` releases can read one on their own but cannot sign it; earlier releases cannot read it. Check that the signing wallet supports V1 before asking for it. Available on `solana-mainnet` and `solana-devnet`. |

## Example Request

```bash
curl -X POST "https://api.metaplex.com/v1/agents/7nE9GvcwsqzYcPUYfm5gxzCKfmPqi68FM7gPaSfG6EQN/fund" \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "4Nd1mYvJ9jVexjIXG5oJhanoGWyF7Cz6XkY8dEc4RsyG",
    "amount": 0.5,
    "memo": "Operating budget for July"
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

The sender deserializes, signs, and submits the transaction — see [Signing and Submitting](/api/mint-agent#signing-and-submitting).

## Errors

| Status | Body | Meaning |
|--------|------|---------|
| `400` | `{ "success": false, "error": "Invalid input data", "details": [...] }` | The body failed validation: an invalid public key, an all-zero `sender`, an `amount` outside the allowed range, or a missing memo. `details` is an array of issue objects. Each issue's `message` says what is wrong, for example `The all-zero address cannot sign transactions`, `Amount must be at least 0.000001 SOL` or `Amount must be at most 18446744073 SOL`. |
| `400` | `{ "success": false, "error": "Invalid JSON body" }` | The body is not valid JSON. |
| `404` | `{ "success": false, "error": "Agent not found" }` | No agent registered at this address on the given network. |
| `400` | `{ "success": false, "error": "<message>" }` | The chain refused the build: a missing account, an account of the wrong type (`The account at the provided address [...] is not of the expected type [...]`), a program error (with `programError: { programId, errorName }`), a failed simulation, or not enough SOL (with `code: "INSUFFICIENT_SOL"`). |
| `500` | `{ "success": false, "error": "Failed to prepare fund transaction" }` | Any other error. The underlying error is logged on the server, never returned. |

## Notes

- The destination is the agent's **wallet PDA**, not the Core asset address — the API resolves it for you.
- To move funds back out, the agent owner uses [Withdraw](/api/withdraw-agent).
- For the concepts behind agent wallets, see [Agent Finance](/agents/agent-finance).
