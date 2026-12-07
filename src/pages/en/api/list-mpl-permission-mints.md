---
title: List mpl-permission Mints
metaTitle: Metaplex API - List mpl-permission Mints | REST API | Metaplex
description: List every Token-2022 mint initialized in the mpl-permission Compliance Module (MPL-3643), with its ComplianceConfig PDA, Gate binding and pause state.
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

List every mint that has a compliance-initialized `ComplianceConfig` in the [mpl-permission](/smart-contracts/mpl-3643) Compliance Module, the program suite behind the MPL-3643 permissioned token standard. {% .lead %}

## Summary

`GET /mpl-permission/mints` returns every compliance-initialized mpl-permission mint on a network, read from chain and sorted by mint address.

- No parameters are required; `network` is optional and defaults to `solana-mainnet`
- Returns an array of `MplPermissionMint` objects: `mint`, `complianceConfig`, `gateBound` and `paused`
- Filter on `gateBound === true` to keep only mints that are fully enabled through the Gate program
- Results are cached for about 5 minutes (plus a short stale-while-revalidate window), so a newly initialized mint can take several minutes to appear

## Quick Reference

| Item | Value |
|------|-------|
| **Method** | `GET` |
| **Path** | `/mpl-permission/mints` |
| **Auth** | None |
| **Response** | `{ data: MplPermissionMint[] }` |
| **Sort order** | By mint address |
| **Pagination** | None |
| **Source program** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA seeds** | `["compliance-config", mint]` |
| **Cache** | 5-minute server cache, `Cache-Control: public, s-maxage=300, stale-while-revalidate=60` |

## Endpoint

```
GET /mpl-permission/mints
```

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `network` | `string` | No | Network to query. Default: `solana-mainnet`. Use `solana-devnet` for devnet. |

## Example Request

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints
```

Devnet:

```bash
curl "https://api.metaplex.com/v1/mpl-permission/mints?network=solana-devnet"
```

## Response

Two of the mints the live mainnet API returned on 2026-12-01. The list changes as mints are initialized. A mint whose Gate binding is not in place yet is listed with `gateBound: false`.

```json
{
  "data": [
    {
      "mint": "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao",
      "complianceConfig": "6zc6gs6LpACzbXtE6bPA6SgSthL7bsgCBmsYn7vq6UXP",
      "gateBound": true,
      "paused": false
    },
    {
      "mint": "6zRdeMWbNMv84Wzgk6MK3qqGK9SKpXGFUFoCLtdq5T1b",
      "complianceConfig": "P8kjYQFGMgeyg7b9o4EuHDLgLVLe8BQWnGcmWdMwYPx",
      "gateBound": true,
      "paused": false
    }
  ]
}
```

## Response Type

`MplPermissionMint` is listed under [Shared Types](/api#shared-types).

| Field | Type | Description |
|-------|------|-------------|
| `mint` | `string` | The Token-2022 mint address |
| `complianceConfig` | `string` | The mint's canonical `ComplianceConfig` PDA |
| `gateBound` | `boolean` | `true` once the canonical `GateConfig` has registered as the mint's policy authority |
| `paused` | `boolean` | `true` while the mint is paused: hooked transfers, new thaws and issuance are rejected |

### TypeScript

```ts
interface MplPermissionMint {
  mint: string;
  complianceConfig: string;
  gateBound: boolean;
  paused: boolean;
}

interface MplPermissionMintsResponse {
  data: MplPermissionMint[];
}
```

### Rust

```rust
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MplPermissionMint {
    pub mint: String,
    pub compliance_config: String,
    pub gate_bound: bool,
    pub paused: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MplPermissionMintsResponse {
    pub data: Vec<MplPermissionMint>,
}
```

## Usage Examples

### TypeScript

```ts
const response = await fetch("https://api.metaplex.com/v1/mpl-permission/mints");
const { data }: MplPermissionMintsResponse = await response.json();

// Keep only mints whose Gate binding is in place
const gated = data.filter((m) => m.gateBound && !m.paused);
console.log(`${gated.length} of ${data.length} mints are gated and not paused`);
```

### Rust

```rust
let response: MplPermissionMintsResponse =
    reqwest::get("https://api.metaplex.com/v1/mpl-permission/mints")
        .await?
        .json()
        .await?;

let gated = response.data.iter().filter(|m| m.gate_bound).count();
println!("{gated} gated mints");
```

## Errors

| Status | Body | Cause |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network` is not a recognised network value |
| `429` | — | Rate limit exceeded |
| `500` | `{ "error": { "message": "Internal server error" } }` | The on-chain read failed (including networks other than `solana-mainnet` / `solana-devnet`) |

## Notes

- Only mints with a compliance-initialized `ComplianceConfig` are listed. A mint whose `ComplianceConfig` exists but whose Gate binding is not yet in place is listed with `gateBound: false`.
- To check one mint, including mints outside mpl-permission, use [Get mpl-permission Mint](/api/get-mpl-permission-mint), which has a shorter 1-minute cache.
- The response uses the `{ "data": ... }` envelope and errors use `{ "error": { "message": ... } }`, the same as the launch read endpoints (see [Response Envelopes](/api#response-envelopes)).
- The list is built by scanning the Compliance Module's `ComplianceConfig` accounts, so it covers mints created with any tool, not only mints launched through metaplex.com.
