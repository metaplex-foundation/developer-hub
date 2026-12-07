---
title: mpl-permission ミントの取得
metaTitle: Metaplex API - mpl-permission ミントのステータス取得 | REST API | Metaplex
description: トークンミントが mpl-permission（MPL-3643）パーミッション付きミントかどうかを確認し、その ComplianceConfig PDA、Gate バインディング、一時停止状態を読み取ります。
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

1つのトークンミントを [mpl-permission](/ja/smart-contracts/mpl-3643) Compliance Module に照らして確認し、パーミッション付きトークンとしてのステータスを返します。有効なミントアドレスであれば `200` を返し、mpl-permission 外のミントは `isMplPermission: false` で返ります。 {% .lead %}

## Summary

`GET /mpl-permission/mints/{mint}` は、正規の `ComplianceConfig` PDA をオンチェーンで読み取り、そのミントが MPL-3643 パーミッション付きトークンかどうかを伝えます。

- パスパラメータとしてミントアドレスが必要です。`network` は任意で、デフォルトは `solana-mainnet` です
- `MplPermissionMintStatus` を返します：`mint`、`complianceConfig`、`gateBound`、`paused`、`isMplPermission`
- mpl-permission 外のミントはエラーではありません。レスポンスは `isMplPermission: false` の `200` です
- 結果は約1分間キャッシュされます

## Quick Reference

| 項目 | 値 |
|------|-------|
| **メソッド** | `GET` |
| **パス** | `/mpl-permission/mints/{mint}` |
| **認証** | 不要 |
| **レスポンス** | `{ data: MplPermissionMintStatus }` |
| **mpl-permission ミントではない場合** | `isMplPermission: false` の `200`（`404` にはなりません） |
| **ソースプログラム** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA シード** | `["compliance-config", mint]` |
| **キャッシュ** | 1分のサーバーキャッシュ、`Cache-Control: public, s-maxage=60, stale-while-revalidate=30` |

## エンドポイント

```
GET /mpl-permission/mints/{mint}
```

## パスパラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|------|----------|-------------|
| `mint` | `string` | はい | トークンミントの公開鍵 |

## クエリパラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|------|----------|-------------|
| `network` | `string` | いいえ | クエリするネットワーク。デフォルト：`solana-mainnet`。devnet の場合は `solana-devnet` を使用。 |

## リクエスト例

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints/4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao
```

## レスポンス

以下の2つのレスポンスは、2026-12-01 にライブのメインネット API が返したものです。

mpl-permission ミント：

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

mpl-permission 外のミント。`complianceConfig` は導出された PDA アドレスで、アカウントは存在しません：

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

## レスポンス型

`MplPermissionMintStatus` は `MplPermissionMint` を拡張したものです。どちらも[共有型](/ja/api#shared-types)に掲載されています。

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `mint` | `string` | リクエストされたミントアドレス |
| `complianceConfig` | `string` | ミントの正規 `ComplianceConfig` PDA。`isMplPermission` が `false` の場合は導出されたアドレスのみ |
| `gateBound` | `boolean` | 正規の `GateConfig` がミントのポリシーオーソリティとして登録されると `true`。`isMplPermission` が `false` の場合は常に `false` |
| `paused` | `boolean` | ミントが一時停止中は `true`：フック付き転送、新規の解凍、発行は拒否されます。`isMplPermission` が `false` の場合は常に `false` |
| `isMplPermission` | `boolean` | ミントに有効な正規 `ComplianceConfig` が存在する場合は `true` |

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

## 使用例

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

## エラー

| ステータス | ボディ | 原因 |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid public key" } }` | `mint` が有効な公開鍵ではない |
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network` が認識できるネットワーク値ではない |
| `429` | — | レート制限超過 |
| `500` | `{ "error": { "message": "Internal server error" } }` | オンチェーンの読み取りに失敗（`solana-mainnet` / `solana-devnet` 以外のネットワークを含む） |

## Notes

- ミントが mpl-permission ミントと見なされるのは、その `ComplianceConfig` PDA が存在し、Compliance Module が所有し、`ComplianceConfig` としてデコードでき、リクエストされたミントを指し返している場合に限られます。
- このエンドポイントは1つの PDA を直接読み取るため、[mpl-permission ミント一覧](/ja/api/list-mpl-permission-mints)（5分キャッシュ）よりも低コストで新鮮です（1分キャッシュ）。
- レスポンスは `{ "data": ... }` エンベロープを使用し、エラーは `{ "error": { "message": ... } }` を使用します（[レスポンスエンベロープ](/ja/api#response-envelopes)を参照）。
- `gateBound: false` の `isMplPermission: true` は、コンプライアンスは初期化されているものの、Gate プログラムがまだミントのポリシーオーソリティになっていないことを意味します。Compliance Module と Gate の関係は [MPL-3643](/ja/smart-contracts/mpl-3643) を参照してください。
