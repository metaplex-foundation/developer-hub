---
title: エージェントからの出金
metaTitle: Metaplex API - エージェントウォレットからの出金 | REST API | Metaplex
description: エージェントのウォレットからオーナーに SOL を引き出すトランザクションを構築します。オーナー限定。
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

エージェントの署名者 PDA ウォレットからエージェントのオーナーに SOL を送金するトランザクションを構築します。引き出しができるのは、エージェントの Core アセットの現在のオーナーのみです。 {% .lead %}

## Summary

- エージェントのウォレット PDA が署名できるよう、SOL 送金を `execute` インストラクションでラップします
- トランザクション構築前に、Core アセットに対してサーバー側で所有権を検証します
- オーナーが署名・送信するための未署名トランザクションを返します

## Quick Reference

| 項目 | 値 |
|------|-------|
| **メソッド** | `POST` |
| **パス** | `/agents/{address}/withdraw` |
| **認証** | 不要（所有権はオンチェーンおよび構築時に強制） |
| **レスポンス** | シリアライズ済みトランザクション |

## エンドポイント

```
POST /agents/{address}/withdraw
```

## パスパラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|------|----------|-------------|
| `address` | `string` | はい | エージェントの Core アセットミントアドレス（base58）。 |

## リクエストボディ

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `sender` | `string` | はい | エージェントオーナーのウォレット（base58）。SOL を受け取り、トランザクションに署名します。すべてゼロのアドレス（`11111111111111111111111111111111`）は指定できません。 |
| `amount` | `number` | はい | SOL 単位の金額。`0.000001` から `18446744073` まで。 |
| `network` | `string` | いいえ | `solana-mainnet`（デフォルト）または `solana-devnet`。 |
| `transactionVersion` | `number` | いいえ | `0`（デフォルト）はバージョン0のトランザクションを構築します。`1` は[Solana V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を構築します。V1は最大4,096バイトを格納でき、Address Lookup Tablesは使用できないため、リクエストが返すトランザクション数が少なくなる場合があります。Umi 1.6以降はV1トランザクションの読み取りと署名ができ、`@solana/web3.js` 1.99以降の1.xリリースが必要です。これらの`@solana/web3.js`リリースは単体でも読み取りはできますが署名はできず、それより前のリリースは読み取りもできません。V1を指定する前に、署名するウォレットがV1に対応しているか確認してください。`solana-mainnet`と`solana-devnet`で利用できます。 |

## リクエスト例

```bash
curl -X POST "https://api.metaplex.com/v1/agents/7nE9GvcwsqzYcPUYfm5gxzCKfmPqi68FM7gPaSfG6EQN/withdraw" \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "4Nd1mYvJ9jVexjIXG5oJhanoGWyF7Cz6XkY8dEc4RsyG",
    "amount": 0.25
  }'
```

## レスポンス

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

オーナーはトランザクションをデシリアライズし、署名して送信します — [署名と送信](/ja/api/mint-agent#signing-and-submitting)をご参照ください。

## エラー

| ステータス | ボディ | 意味 |
|--------|------|---------|
| `400` | `{ "success": false, "error": "Invalid input data", "details": [...] }` | ボディまたはアドレスがバリデーションに失敗しました：無効な公開鍵、すべてゼロの `sender`、または許容範囲外の `amount`。`details` は issue オブジェクトの配列です。各 issue の `message` に問題の内容が示されます。たとえば `The all-zero address cannot sign transactions`、`Amount must be at least 0.000001 SOL`、`Amount must be at most 18446744073 SOL` です。 |
| `400` | `{ "success": false, "error": "Invalid JSON body" }` | ボディが有効な JSON ではありません。 |
| `403` | `{ "success": false, "error": "Only the agent owner can withdraw funds" }` | `sender` がエージェントの Core アセットを所有していない。 |
| `404` | `{ "success": false, "error": "Agent not found" }` | 指定されたネットワークのこのアドレスに Core アセットが存在しない。 |
| `400` | `{ "success": false, "error": "<message>" }` | チェーンがビルドを拒否しました：アカウントが存在しない、誤ったタイプのアカウント（`The account at the provided address [...] is not of the expected type [...]`）、プログラムエラー（`programError: { programId, errorName }` 付き）、シミュレーションの失敗、または SOL 不足（`code: "INSUFFICIENT_SOL"` 付き）。 |
| `500` | `{ "success": false, "error": "Failed to prepare withdraw transaction" }` | その他のエラー。内部のエラーはサーバーにログされ、返されません。 |

## Notes

- 構築時の所有権チェックは利便性のためのものです。`execute` インストラクションはいずれにせよオンチェーンで所有権を強制するため、偽造されたリクエストで資金を移動させることはできません。
- 引き出し先は常に `sender`（オーナー）です — 資金を第三者にリダイレクトすることはできません。
- 資金を追加するには [エージェントへの資金供給](/ja/api/fund-agent) をご参照ください。
