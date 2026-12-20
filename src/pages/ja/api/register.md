---
title: ローンチ登録
metaTitle: Metaplex API - ローンチ登録 | REST API | Metaplex
description: オンチェーントランザクションの確認後に Genesis ローンチを登録します。オンチェーン状態を検証し、ローンチリスティングを作成します。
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

[ローンチ作成](/ja/api/create-launch)からのオンチェーントランザクションが確認された後、Genesis ローンチを登録します。このエンドポイントはオンチェーン状態を検証し、ローンチリスティングを作成して、ローンチページの URL を返します。 {% .lead %}

{% callout type="warning" title="SDK の使用を推奨" %}
ほとんどのインテグレーターには、SDK の [`createAndRegisterLaunch`](/ja/smart-contracts/genesis/sdk/api-client) の使用を推奨します。この関数はトランザクションの作成、署名、送信、ローンチの登録を1回の呼び出しで処理します。このエンドポイントは、SDK を使用せずに直接 HTTP アクセスが必要な場合にのみ使用してください。
{% /callout %}

## エンドポイント

```
POST /v1/launches/register
```

## リクエストボディ

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `genesisAccount` | `string` | はい | Genesis アカウントの公開鍵（ローンチ作成レスポンスから取得） |
| `network` | `string` | いいえ | `'solana-mainnet'`（デフォルト）または `'solana-devnet'` |
| `launch` | `object` | はい | ローンチ作成で使用したものと同じローンチ設定 |
| `twitterVerificationToken` | `string` | いいえ | [Twitter 認証](/ja/api/verify-twitter)で取得したトークン。指定した場合、トークンのユーザー名が `launch.externalLinks.twitter` と一致すると、ローンチの Twitter リンクが認証済みとしてマークされます。 |
| `creatorWallet` | `string` | いいえ | ローンチの作成者として記録されるウォレット。省略すると、Genesis アカウントの権限者が記録されます。[エージェントローンチ](/ja/api/create-launch#agent-launches)では `agent` アセットを所有するウォレットである必要があり、作成者として記録されるのはエージェントのウォレットです。[サインイン済みセッションで作成されたローンチ](#launches-created-from-a-signed-in-session)では必須で、そのユーザーのウォレットのいずれかである必要があります。それ以外では、ローンチ対象のユーザーなど、任意のウォレットが受け付けられます。 |
| `agent` | `object` | いいえ | 既存のエージェントローンチの対象となった[エージェント](/ja/agents)の `{ mint }`。オンチェーンにすでに存在するエージェントローンチを登録する場合にのみ送信してください。[ローンチ作成](/ja/api/create-launch#agent-launches)は `agent` を受け付けなくなりました |

`launch` オブジェクトは、API がオンチェーン状態と期待される設定の一致を検証できるように、ローンチ作成エンドポイントに送信したものと一致する必要があります。同じ[ローンチタイプ](/ja/api/create-launch#launch-types)、[アロケーションルール](/ja/api/create-launch#allocation-types)、[クレームスケジュールの開始条件とクリフ条件](/ja/api/create-launch#claim-schedule-start-and-cliff-conditions)、[既存トークン](/ja/api/create-launch#existing-tokens)のルールが適用され、アカウントで有効になっていない機能（既存トークン、カスタム供給量、Raydium CLMM プール、または [Launch Pool やプレセールのクリエイター報酬](/ja/api/create-launch#creator-rewards-on-launch-pool-and-presale)）に対する `403` レスポンスも含まれます。トップレベルの `network` フィールドは検証対象の Solana クラスターを指定します。`launch` 内の `network` もこれと一致させてください。

### サインイン済みセッションで作成されたローンチ {% #launches-created-from-a-signed-in-session %}

`derivedSignerPublicKey` と、サインイン済みの [metaplex.com](https://www.metaplex.com) セッションからの `nonce` で作成されたローンチは、同じユーザーのセッションからのみ登録できます。[ローンチ作成](/ja/api/create-launch)が、Genesis アカウントがまだオンチェーンにない段階でサインイン済みセッションから `nonce` を受け取ると、API はその nonce をそのユーザーに紐付けて記録します。その後、ローンチ登録は、呼び出しがそのユーザーのセッションからで、かつ `creatorWallet` がそのユーザーのウォレットのいずれかでない限り、ローンチを `403` で拒否します。セッションの `nonce` を送らない直接の API 連携は影響を受けず、任意の作成者ウォレットで登録できます。

## リクエスト例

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

## 成功レスポンス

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

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `boolean` | 成功時は `true` |
| `existing` | `boolean?` | ローンチが既に登録されている場合は `true`（冪等） |
| `launch.id` | `string` | 一意のローンチ ID |
| `launch.link` | `string` | 公開ローンチページの URL |
| `token.id` | `string` | 一意のトークン ID |
| `token.mintAddress` | `string` | トークンミントの公開鍵 |

{% callout type="note" %}
ローンチが既に登録されている場合、エンドポイントは重複を作成せず、`existing: true` を付けて既存のレコードを返します。
{% /callout %}

{% callout type="note" %}
メインネットのローンチは登録後に [metaplex.com](https://www.metaplex.com) に表示されます。返される `launch.link` は公開ローンチページを指します。
{% /callout %}

## エラーレスポンス

```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [...]
}
```

## エラーコード

| コード | 説明 |
|------|-------------|
| `400` | 無効な入力（`Invalid input data`、`details` 付き）、JSON ではないボディ（`Invalid JSON body`）、オンチェーン状態の不一致、または Genesis アカウントが見つからない |
| `400` | [既存トークン](/ja/api/create-launch#existing-tokens)がチェーンと一致しない。メッセージは不一致の内容を示します。例：`Only tokens whose metadata lists the type "Fungible" can be launched, and this token's metadata lists the type "NonFungible". Choose a different mint.` または `Supply … does not match the token's on-chain supply ….` |
| `400` | チェーンが読み取りを拒否しました：SOL 不足（`code: "INSUFFICIENT_SOL"`）、プログラムエラー（`programError: { programId, errorName }` 付き）、シミュレーションの失敗、アカウントが存在しない、または誤ったタイプのアカウント（`The account at the provided address [...] is not of the expected type [...]`） |
| `422` | `launch.network does not match the requested network`：トップレベルの `network` と `launch.network` が異なります。 |
| `403` | クリエイターウォレットをローンチに結び付けられません。メッセージは `Sign in as the creator of this launch to register it`、`creatorWallet is required for this genesis account`、`creatorWallet is not a wallet of this launch's creator` のいずれかです。 |
| `403` | ローンチがアカウントで有効になっていない機能（既存トークン、カスタム供給量、Raydium CLMM プール、または [Launch Pool とプレセールのクリエイター報酬](/ja/api/create-launch#creator-rewards-on-launch-pool-and-presale)）を使っているか、エージェントが接続したウォレットの所有ではありません。[ローンチ作成のエラーコード](/ja/api/create-launch#error-codes)を参照してください。 |
| `500` | `Failed to register launch`：予期しないエラー（上記のどれにも当てはまらないもの）。内部のエラーはサーバーにログされ、返されません。 |

{% callout type="note" %}
2026年12月より前は、予期しないエラーは内部のエラーテキストとともに `400` を返していました。現在は `Failed to register launch` とともに `500` を返します。
{% /callout %}

## バリデーション

登録エンドポイントは広範なオンチェーンバリデーションを実行します：

- Genesis V2 アカウントを取得し、存在することを確認します
- すべてのバケットアカウントが期待されるアロケーションと一致することを検証します
- トークンメタデータ（名前、シンボル、画像）が入力と一致することを確認します
- ミントのプロパティ（供給量、デシマル、権限）をチェックします

## 推奨：SDK の使用

このエンドポイントを直接呼び出す代わりに、[`createAndRegisterLaunch`](/ja/smart-contracts/genesis/sdk/api-client) を使用することを推奨します。この関数はトランザクションの作成、署名、送信、登録のフロー全体を1回の呼び出しで処理します：

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

SDK の全ドキュメント（3つの統合モードを含む）については、[API クライアント](/ja/smart-contracts/genesis/sdk/api-client)を参照してください。
