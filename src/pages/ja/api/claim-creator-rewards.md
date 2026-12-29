---
title: クリエイター報酬の請求
metaTitle: Metaplex API - クリエイター報酬の請求 | REST API | Metaplex
description: 1回のAPI呼び出しでウォレットのすべてのGenesisボンディングカーブとRaydiumバケットから、またはgenesisAccountで指定した1つのローンチから、クリエイター報酬を請求します。署名準備済みのSolanaトランザクションを返します。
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

ウォレットが対象とするすべてのGenesisボンディングカーブとRaydium CPMMバケットの蓄積したクリエイター報酬を1回の呼び出しで請求します。リクエストで`genesisAccount`を指定した場合は、1つのローンチから請求します。エンドポイントは、ウォレット（または指定された`payer`）が署名して送信する必要があるbase64エンコードされたSolanaトランザクションのリストを返します。{% .lead %}

{% callout type="note" title="SDKラッパーが利用可能" %}
ほとんどのインテグレーターは、Genesis JavaScript SDKの[`claimCreatorRewards`](/ja/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)を使用するべきです — トランザクションのデシリアライズ、エラー解析を処理し、署名のために[Umi アイデンティティ](/ja/dev-tools/umi/getting-started#ウォレットの接続)に直接プラグインします。このエンドポイントを直接呼び出すのは、SDKに依存できない場合か、[1つのローンチから請求する](#claim-creator-rewards-from-one-launch)場合（SDKはまだ対応していません）のみにしてください。
{% /callout %}

## Summary

`POST /v1/creator-rewards/claim` は、1回の呼び出しでウォレットのすべてのボンディングカーブとRaydium CPMMバケットから、またはリクエストで`genesisAccount`を設定した場合は1つのローンチのバケットから、蓄積したクリエイター報酬を請求するために必要なSolanaトランザクションを返します。

- **集約** — 1回のリクエストで対象となるすべてのバケット、または`genesisAccount`を指定した場合は1つのローンチのバケットのみを請求します。請求はできるだけ少ないトランザクションにまとめられます
- **署名** — レスポンスはウォレット（または任意の `payer`）が署名して送信する必要があるbase64エンコードされたSolanaトランザクションです
- **エラー** — 蓄積がない場合はHTTP `400` `"No rewards available to claim"` を返します。呼び出し元は空の配列ではなくエラーで分岐する必要があります
- **SDK ラッパー** — [`claimCreatorRewards`](/ja/smart-contracts/genesis/sdk/api-client#claim-creator-rewards) はデシリアライズ、型付きエラー、Umi 署名を処理します

## エンドポイント

```
POST /v1/creator-rewards/claim
```

| 環境 | ベースURL |
|-------------|----------|
| Devnet & Mainnet | `https://api.metaplex.com` |

## リクエストボディ

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `wallet` | `string` | はい | 請求するクリエイター手数料ウォレットのbase58エンコードされた公開鍵。これはバケットで`creatorFeeWallet`として設定されたウォレット — オーバーライドが設定されていない場合はローンチウォレットです。請求額はこのウォレットに支払われます。`payer`を省略した場合はこのウォレットがトランザクションに署名するため、`wallet`が署名できない場合（例：エージェントのウォレット）は`payer`を指定してください。オールゼロアドレス（`11111111111111111111111111111111`）は拒否されます。 |
| `genesisAccount` | `string` | いいえ | 1つのローンチのbase58エンコードされた[Genesis アカウント](/ja/smart-contracts/genesis)。[`POST /launches/create`](/ja/api/create-launch)の`genesisAccount`、または[`GET /launches`](/ja/api/list-launches)の`genesisAddress`です。指定すると、エンドポイントはそのローンチのクリエイター手数料（`wallet`に支払うボンディングカーブとRaydium CPMMバケット）のみを請求します。省略すると、`wallet`に支払うすべてのローンチから請求します。フィールド名は`genesisAccount`で送信してください。`genesisAddress`を含むボディは拒否されます。 |
| `network` | `string` | いいえ | `'solana-mainnet'`（デフォルト）または`'solana-devnet'`。 |
| `payer` | `string` | いいえ | 返されたトランザクションに署名し、その手数料とアカウントのレントを負担するbase58エンコードされた公開鍵。省略時はデフォルトで`wallet`になります。オールゼロアドレスは拒否されます。 |
| `transactionVersion` | `number` | いいえ | `0`（デフォルト）はバージョン0のトランザクションを構築します。`1` は[Solana V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を構築します。V1は最大4,096バイトを格納でき、Address Lookup Tablesは使用できないため、リクエストが返すトランザクション数が少なくなる場合があります。Umi 1.6以降はV1トランザクションの読み取りと署名ができ、`@solana/web3.js` 1.99以降の1.xリリースが必要です。これらの`@solana/web3.js`リリースは単体でも読み取りはできますが署名はできず、それより前のリリースは読み取りもできません。V1を指定する前に、署名するウォレットがV1に対応しているか確認してください。`solana-mainnet`と`solana-devnet`で利用できます。 |

### `payer`を設定するタイミング

クリエイター手数料ウォレットがSOLを保持していない場合（例：エージェントPDAやコールドウォレット）に、`payer`を別のウォレットに設定します。`payer`は返されたトランザクションに署名する必要があるため、通常はクリエイターの代わりに請求を提出するウォレットです。クリエイター手数料の受取人は引き続き請求されたSOLを受け取ります — `payer`は手数料とレントのみを負担します。

### 1つのローンチからクリエイター報酬を請求する {% #claim-creator-rewards-from-one-launch %}

`wallet`に支払うすべてのローンチではなく、1つのローンチのクリエイター手数料を請求するには、`genesisAccount`を設定します。この場合、エンドポイントはそのローンチのボンディングカーブとRaydium CPMMバケットのうち、クリエイター手数料ウォレットが`wallet`であるものについてのみ請求を構築します。レスポンスの形式は同じです。

```bash
curl -X POST https://api.metaplex.com/v1/creator-rewards/claim \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "CREATOR_FEE_WALLET_ADDRESS_HERE",
    "genesisAccount": "GENESIS_ACCOUNT_ADDRESS_HERE",
    "network": "solana-mainnet"
  }'
```

{% callout type="note" title="SDKでの単一ローンチの請求" %}
Genesis SDKの[`claimCreatorRewards`](/ja/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)はまだ`genesisAccount`を送信しません（`@metaplex-foundation/genesis` 0.44.0は`wallet`、`network`、`payer`を送信します）。対応するまでは、1つのローンチから請求するにはエンドポイントを直接呼び出してください。
{% /callout %}

## リクエスト例

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi,curl,cli" defaultFramework="umi" /%}

## 成功レスポンス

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

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `data.transactions` | `string[]` | base64エンコードされたSolanaトランザクション。それぞれをデシリアライズし、payer（およびクリエイター手数料ウォレットが別の署名者である場合はそれ）が署名して、送信する必要があります。 |
| `data.blockhash.blockhash` | `string` | トランザクションが構築された最近のブロックハッシュ。`confirmTransaction`でこれを使用してください — 新たに取得したブロックハッシュに置き換えないでください。 |
| `data.blockhash.lastValidBlockHeight` | `number` | ブロックハッシュが期限切れになる以降のスロット高さ。 |

{% callout type="note" %}
APIは請求をできるだけ少ないトランザクションにまとめるため、1回のリクエストで返るトランザクションは1つの場合も複数の場合もあります。`transactionVersion: 1` では1つのトランザクションにより多くの請求が収まります。順次送信してください。順序は重要ではありません。
{% /callout %}

## エラーレスポンス

エラーは次の形式で返されます。想定内の拒否は `400` を返し、それ以外のエラーは `Failed to claim creator rewards` とともに `500` を返します。内部のエラーはサーバーにログされ、返されません：

```json
{ "error": { "message": "No rewards available to claim" } }
```

### 既知のエラーメッセージ

| メッセージ | HTTP | 原因 |
|---------|------|-------|
| `No rewards available to claim` | `400` | ウォレットにはどのバケットにも未請求の蓄積クリエイター報酬がありません。`genesisAccount`を指定した場合は、そのローンチのバケットのみが対象です。これは空の`transactions`配列の代わりに返されるため、呼び出し元はこれを例外的でない結果として処理する必要があります。 |
| `✖ Invalid wallet address` | `400` | `wallet`が有効なbase58 Solana公開鍵ではありません。無効な入力には、問題ごとに `✖` で始まる 1 行ずつの読みやすい要約が返されます。 |
| `✖ Wallet cannot be the all-zero address` | `400` | `wallet`が`11111111111111111111111111111111`です。 |
| `✖ Payer cannot be the all-zero address` | `400` | `payer`が`11111111111111111111111111111111`です。 |
| `✖ Invalid genesis account address` | `400` | `genesisAccount`が有効なbase58 Solana公開鍵ではありません。 |
| `✖ Name the launch with genesisAccount, not genesisAddress` | `400` | ボディが`genesisAddress`を送信しています。フィールド名を`genesisAccount`に変更してください。エンドポイントはすべてのローンチから請求する代わりにこのリクエストを拒否します。 |
| `genesisAccount is not a genesis account on <network>` | `400` | そのネットワーク上の`genesisAccount`にあるものがGenesisアカウントではありません：アカウントが存在しない、所有者が異なる、またはアカウントタイプが異なります。 |
| `This launch pays no creator fees to this wallet` | `400` | `genesisAccount`で指定したローンチのどのバケットも`wallet`に支払いません。V1 Genesisアカウント上のローンチにもこのメッセージが返されます。 |
| `Invalid JSON body` | `400` | ボディが有効な JSON ではありません。 |
| `Not enough SOL to cover network fees` | `400` | ウォレットがクレームトランザクションの手数料を賄えません。 |
| プログラムまたはクラスターのエラー | `400` | Solana プログラムがクレームを拒否した、シミュレーションが失敗した、アカウントが存在しない、またはアドレスが誤ったタイプのアカウントを指しています（`The account at the provided address [...] is not of the expected type [...]`）。 |
| `Failed to claim creator rewards` | `500` | その他のエラー。2026年12月より前は、これらは内部のエラーテキストとともに `400` を返していました。 |

{% callout type="warning" title="報酬なしは空配列ではなく400" %}
ウォレットに請求するものがないとき（`genesisAccount`を指定した場合は、そのローンチに請求するものがないとき）、エンドポイントはHTTP `400`とメッセージ`No rewards available to claim`を返します — `transactions: []`を含む`200`は返**されません**。呼び出し元はエラーをキャッチする（または`response.status`と`body.error.message`を確認する）必要があり、これを失敗ではなく「やることなし」のケースとして処理する必要があります。SDKはこれを型付きの`GenesisApiError`として表面化します。[エラー処理](/ja/smart-contracts/genesis/creator-fees#handling-the-no-rewards-case)を参照してください。
{% /callout %}

## 注意事項

- `genesisAccount`を指定した場合、`No rewards available to claim`はそのローンチのバケットに`wallet`の蓄積がないことを意味します。ウォレットには他のローンチで報酬がある可能性があります。
- エンドポイントはバケットレベルで冪等です — 成功した請求の直後に再度呼び出すと、新しい手数料が蓄積されるまで`No rewards available to claim`が返されます。
- 返されたトランザクションは`data.blockhash`のブロックハッシュを使用します。確認に~60〜90秒以上かかると、ブロックハッシュは期限切れになり、新しい一連のトランザクションを取得するために呼び出しを繰り返す必要があります。
- クリエイター報酬はすべてのスワップ（ボンディングカーブ）とLP取引活動（Raydium CPMM）から蓄積されます — このエンドポイントは両方を集約します。基礎となる蓄積メカニクスとバケットごとのフェッチヘルパーについては、[Genesis ボンディングカーブのクリエイター手数料](/ja/smart-contracts/genesis/creator-fees)を参照してください。
- クリエイター手数料ウォレットはバケット作成時に`creatorFeeWallet`を介して設定され、カーブがライブになった後は変更できません。
- Launch Pool とプレセールのローンチではクリエイター報酬がデフォルトでオフです。そのため、`creatorFee` を有効にしてローンチを作成しない限り、それらの Raydium CPMM プールにクリエイター報酬は蓄積されません。[Launch Pool とプレセールのクリエイター報酬](/ja/api/create-launch#creator-rewards-on-launch-pool-and-presale)を参照してください。

## 推奨：SDKを使用

このエンドポイントを直接呼び出す代わりに、`@metaplex-foundation/genesis`の[`claimCreatorRewards`](/ja/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)を使用してください。ただし、1つのローンチから請求する場合は例外です。SDKはまだ`genesisAccount`を送信しないため、この例は`wallet`に支払うすべてのローンチから請求します：

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi" filename="claimCreatorRewards" /%}

完全なSDK表面については[API クライアント](/ja/smart-contracts/genesis/sdk/api-client)ページ、エンドツーエンドの請求ガイドについては[クリエイター手数料](/ja/smart-contracts/genesis/creator-fees)を参照してください。
