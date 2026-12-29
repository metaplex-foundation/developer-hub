---
title: エージェントのミント
metaTitle: Metaplex API - エージェントのミント | REST API | Metaplex
description: エージェントの Core アセットをミントし、オンチェーンアイデンティティを登録する部分署名済みトランザクションを構築します。
method: POST
created: '08-01-2026'
updated: '12-28-2026'
keywords:
  - Agent API
  - mint agent
  - agent registration
  - EIP-8004
about:
  - API endpoint
  - Agent minting
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

エージェント用の MPL Core アセットをミントし、そのアイデンティティを Agent Registry に登録する処理を1ステップで行うトランザクションを構築します。API はエージェントメタデータをオフチェーンに保存し、ウォレットが支払者として共同署名するための部分署名済みトランザクションを返します。 {% .lead %}

## Summary

これは[エージェントのミント](/ja/agents/mint-agent)ガイドの背後にあるエンドポイントです。

- Core アセットの作成と `registerIdentity` の呼び出しを単一のトランザクションで実行
- アセットのキーペアはサーバー側で生成・事前署名されるため、レスポンスには最終的な `assetAddress` が含まれます
- EIP-8004 メタデータとホストされた [A2A AgentCard](/ja/api/get-agent-card)（自作のもの、またはメタデータから合成されたもの）を保存
- 呼び出し元のウォレットが支払者として署名し、トランザクションを送信します

## Quick Reference

| 項目 | 値 |
|------|-------|
| **メソッド** | `POST` |
| **パス** | `/agents/mint` |
| **認証** | 不要 |
| **レスポンス** | シリアライズ済みトランザクション + `assetAddress` |

## エンドポイント

```
POST /agents/mint
```

## リクエストボディ

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `wallet` | `string` | はい | エージェントの支払いとオーナーとなるウォレット（base58）。すべてゼロのアドレス（`11111111111111111111111111111111`）は指定できません。 |
| `network` | `string` | はい | `solana-mainnet` または `solana-devnet`。 |
| `name` | `string` | はい | Core アセットのエージェント名。 |
| `uri` | `string` | はい | アセットのオフチェーン JSON メタデータの URI。 |
| `agentMetadata` | `object` | はい | EIP-8004 エージェント登録 JSON（name、description、image、services、registrations、active、…）。 |
| `collectionAddress` | `string` | いいえ | エージェントをミントする Core コレクション。 |
| `a2aCard` | `object` | いいえ | 事前に構築した A2A AgentCard。省略した場合は `agentMetadata` から合成されます。 |
| `transactionVersion` | `number` | いいえ | `0`（デフォルト）はバージョン0のトランザクションを構築します。`1` は[Solana V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を構築します。V1は最大4,096バイトを格納でき、Address Lookup Tablesは使用できないため、リクエストが返すトランザクション数が少なくなる場合があります。Umi 1.6以降はV1トランザクションの読み取りと署名ができ、`@solana/web3.js` 1.99以降の1.xリリースが必要です。これらの`@solana/web3.js`リリースは単体でも読み取りはできますが署名はできず、それより前のリリースは読み取りもできません。V1を指定する前に、署名するウォレットがV1に対応しているか確認してください。`solana-mainnet`と`solana-devnet`で利用できます。 |

## リクエスト例

```bash
curl -X POST "https://api.metaplex.com/v1/agents/mint" \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "4Nd1mYvJ9jVexjIXG5oJhanoGWyF7Cz6XkY8dEc4RsyG",
    "network": "solana-devnet",
    "name": "Example Agent",
    "uri": "https://example.com/agent-metadata.json",
    "agentMetadata": {
      "name": "Example Agent",
      "description": "An autonomous trading agent.",
      "active": true,
      "services": [],
      "registrations": []
    }
  }'
```

## レスポンス

```json
{
  "success": true,
  "tx": "<base64-encoded partially signed transaction>",
  "blockhash": {
    "blockhash": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    "lastValidBlockHeight": 123456789
  },
  "assetAddress": "7nE9GvcwsqzYcPUYfm5gxzCKfmPqi68FM7gPaSfG6EQN"
}
```

## 署名と送信 {% #signing-and-submitting %}

返されたトランザクションにはアセットキーペアによる署名が既に付与されています。ウォレットが支払者として共同署名し、送信します：

```ts
import { base64 } from "@metaplex-foundation/umi/serializers";

const res = await fetch("https://api.metaplex.com/v1/agents/mint", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(input),
});
const result = await res.json();
if (!result.success) throw new Error(result.error);

const tx = umi.transactions.deserialize(base64.serialize(result.tx));
const signed = await umi.identity.signTransaction(tx);
await umi.rpc.sendTransaction(signed);
```

## エラー

| ステータス | ボディ | 意味 |
|--------|------|---------|
| `400` | `{ "success": false, "error": "Invalid input data", "details": [...] }` | リクエストボディがバリデーションに失敗しました。`details` は issue オブジェクトの配列です。各 issue の `message` に問題の内容が示されます。たとえば、`wallet` がすべてゼロの場合は `The all-zero address cannot sign transactions` です。 |
| `400` | `{ "success": false, "error": "Invalid JSON body" }` | ボディが有効な JSON ではありません。 |
| `400` | `{ "success": false, "error": "<message>" }` | チェーンがビルドを拒否しました：アカウントが存在しない（例：コレクション）、誤ったタイプのアカウント（`The account at the provided address [...] is not of the expected type [...]`）、プログラムエラー（`programError: { programId, errorName }` 付き）、シミュレーションの失敗、または SOL 不足（`code: "INSUFFICIENT_SOL"` 付き）。 |
| `500` | `{ "success": false, "error": "Failed to prepare mint agent" }` | その他のエラー。内部のエラーはサーバーにログされ、返されません。2026年12月より前は、これらは内部のエラーテキストとともに `400` を返していました。 |

## Notes

- Metaplex レジストリエントリ（`solana:101:metaplex`）は `agentMetadata.registrations` の先頭に自動的に追加されます。
- EIP-8004 のコンシューマーが [AgentCard エンドポイント](/ja/api/get-agent-card)を発見できるよう、ホストされた A2A サービスエントリが `services[]` に挿入されます。既に自分で作成済みの場合は何も行われません。
- エージェントレコードはこのエンドポイントの呼び出し時に保存されますが、署名済みトランザクションが確認されインデックスされるまで [エージェント一覧](/ja/api/list-agents) には表示されません。
- SDK を使ったガイド付きのウォークスルーは[エージェントのミント](/ja/agents/mint-agent)をご参照ください。
