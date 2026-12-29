---
title: エージェントへの資金供給
metaTitle: Metaplex API - エージェントウォレットへの資金供給 | REST API | Metaplex
description: 登録済みエージェントのウォレットに資金を供給する、オンチェーンメモ付きの SOL 送金トランザクションを構築します。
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

送信者のウォレットからエージェントの署名者 PDA ウォレットへ、オンチェーンメモ付きで SOL を送金するトランザクションを構築します。誰でも任意のエージェントに資金を供給できます。 {% .lead %}

## Summary

- エージェントのウォレット PDA（エージェントアドレスからサーバー側で解決）に SOL を送金します
- 帰属を示すため、送信者が署名する必須のメモインストラクションを付加します
- 送信者が署名・送信するための未署名トランザクションを返します

## Quick Reference

| 項目 | 値 |
|------|-------|
| **メソッド** | `POST` |
| **パス** | `/agents/{address}/fund` |
| **認証** | 不要 |
| **レスポンス** | シリアライズ済みトランザクション |

## エンドポイント

```
POST /agents/{address}/fund
```

## パスパラメータ

| パラメータ | 型 | 必須 | 説明 |
|-----------|------|----------|-------------|
| `address` | `string` | はい | エージェントの Core アセットミントアドレス（base58）。 |

## リクエストボディ

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `sender` | `string` | はい | SOL を送るウォレット（base58）。トランザクションに署名します。すべてゼロのアドレス（`11111111111111111111111111111111`）は指定できません。 |
| `amount` | `number` | はい | SOL 単位の金額。`0.000001` から `18446744073` まで。 |
| `memo` | `string` | はい | オンチェーンに記録されるメモ（1〜256文字）。 |
| `network` | `string` | いいえ | `solana-mainnet`（デフォルト）または `solana-devnet`。 |
| `transactionVersion` | `number` | いいえ | `0`（デフォルト）はバージョン0のトランザクションを構築します。`1` は[Solana V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を構築します。V1は最大4,096バイトを格納でき、Address Lookup Tablesは使用できないため、リクエストが返すトランザクション数が少なくなる場合があります。Umi 1.6以降はV1トランザクションの読み取りと署名ができ、`@solana/web3.js` 1.99以降の1.xリリースが必要です。これらの`@solana/web3.js`リリースは単体でも読み取りはできますが署名はできず、それより前のリリースは読み取りもできません。V1を指定する前に、署名するウォレットがV1に対応しているか確認してください。`solana-mainnet`と`solana-devnet`で利用できます。 |

## リクエスト例

```bash
curl -X POST "https://api.metaplex.com/v1/agents/7nE9GvcwsqzYcPUYfm5gxzCKfmPqi68FM7gPaSfG6EQN/fund" \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "4Nd1mYvJ9jVexjIXG5oJhanoGWyF7Cz6XkY8dEc4RsyG",
    "amount": 0.5,
    "memo": "Operating budget for July"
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

送信者はトランザクションをデシリアライズし、署名して送信します — [署名と送信](/ja/api/mint-agent#signing-and-submitting)をご参照ください。

## エラー

| ステータス | ボディ | 意味 |
|--------|------|---------|
| `400` | `{ "success": false, "error": "Invalid input data", "details": [...] }` | ボディがバリデーションに失敗しました：無効な公開鍵、すべてゼロの `sender`、許容範囲外の `amount`、またはメモの欠落。`details` は issue オブジェクトの配列です。各 issue の `message` に問題の内容が示されます。たとえば `The all-zero address cannot sign transactions`、`Amount must be at least 0.000001 SOL`、`Amount must be at most 18446744073 SOL` です。 |
| `400` | `{ "success": false, "error": "Invalid JSON body" }` | ボディが有効な JSON ではありません。 |
| `404` | `{ "success": false, "error": "Agent not found" }` | 指定されたネットワークのこのアドレスに登録されたエージェントが存在しない。 |
| `400` | `{ "success": false, "error": "<message>" }` | チェーンがビルドを拒否しました：アカウントが存在しない、誤ったタイプのアカウント（`The account at the provided address [...] is not of the expected type [...]`）、プログラムエラー（`programError: { programId, errorName }` 付き）、シミュレーションの失敗、または SOL 不足（`code: "INSUFFICIENT_SOL"` 付き）。 |
| `500` | `{ "success": false, "error": "Failed to prepare fund transaction" }` | その他のエラー。内部のエラーはサーバーにログされ、返されません。 |

## Notes

- 送金先は Core アセットアドレスではなく、エージェントの**ウォレット PDA** です — API が自動的に解決します。
- 資金を引き出すには、エージェントのオーナーが [エージェントからの出金](/ja/api/withdraw-agent) を使用します。
- エージェントウォレットの背後にある概念については、[エージェントファイナンス](/ja/agents/agent-finance)をご参照ください。
