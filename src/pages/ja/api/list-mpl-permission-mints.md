---
title: mpl-permission ミント一覧
metaTitle: Metaplex API - mpl-permission ミント一覧 | REST API | Metaplex
description: mpl-permission Compliance Module（MPL-3643）で初期化されたすべての Token-2022 ミントを、ComplianceConfig PDA、Gate バインディング、一時停止状態とともに一覧表示します。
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

MPL-3643 パーミッション付きトークン標準を支えるプログラム群である [mpl-permission](/ja/smart-contracts/mpl-3643) の Compliance Module で、コンプライアンス初期化済みの `ComplianceConfig` を持つすべてのミントを一覧表示します。 {% .lead %}

## Summary

`GET /mpl-permission/mints` は、ネットワーク上のコンプライアンス初期化済みの mpl-permission ミントをすべてオンチェーンから読み取り、ミントアドレス順で返します。

- パラメータは必須ではありません。`network` は任意で、デフォルトは `solana-mainnet` です
- `MplPermissionMint` オブジェクトの配列を返します：`mint`、`complianceConfig`、`gateBound`、`paused`
- `gateBound === true` でフィルタすると、Gate プログラムで完全に有効化されたミントだけを残せます
- 結果は約5分間（短い stale-while-revalidate 期間を加えて）キャッシュされるため、新しく初期化されたミントが表示されるまで数分かかることがあります

## Quick Reference

| 項目 | 値 |
|------|-------|
| **メソッド** | `GET` |
| **パス** | `/mpl-permission/mints` |
| **認証** | 不要 |
| **レスポンス** | `{ data: MplPermissionMint[] }` |
| **ソート順** | ミントアドレス順 |
| **ページネーション** | なし |
| **ソースプログラム** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA シード** | `["compliance-config", mint]` |
| **キャッシュ** | 5分のサーバーキャッシュ、`Cache-Control: public, s-maxage=300, stale-while-revalidate=60` |

## エンドポイント

```
GET /mpl-permission/mints
```

## クエリパラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|------|----------|-------------|
| `network` | `string` | いいえ | クエリするネットワーク。デフォルト：`solana-mainnet`。devnet の場合は `solana-devnet` を使用。 |

## リクエスト例

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints
```

devnet の場合：

```bash
curl "https://api.metaplex.com/v1/mpl-permission/mints?network=solana-devnet"
```

## レスポンス

2026-12-01 にライブのメインネット API が返したミントのうち2件です。リストはミントが初期化されるたびに変わります。Gate バインディングがまだ設定されていないミントは `gateBound: false` で一覧に載ります。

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

## レスポンス型

`MplPermissionMint` は[共有型](/ja/api#shared-types)に掲載されています。

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `mint` | `string` | Token-2022 ミントアドレス |
| `complianceConfig` | `string` | ミントの正規 `ComplianceConfig` PDA |
| `gateBound` | `boolean` | 正規の `GateConfig` がミントのポリシーオーソリティとして登録されると `true` |
| `paused` | `boolean` | ミントが一時停止中は `true`：フック付き転送、新規の解凍、発行は拒否されます |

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

## 使用例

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

## エラー

| ステータス | ボディ | 原因 |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network` が認識できるネットワーク値ではない |
| `429` | — | レート制限超過 |
| `500` | `{ "error": { "message": "Internal server error" } }` | オンチェーンの読み取りに失敗（`solana-mainnet` / `solana-devnet` 以外のネットワークを含む） |

## Notes

- コンプライアンス初期化済みの `ComplianceConfig` を持つミントだけが一覧に載ります。`ComplianceConfig` は存在するものの Gate バインディングがまだ設定されていないミントは、`gateBound: false` で一覧に載ります。
- 1つのミント（mpl-permission 外のミントを含む）を確認するには、キャッシュが1分と短い [mpl-permission ミントの取得](/ja/api/get-mpl-permission-mint)を使用してください。
- レスポンスは `{ "data": ... }` エンベロープを使用し、エラーは `{ "error": { "message": ... } }` を使用します。ローンチ読み取りエンドポイントと同じです（[レスポンスエンベロープ](/ja/api#response-envelopes)を参照）。
- リストは Compliance Module の `ComplianceConfig` アカウントをスキャンして作成されるため、metaplex.com 経由でローンチされたミントだけでなく、あらゆるツールで作成されたミントを網羅します。
