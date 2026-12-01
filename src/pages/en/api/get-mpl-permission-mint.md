---
title: Get mpl-permission Mint
metaTitle: Metaplex API - Get mpl-permission Mint Status | REST API | Metaplex
description: Check whether a token mint is an mpl-permission (MPL-3643) permissioned mint, and read its ComplianceConfig PDA, Gate binding and pause state.
method: GET
created: '12-01-2026'
updated: '12-01-2026'
keywords:
  - Metaplex API
  - mpl-permission
  - MPL-3643
  - ComplianceConfig
  - permissioned tokens
  - REST API
about:
  - API endpoint
  - Permissioned token queries
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
  - Rust
---

Check one token mint against the [mpl-permission](/smart-contracts/mpl-3643) Compliance Module and return its permissioned-token status. Any valid mint address returns `200`; mints outside mpl-permission come back with `isMplPermission: false`. {% .lead %}

## Summary

`GET /mpl-permission/mints/{mint}` tells you whether a mint is an MPL-3643 permissioned token, by reading its canonical `ComplianceConfig` PDA on chain.

- Requires the mint address as a path parameter; `network` is optional and defaults to `solana-mainnet`
- Returns an `MplPermissionMintStatus`: `mint`, `complianceConfig`, `gateBound`, `paused` and `isMplPermission`
- A mint outside mpl-permission is not an error: the response is `200` with `isMplPermission: false`
- Results are cached for about 1 minute

## Quick Reference

| Item | Value |
|------|-------|
| **Method** | `GET` |
| **Path** | `/mpl-permission/mints/{mint}` |
| **Auth** | None |
| **Response** | `{ data: MplPermissionMintStatus }` |
| **Not an mpl-permission mint** | `200` with `isMplPermission: false` (never `404`) |
| **Source program** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA seeds** | `["compliance-config", mint]` |
| **Cache** | 1-minute server cache, `Cache-Control: public, s-maxage=60, stale-while-revalidate=30` |

## Endpoint

```
GET /mpl-permission/mints/{mint}
```

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `mint` | `string` | Yes | The token mint public key |

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `network` | `string` | No | Network to query. Default: `solana-mainnet`. Use `solana-devnet` for devnet. |

## Example Request

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints/4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao
```

## Response

Both responses below were returned by the live mainnet API on 2026-12-01.

An mpl-permission mint:

```json
{
  "data": {
    "mint": "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao",
    "complianceConfig": "6zc6gs6LpACzbXtE6bPA6SgSthL7bsgCBmsYn7vq6UXP",
    "gateBound": true,
    "paused": false,
    "isMplPermission": true
  }
}
```

A mint outside mpl-permission. `complianceConfig` is the derived PDA address, which holds no account:

```json
{
  "data": {
    "mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "complianceConfig": "HUBHDCGcgx1oaMha9N3mN6s1LypNxHRDdDBc1AedyReU",
    "gateBound": false,
    "paused": false,
    "isMplPermission": false
  }
}
```

## Response Type

`MplPermissionMintStatus` extends `MplPermissionMint`; both are listed under [Shared Types](/api#shared-types).

| Field | Type | Description |
|-------|------|-------------|
| `mint` | `string` | The requested mint address |
| `complianceConfig` | `string` | The mint's canonical `ComplianceConfig` PDA. When `isMplPermission` is `false`, only the derived address |
| `gateBound` | `boolean` | `true` once the canonical `GateConfig` has registered as the mint's policy authority. Always `false` when `isMplPermission` is `false` |
| `paused` | `boolean` | `true` while the mint is paused: hooked transfers, new thaws and issuance are rejected. Always `false` when `isMplPermission` is `false` |
| `isMplPermission` | `boolean` | `true` when a valid canonical `ComplianceConfig` exists for the mint |

### TypeScript

```ts
interface MplPermissionMintStatus extends MplPermissionMint {
  isMplPermission: boolean;
}

interface MplPermissionMintStatusResponse {
  data: MplPermissionMintStatus;
}
```

### Rust

```rust
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MplPermissionMintStatus {
    pub mint: String,
    pub compliance_config: String,
    pub gate_bound: bool,
    pub paused: bool,
    pub is_mpl_permission: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MplPermissionMintStatusResponse {
    pub data: MplPermissionMintStatus,
}
```

## Usage Examples

### TypeScript

```ts
const mint = "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao";
const response = await fetch(
  `https://api.metaplex.com/v1/mpl-permission/mints/${mint}`
);
const { data }: MplPermissionMintStatusResponse = await response.json();

if (!data.isMplPermission) {
  console.log("Not a permissioned token");
} else if (data.paused) {
  console.log("Permissioned token, currently paused");
} else {
  console.log(`Permissioned token, Gate bound: ${data.gateBound}`);
}
```

### Rust

```rust
let mint = "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao";
let response: MplPermissionMintStatusResponse = reqwest::get(format!(
    "https://api.metaplex.com/v1/mpl-permission/mints/{mint}"
))
.await?
.json()
.await?;

println!("isMplPermission: {}", response.data.is_mpl_permission);
```

## Errors

| Status | Body | Cause |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid public key" } }` | `mint` is not a valid public key |
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network` is not a recognised network value |
| `429` | — | Rate limit exceeded |
| `500` | `{ "error": { "message": "Internal server error" } }` | The on-chain read failed (including networks other than `solana-mainnet` / `solana-devnet`) |

## Notes

- A mint counts as an mpl-permission mint only when its `ComplianceConfig` PDA exists, is owned by the Compliance Module, decodes as a `ComplianceConfig`, and points back at the requested mint.
- This endpoint reads one PDA directly, so it is cheaper and fresher (1-minute cache) than [List mpl-permission Mints](/api/list-mpl-permission-mints) (5-minute cache).
- The response uses the `{ "data": ... }` envelope and errors use `{ "error": { "message": ... } }` (see [Response Envelopes](/api#response-envelopes)).
- `isMplPermission: true` with `gateBound: false` means compliance is initialized but the Gate program is not yet the mint's policy authority. See [MPL-3643](/smart-contracts/mpl-3643) for how the Compliance Module and Gate fit together.
