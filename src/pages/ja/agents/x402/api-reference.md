---
title: Metaplex x402 APIリファレンス
metaTitle: Metaplex x402 APIリファレンス - エンドポイント、料金、クライアントエクスポート | Metaplex
description: Metaplex x402 APIの完全なリファレンス。ベースURL、チャット補完・画像生成・Solana RPCの各エンドポイント、無料のディスカバリーエンドポイント、委任ルート、支払いチャレンジのフィールド、最新の料金、クライアントが公開するヘルパーとオプションを解説します。
keywords:
  - Metaplex x402 API
  - x402 endpoints
  - x402 pricing
  - OpenAI compatible endpoint
  - Solana RPC endpoint
  - MetaplexSvmExactScheme
  - payment required header
about:
  - Metaplex x402
  - API Reference
  - Solana
  - Metaplex
proficiencyLevel: Intermediate
programmingLanguage:
  - TypeScript
created: '09-08-2026'
updated: '01-02-2027'
---

Metaplex x402 APIは`https://api.metaplex.com/x402`で提供され、3つの有料サービス、2つの無料ディスカバリーエンドポイント、4つのエージェント委任ルートを公開しています。このページはエンドポイント、料金、クライアントエクスポートのリファレンスです。有料エンドポイントに必要な支払い対応`fetch`の構築方法は[支払いモードガイド](/ja/agents/x402/payment-modes)で説明しています。{% .lead %}

## 概要 {% #summary %}

すべての有料エンドポイントは、未払いのリクエストに対してHTTP `402`と、何をいくら支払えばよいかを正確に記述した`PAYMENT-REQUIRED`ヘッダーを返し、クライアントは支払い証明と共に再試行します。標準ウォレットモードと、Coreアセットまたはエージェントが直接支払うモードでは、支払いごとにローカルで署名します。委任されたエージェントの場合は、メッセージ署名で一度認証を行い、サービスがエージェントのウォレットから支払いを構築します。ディスカバリーエンドポイントには支払いも署名者も不要です。

- **ベースURL** — APIは`https://api.metaplex.com/x402`、Solana JSON-RPCは`https://api.metaplex.com/x402/rpc`
- **ワイヤーフォーマット** — チャットと画像は正規のOpenAIリクエスト/レスポンスボディ、RPCは標準のSolana JSON-RPC
- **決済** — Solanaメインネット上のUSDC、x402プロトコルバージョン2、`exact`スキーム
- **クライアントバージョン** — `@metaplex-foundation/x402` `0.2.0`、Node.js 20.19+（v20）または 22.12+、`import` と `require()` のエントリポイントに対応。peer dependencies: `@solana/kit` 8 以降と `@metaplex-foundation/umi` 1.6 以降の 1.x リリース
- **推論の支払い** — チャットまたは画像のリクエストは、モデルの実行前にリクエストから料金が算出されます。支払いは先に決済され、決済済みの支払いは返金されません

## ベースURLと定数 {% #base-urls-and-constants %}

クライアントは両方のベースURLをエクスポートしているため、アプリケーション側でハードコードする必要はありません。

| 定数 | 値 |
|------|-----|
| `METAPLEX_X402_BASE_URL` | `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | `https://api.metaplex.com/x402/rpc` |

## エンドポイント {% #endpoints %}

有料エンドポイントには支払い対応の`fetch`が必要で、無料エンドポイントには不要です。

| メソッド | パス | 支払い | 説明 |
|---------|------|-------|------|
| `GET` | `/x402/models` | 無料 | 利用可能なモデルID |
| `GET` | `/x402/pricing` | 無料 | モデル単価、リクエスト最低額、RPCメソッド別価格、法務URL |
| `POST` | `/x402/chat/completions` | 有料 | OpenAI互換のチャット補完 |
| `POST` | `/x402/images/generations` | 有料 | OpenAI互換の画像生成 |
| `POST` | `/x402/rpc` | 有料 | [価格が設定されたメソッド](#solana-rpc-pricing)のSolana JSON-RPC、HTTPのみ |
| `GET` | `/x402/core-execute-delegate/status` | 無料 | Coreアセットの委任ステータス |
| `POST` | `/x402/core-execute-delegate/approve` | 無料 | 実行委任の承認 |
| `POST` | `/x402/core-execute-delegate/revoke` | 無料 | 実行委任の取り消し |
| `POST` | `/x402/core-execute-delegate/auth` | 無料 | Sign-In-With-X署名を24時間有効なベアラートークンと交換 |

委任ルートは[クライアントエクスポート](#client-exports)に挙げたSDKヘルパーでラップされています。ルートを直接呼ばず、これらのヘルパーを使ってください。

## ディスカバリーエンドポイント {% #discovery-endpoints %}

ディスカバリーエンドポイントは無料で呼び出せ、クライアントのヘルパー経由で型付きデータを返します。

```ts {% title="支払いなしでモデルと料金を取得する" %}
import { getModels, getPricing } from '@metaplex-foundation/x402';

// Available model IDs, e.g. 'openai/gpt-5.4-mini'.
const models = await getModels();

// Per-model token rates, request minimums, RPC method prices, and legal URLs.
const pricing = await getPricing();
```

`GET /x402/models`はOpenAI形式のモデル一覧を返します。

```json {% title="GET /x402/models のレスポンス（抜粋）" %}
{
  "object": "list",
  "data": [
    { "id": "anthropic/claude-opus-4.8", "object": "model", "created": 0, "owned_by": "anthropic" },
    { "id": "openai/gpt-5.4-mini", "object": "model", "created": 0, "owned_by": "openai" }
  ]
}
```

## チャット補完エンドポイント {% #chat-completions-endpoint %}

`POST /x402/chat/completions`は正規のOpenAIチャット補完ボディを受け取って返し、モデルは`<provider>/<model>`形式で指定します。

```ts {% title="OpenAI SDKによるチャット補完" %}
import { METAPLEX_X402_BASE_URL } from '@metaplex-foundation/x402';
import OpenAI from 'openai';

const openai = new OpenAI({
  // The OpenAI SDK requires a value, but this gateway authenticates by payment.
  apiKey: 'x402',
  baseURL: METAPLEX_X402_BASE_URL,
  fetch: fetchWithPayment,
});

const completion = await openai.chat.completions.create({
  model: 'openai/gpt-5.4-mini',
  messages: [{ role: 'user', content: 'Say hi in one word.' }],
});
```

Vercel AI SDKは、OpenAI互換プロバイダーを介して同じエンドポイントに到達します。

```ts {% title="Vercel AI SDKによるチャット補完" %}
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { METAPLEX_X402_BASE_URL } from '@metaplex-foundation/x402';
import { generateText } from 'ai';

const metaplex = createOpenAICompatible({
  name: 'metaplex-x402',
  apiKey: 'x402',
  baseURL: METAPLEX_X402_BASE_URL,
  fetch: fetchWithPayment,
});

const { text } = await generateText({
  model: metaplex.chatModel('openai/gpt-5.4-mini'),
  prompt: 'Say hi in one word.',
});
```

### チャット補完リクエストの制限 {% #chat-completion-request-limits %}

チャット補完エンドポイントは支払いの前に各リクエストを確認し、フィールドが以下のルールに沿わない場合は、支払いなしで`400`を返します。

| リクエストフィールド | ルール |
|-----------------|-------|
| `model` | `GET /x402/models`が返すチャットモデルのID |
| `max_tokens`、`max_completion_tokens` | 正の整数。補完の上限は2つの値のうち大きいほうで、リクエストがどちらも送らない場合は`1,024`、最大で`32,768`です。それより大きい値は`32,768`に引き下げられます。レスポンスはこの上限で停止します。回答する前に思考または推論（reasoning）を行うモデルでは、この上限にそれらのトークンも含まれます |
| `n` | `1`のみ |
| `stream` | `false`のみ。このエンドポイントはストリーミングしません |
| `service_tier` | `auto`または`default`のみ |
| メッセージのコンテンツパート | `text`、`image_url`、`refusal`のパートのみ。ファイルと音声のパートは拒否されます |
| OpenAIモデルでの画像の`detail` | `low`、`high`、`auto`のいずれか。エンドポイントは`auto`と省略された`detail`を`high`として送信します |

### 一部のモデルが拒否するリクエストフィールド {% #request-fields-that-some-models-reject %}

エンドポイントは、それ以外のすべてのリクエストフィールドをモデルプロバイダーに転送します。プロバイダーは、一部のモデルで一部のフィールドを拒否します。プロバイダーが応答するのは支払いの決済後なので、そのリクエストは課金され、プロバイダー自身のメッセージとともに`400`が返されます。モデルとフィールドの新しい組み合わせは、まず小さな`max_tokens`で確認してください。

以下の表は、2026-12-15に測定した拒否の一覧です。プロバイダーはこれらのルールを予告なく変更します。Anthropicは自社のルールを[OpenAI SDK互換性](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk)のページに、OpenAIは自社のルールを各[モデルページ](https://developers.openai.com/api/docs/models)に記載しています。

| リクエストフィールド | 拒否するモデル |
|---------------|-----------------------|
| `temperature`（`0.2`で測定） | `anthropic/claude-fable-5.2`、`anthropic/claude-opus-5.5`、`anthropic/claude-sonnet-5.5`、`anthropic/claude-haiku-5.5`、`anthropic/claude-opus-4.8`、`anthropic/claude-opus-4.7`、`openai/gpt-6.3-astra`、`openai/gpt-6.2-sol`、`openai/gpt-6.1-terra`、`openai/gpt-6-luna`、`openai/gpt-5.5` |
| `tools`（モデルの既定の推論設定の場合） | `openai/gpt-6.3-astra`、`openai/gpt-6.2-sol`、`openai/gpt-6.1-terra`、`openai/gpt-6-luna` |
| `tool_choice: "required"` | `anthropic/claude-fable-5.2`、`anthropic/claude-opus-5.5`、`anthropic/claude-sonnet-5.5`、および上の行の4つのOpenAIモデル |

Anthropicのすべてのモデルは、`tool_choice: "auto"`を指定した`tools`を受け付けました。`openai/gpt-5.5`、`openai/gpt-5.4`、`openai/gpt-5.4-mini`、`openai/gpt-5.4-nano`も同様でした。

## 画像生成エンドポイント {% #image-generation-endpoint %}

`POST /x402/images/generations`は正規のOpenAI画像生成ボディを受け取ります。

```ts {% title="OpenAI SDKによる画像生成" %}
const image = await openai.images.generate({
  model: 'openai/gpt-image-2',
  prompt: 'A yellow square.',
  size: '1024x1024',
  quality: 'low',
});
```

```ts {% title="Vercel AI SDKによる画像生成" %}
import { generateImage } from 'ai';

const { image } = await generateImage({
  model: metaplex.imageModel('openai/gpt-image-2'),
  prompt: 'A yellow square.',
  size: '1024x1024',
});
```

{% callout type="warning" title="すべての画像リクエストでサイズと品質を指定してください" %}
`size`を省略するか`auto`にすると`1024x1024`として、`quality`を省略するか`auto`にすると`high`として料金が算出されます。これらは最も高額な選択肢なので、どちらも指定しないリクエストは画像1枚あたり約`$0.21`かかります。上記のVercel AI SDKの例は`quality`を送信していないため、`high`として料金が算出されます。
{% /callout %}

### 画像生成リクエストの制限 {% #image-generation-request-limits %}

画像生成エンドポイントは支払いの前に各リクエストを確認し、フィールドが以下のルールに沿わない場合は、支払いなしで`400`を返します。

| リクエストフィールド | ルール |
|-----------------|-------|
| `model` | `openai/gpt-image-2` |
| `prompt` | 必須 |
| `n` | `1`〜`4`。既定は`1` |
| `size` | `1024x1024`、`1536x1024`、`1024x1536`、`auto`のいずれか |
| `quality` | `low`、`medium`、`high`、`auto`のいずれか |
| `response_format` | `b64_json`のみ。エンドポイントは画像をbase64で返します |
| `stream` | `false`のみ |

## Solana RPCエンドポイント {% #solana-rpc-endpoint %}

`POST /x402/rpc`は、[Solana RPCの料金](#solana-rpc-pricing)に記載されたメソッドに対する標準のSolana JSON-RPCリクエストを1件受け付け、リクエストごとに個別に課金・決済します。それ以外のメソッドとバッチリクエストには、支払いなしで`400`を返します。[DAS](/ja/solana/rpcs-and-das)メソッドは提供されません。

```ts {% title="Solana KitによるSolana RPC" %}
import { createSolanaRpcFromTransport, type RpcTransport } from '@solana/kit';
import { METAPLEX_X402_RPC_URL } from '@metaplex-foundation/x402';

const rpcTransport: RpcTransport = async ({ payload, signal }) => {
  const response = await fetchWithPayment(METAPLEX_X402_RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: signal ?? null,
  });

  return response.json();
};

const rpc = createSolanaRpcFromTransport(rpcTransport);
const slot = await rpc.getSlot().send();
```

```ts {% title="web3.jsによるSolana RPC" %}
import { METAPLEX_X402_RPC_URL } from '@metaplex-foundation/x402';
import { Connection } from '@solana/web3.js';

const connection = new Connection(METAPLEX_X402_RPC_URL, {
  fetch: fetchWithPayment,
});
const slot = await connection.getSlot();
```

{% callout type="warning" title="x402のRPCエンドポイントはHTTP専用です" %}
WebSocket接続とサブスクリプションはサポートされていません。`accountSubscribe`や`logsSubscribe`などのサブスクリプションメソッドには従来のRPCプロバイダーを使ってください。
{% /callout %}

## 支払いチャレンジのフィールド {% #payment-challenge-fields %}

有料エンドポイントへの未払いリクエストは、base64エンコードされた`PAYMENT-REQUIRED`ヘッダーとともにHTTP `402`を返します。`@metaplex-foundation/x402`で構築したクライアントはこれを自動的に解析します。以下のフィールドは、デバッグ用途およびJavaScript以外のクライアント向けのドキュメントです。

このヘッダーを持つ `402` の JSON ボディには理由だけが入ります。リクエストに支払いがなかった場合は `{ "error": "Payment required" }`、サービスが送られた支払いを受け付けなかった場合はその拒否理由です。支払う内容はボディではなくヘッダーから読み取ってください。2026-12-23 より前のボディは `{}` でした。決済の段階で拒否された支払いへの `402` には `PAYMENT-REQUIRED` ヘッダーがありません。ボディは `{}` で、理由は `PAYMENT-RESPONSE` ヘッダーに示されます。

| フィールド | 値の例 | 意味 |
|-----------|-------|------|
| `x402Version` | `2` | プロトコルバージョン |
| `accepts[].scheme` | `exact` | 支払いスキーム |
| `accepts[].network` | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` | SolanaメインネットのCAIP-2ネットワーク識別子 |
| `accepts[].asset` | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | USDCのミント |
| `accepts[].amount` | `5427` | アセットの最小単位での金額 — `5427`は`$0.005427` |
| `accepts[].payTo` | `9AYgwvWMhZuir6rZoto13jrU1oZA1XxRDhqPznxyomHv` | 受取アカウント |
| `accepts[].maxTimeoutSeconds` | `300` | 支払いを送信しなければならない時間枠 |
| `accepts[].extra.paymentFlow` | `upfront` | チャットと画像のリクエストのみ。支払いはモデルの実行前に決済されます |
| `accepts[].extra.maxUsage` | `{ "prompt_tokens": 1092, "completion_tokens": 1024 }` | チャットと画像のリクエストのみ。金額の支払い対象となるトークン使用量。画像リクエストでは`input_text_tokens`と`output_image_tokens`で表されます |
| `accepts[].extra.memo` | `metaplex:x402:chat.completions` | 決済とともに書き込まれるMemo |
| `accepts[].extra.feePayer` | 公開鍵 | 支払いトランザクションのネットワーク手数料を負担するアカウント |
| `accepts[].extra.transactionVersions` | `[0, 1]` | サービスが受け付けるトランザクションメッセージのバージョン。レガシーメッセージはバージョン`0`として扱われます |
| `extensions["metaplex-core-execute-delegate"]` | オブジェクト | 委任認証の詳細 — `sign-in-with-x`、ベアラートークン、トークンエンドポイント、支払い元アセットを指定する`X-METAPLEX-CORE-ASSET`ヘッダー |

{% callout type="note" title="推論の料金はモデルの実行前に算出されます" %}
チャットまたは画像のリクエストに対する`402`チャレンジはリクエストだけから算出され、未払いのリクエストではモデルは実行されません。`maxUsage`は、金額の支払い対象となるトークン数を示します。レスポンスヘッダーの`PAYMENT-REQUIRED`と`PAYMENT-RESPONSE`はどちらもCORSで公開されています。
{% /callout %}

## エラーとレート制限 {% #errors-and-rate-limits %}

有料エンドポイントは、エンドポイント自身またはモデルプロバイダーが拒否するリクエストには `400`、支払いが必要な場合は `402`、委任リクエストがサインインしたウォレットの所有していない Core アセットを指定した場合は `403`、送信済みの支払いがまだ確認中の場合は `425`、すでに使用された支払いには `410`、呼び出しが失敗した場合は `422`、`429` または `5xx` を返します。どのレスポンスが支払いの決済後に返されるかは、以下の表に示します。

| ステータス | エンドポイント | 意味 | 対処 |
|------|------|------|------|
| `400` | すべての有料エンドポイント | エンドポイントが支払いの前にリクエストを拒否しました。たとえば、不明なモデルや提供されていない RPC メソッドの場合です。ボディ：チャットと画像では `{ "error": { "message": "..." } }`、RPC では `{ "error": "..." }`。拒否された委任リクエストは RPC でのボディが異なります。次の 2 行を参照してください | リクエストを修正します |
| `400` | すべての有料エンドポイント（委任リクエストのみ） | リクエストには有効な Bearer トークンがありますが、指定された Core アセットが不正です。すべてのエンドポイント（RPC を含む）のボディ：`{ "error": { "message": "..." } }`。`message` は `Missing Metaplex Core asset`（`X-METAPLEX-CORE-ASSET` ヘッダーがない）、`Invalid Metaplex Core asset address`、または `The account is not a Metaplex Core asset` です。支払いは行われません。2026-12-24 より前は `500` が返されていました | `X-METAPLEX-CORE-ASSET` ヘッダーで、実在する Core アセットのアドレスを送ります |
| `400` | すべての有料エンドポイント（委任リクエストのみ） | リクエストには Bearer トークンと、デコードすると不正な形の JSON になる `X-DELEGATED-PAYMENT-REQUIRED` ヘッダーがあります。すべてのエンドポイント（RPC を含む）のボディ：`{ "error": { "message": "Invalid X-DELEGATED-PAYMENT-REQUIRED header: ..." } }`。最初の不正なフィールドが示されます。支払いは行われません | エンドポイント自身の `402` の `PAYMENT-REQUIRED` の値をそのまま転送するか、ヘッダーを省略します |
| `400` | `/x402/chat/completions`、`/x402/images/generations` | 支払いの決済後に、サービスの安全性ガードレールまたはモデルプロバイダーがリクエストを拒否しました。メッセージは `The payment for this request settled and is not refunded.` で終わります | リクエストを修正します。新しいリクエストは新しい支払いになります |
| `401` | `/x402/core-execute-delegate/auth` | Sign-In-With-X の証明がないか、読み取りまたは検証ができませんでした。ボディ：`{ "success": false, "error": "..." }`。`error` は `missing sign-in proof`、`invalid sign-in proof`（base64 や JSON として不正、またはフィールドが欠けているヘッダー）、`unsupported sign-in network`、または期限切れの証明など検証に失敗した理由です。読み取れないヘッダーには 2026-12-18 より前は `500` が返されていました | 新しい証明に署名して、もう一度交換します。委任された支払いクライアントはこれを自動で行います |
| `402` | すべての有料エンドポイント | 支払いが必要です。`PAYMENT-REQUIRED` ヘッダーが支払う内容を示します | 支払ってから再試行します。`@metaplex-foundation/x402` クライアントは自動で行います |
| `403` | すべての有料エンドポイント（委任リクエストのみ） | サインインしたウォレットは、`X-METAPLEX-CORE-ASSET` の Core アセットを所有していません。すべてのエンドポイント（RPC を含む）のボディ：`{ "error": { "message": "Authenticated wallet does not own Metaplex Core asset" } }`。支払いは行われません。2026-12-24 より前は `500` が返されていました | アセットを所有するウォレットでサインインするか、そのウォレットが所有するアセットを指定します |
| `410` | すべての有料エンドポイント | その支払いはすでにレスポンスに使用されています。ボディ：`{ "error": { "message": "This payment was already used", "code": "payment_already_used" } }`、`x-should-retry: false` 付き | リクエストをもう一度送り、新しいチャレンジに対して支払います |
| `422` | すべての有料エンドポイント | Core アセットまたはエージェント（スマートウォレット）の支払いは反映されましたが、サービスはその USDC 転送を確認できなかったため、リクエストは処理されませんでした。ボディ：`{ "error": { "code": "payment_unconfirmed", "transaction": "..." } }`、`x-should-retry: false` 付き | 再度支払わないでください。`transaction` のシグネチャをオンチェーンで確認します |
| `425` | すべての有料エンドポイント | 支払いは送信されましたが、まだ確認されていません。ボディ：`{ "error": { "code": "payment_pending", "transaction": "..." } }`（`transaction` はサービスがシグネチャを把握している場合のみ）、`Retry-After: 5`、`x-should-retry: false`、および `PAYMENT-RESPONSE` レシート付き | `Retry-After` の秒数だけ待ち、同じ `PAYMENT-SIGNATURE` ヘッダーまたは Bearer トークンで同じリクエストをもう一度送ります。再度支払わないでください。[保留中の支払いの再試行](#retrying-a-pending-payment)を参照 |
| `429` | `/x402/chat/completions`、`/x402/images/generations` | 支払いの決済後に、上流の AI ゲートウェイがモデル呼び出しをレート制限しました。ボディ：`{ "error": { "message": "Inference is rate limited, retry later. The payment for this request settled and is not refunded." } }` | `Retry-After` ヘッダーの秒数だけ待ってから、リクエストをもう一度送ります。新しいリクエストは新しい支払いになります |
| `5xx` | すべてのエンドポイント | サーバーまたは上流の障害 | バックオフを入れて再試行します。チャットと画像では、再試行は新しい支払いになります |

チャットまたは画像の支払いはモデルの実行前に決済されるため、`402` のステップの後でモデル呼び出しが失敗しても課金されます。その場合、エラーメッセージは `The payment for this request settled and is not refunded.` で終わります。`Retry-After` はゲートウェイ自身の値で、ゲートウェイが送らない場合は `60` です。CORS で公開されているため、ブラウザークライアントも読み取れます。`/x402/rpc` エンドポイントは、上流 RPC 自身のステータスをそのまま通し、`Retry-After` は付きません。`/x402/rpc` エンドポイントが課金するのはそのステータスが `400` 未満の場合だけなので、HTTP `200` で届く JSON-RPC エラーは課金対象になります。

サービスは、支払い済みのすべてのチャットプロンプトに対して、モデルの実行前に安全性ガードレールを適用します。ガードレールは、安全でないコンテンツとプロンプトインジェクションのパターンをブロックします。ブロックされたプロンプトには、`Prompt blocked by AI Gateway guardrails` を含むメッセージとともに `400` が返され、課金されます。同じガードレールがモデルのレスポンスを確認し、レスポンスがブロックされた場合も課金されます。

{% callout type="warning" title="支払い済みの推論リクエストの再試行は新しい支払いになります" %}
支払い対応の `fetch` は `402` にしか反応しないため、それ以外のステータスはすべてそのままコードに渡されます。上記の例で使っている OpenAI SDK と Vercel AI SDK は、`408`、`409`、`429`、`5xx` のレスポンスを自動で再試行します（デフォルトは2回）。失敗した呼び出しは返金されないため、これらの再試行のたびに改めて支払いが発生します。各再試行を自分で判断するには、OpenAI クライアントに `maxRetries: 0` を設定するか、`generateText` と `generateImage` に `maxRetries: 0` を渡してください。`429` が返された後は、リクエストをもう一度送る前に `Retry-After` の秒数だけ待ってください。 `410`、`422`、`425` のレスポンスには `x-should-retry: false` が付いており、どちらの SDK もこれらを自動では再試行しません。
{% /callout %}

### 保留中の支払いの再試行 {% #retrying-a-pending-payment %}

`425` のレスポンスは、支払いトランザクションは送信されたものの、サービスが待つ約15秒以内に確認されなかったことを意味します。そのトランザクションは、その後に反映される可能性があります。このレスポンスが導入される前は、同じ状況で `402` が返されたため、x402 クライアントが二重に支払ってしまっていました。

- **同じ支払いを再送します。** `Retry-After` の秒数（`5`）だけ待ってから、同じ `PAYMENT-SIGNATURE` ヘッダーで同じリクエストを送ります。サービスは新しいトランザクションを送らず、すでに送信したトランザクションを確認し、それが反映されたらリクエストを処理します。
- **委任されたエージェントは自動で再送します。** Bearer トークンを使う場合、サービスは保留中のリクエストのために作成した支払いを120秒間保持し、リクエストが繰り返されたときに同じ支払いを再送します。120秒を過ぎると古いトランザクションは反映されなくなり、再送では新しい支払いが作成されます。
- **支払い対応の `fetch` は `425` を再試行しません。** `402` にしか反応しないため、`425` はそのままコードに渡されます。支払い対応の `fetch` 経由で再試行しないでください。リクエストを未払いで送って `402` を受け取り、最初の支払いがまだ反映される可能性がある間に再度支払ってしまいます。代わりに支払い済みのリクエストを記録し、以下の例のように通常の `fetch` で再送してください。
- **Solana RPC は信頼性が劣ります。** 同じ支払いでの再試行は、`/x402/chat/completions` と `/x402/images/generations` では確実です。`/x402/rpc` での再試行は支払いを再度検証するため、最初の支払いが反映された後でも `402` が返ることがあります。

保留中の支払いは5分間保持されます。`Retry-After` よりかなり遅れて届いた再試行には、`402` が返されることがあります。

`wrapFetchWithPayment` は、送信する各 `Request` を渡された `fetch` に渡すため、記録用の `fetch` で支払い済みのリクエストを保持し、変更せずに再送できます。

{% code-tabs-imported from="agents/x402_retry_pending_payment" frameworks="umi" filename="retry-pending-payment.ts" /%}

## チャット補完の料金 {% #chat-completion-pricing %}

チャットモデルは100万トークンあたりの単価で、入力・キャッシュ入力・出力それぞれに個別のレートがあり、1リクエストあたり`$0.001`の最低額が適用されます。以下のレートは2026-12-16に`GET /x402/pricing`から取得したものです。

| モデル | 入力 | キャッシュ入力 | 出力 |
|-------|------|-------------|------|
| `anthropic/claude-fable-5.2` | $8.00 | $0.20 | $40.00 |
| `anthropic/claude-opus-5.5` | $4.00 | $0.20 | $20.00 |
| `anthropic/claude-sonnet-5.5` | $2.00 | $0.10 | $10.00 |
| `anthropic/claude-haiku-5.5` | $0.10 | $0.01 | $0.50 |
| `anthropic/claude-opus-4.8` | $5.00 | $0.50 | $25.00 |
| `anthropic/claude-opus-4.7` | $5.00 | $0.50 | $25.00 |
| `anthropic/claude-opus-4.6` | $5.00 | $0.50 | $25.00 |
| `anthropic/claude-sonnet-4.6` | $3.00 | $0.30 | $15.00 |
| `anthropic/claude-haiku-4.5` | $1.00 | $0.10 | $5.00 |
| `openai/gpt-6.3-astra` | $8.00 | $0.40 | $40.00 |
| `openai/gpt-6.2-sol` | $2.00 | $0.10 | $10.00 |
| `openai/gpt-6.1-terra` | $1.00 | $0.05 | $5.00 |
| `openai/gpt-6-luna` | $0.10 | $0.01 | $0.50 |
| `openai/gpt-5.5` | $5.00 | $0.50 | $30.00 |
| `openai/gpt-5.4` | $2.50 | $0.25 | $15.00 |
| `openai/gpt-5.4-mini` | $0.75 | $0.075 | $4.50 |
| `openai/gpt-5.4-nano` | $0.20 | $0.02 | $1.25 |

7つのモデルは、[プロンプト推定値](#chat-completion-request-price)がそのモデルのしきい値を超えるとロングコンテキストの高いレートが適用されます。その場合、高いレートはリクエスト全体に適用されます。

| モデル | しきい値 | ロングコンテキスト入力 | ロングコンテキスト出力 |
|-------|-----------|--------------------|---------------------|
| `anthropic/claude-haiku-5.5` | 100,000トークン | $0.50 | $2.50 |
| `openai/gpt-6.3-astra` | 272,000トークン | $16.00 | $60.00 |
| `openai/gpt-6.2-sol` | 272,000トークン | $4.00 | $15.00 |
| `openai/gpt-6.1-terra` | 272,000トークン | $2.00 | $7.50 |
| `openai/gpt-6-luna` | 272,000トークン | $0.20 | $0.75 |
| `openai/gpt-5.5` | 272,000トークン | $10.00 | $45.00 |
| `openai/gpt-5.4` | 272,000トークン | $5.00 | $22.50 |

プロンプト推定値は、画像パートを除いたリクエストボディの1バイトを1トークンとして数えます。そのため、約100,000バイトのテキストを含むリクエストは、そのテキストのトークン数がはるかに少なくても、`anthropic/claude-haiku-5.5`のしきい値に達します。

### チャット補完リクエストの価格 {% #chat-completion-request-price %}

チャット補完リクエストの価格は、モデルの実行前に、そのリクエストでかかりうる最大額で確定します。これは、入力レートで計算したプロンプト推定値と、出力レートで計算した補完の上限を合計した額です。

| 価格の構成要素 | エンドポイントでの数え方 |
|-------------|--------------------|
| プロンプト推定値 | 画像パートを除いたJSONリクエストボディの1バイトにつき1トークン、加えて画像パート1つにつき`10,000`トークン、さらに`1,000`トークン |
| 補完の上限 | `max_tokens`または`max_completion_tokens`。リクエストがどちらも送らない場合は`1,024`、最大で`32,768` |
| ロングコンテキストのレート | プロンプト推定値が上記の表に示すモデルのしきい値を超える場合に適用 |

プロンプト推定値は、ほとんどのテキストが実際に使うトークン数より多くなります。推定値に含まれるトークンはすべて入力レートで課金され、キャッシュ入力のレートが適用されることはありません。モデルの出力がそれより少なくても、補完の上限全体に対して支払います。たとえば、[チャット補完エンドポイント](#chat-completions-endpoint)に示した`openai/gpt-5.4-mini`のリクエストは、上限なしで約`$0.0054`、`max_tokens: 64`で約`$0.0011`かかります。

## 画像生成の料金 {% #image-generation-pricing %}

画像モデルは4区分について100万トークンあたりで課金され、同じく1リクエストあたり`$0.001`の最低額が適用されます。

| モデル | 入力テキスト | 入力画像 | 出力画像 | 出力テキスト |
|-------|------------|---------|---------|------------|
| `openai/gpt-image-2` | $5.00 | $8.00 | $30.00 | $10.00 |

### 画像生成リクエストの価格 {% #image-generation-request-price %}

画像生成リクエストの価格は、モデルの実行前に、プロンプトの長さ、画像の枚数、サイズ、品質から確定します。エンドポイントは、プロンプトを1バイトにつき1トークンとして数えて`100`トークンを加え、入力テキストのレートで課金します。以下の表のトークン数の`n`倍には、出力画像のレートで課金します。入力画像と出力テキストのレートでは課金されません。

| サイズ | `low` | `medium` | `high` |
|------|-------|----------|--------|
| `1024x1024` | 196トークン | 1,756トークン | 7,024トークン |
| `1536x1024`、`1024x1536` | 158トークン | 1,372トークン | 5,488トークン |

`1024x1024`の画像1枚の費用は、`low`品質で約`$0.006`、`high`品質で約`$0.21`です。

## Solana RPCの料金 {% #solana-rpc-pricing %}

すべてのRPC呼び出しは、メソッドにかかわらず`$0.001`かかります。支払い済みのリクエストはそれぞれオンチェーンで決済されるため、価格が決済にかかる費用を下回ることはありません。エンドポイントが提供するのは、この表のメソッドだけです。

| 1リクエストあたりの価格 | メソッド |
|---------------------|---------|
| $0.00100 | `getAccountInfo`、`getBalance`、`getBlockCommitment`、`getBlockHeight`、`getBlockTime`、`getEpochInfo`、`getEpochSchedule`、`getFeeForMessage`、`getFirstAvailableBlock`、`getGenesisHash`、`getHealth`、`getHighestSnapshotSlot`、`getIdentity`、`getInflationGovernor`、`getInflationRate`、`getLatestBlockhash`、`getMaxRetransmitSlot`、`getMaxShredInsertSlot`、`getMinimumBalanceForRentExemption`、`getRecentPerformanceSamples`、`getRecentPrioritizationFees`、`getSignatureStatuses`、`getSlot`、`getSlotLeader`、`getStakeMinimumDelegation`、`getTokenAccountBalance`、`getTokenSupply`、`getTransactionCount`、`getVersion`、`isBlockhashValid`、`minimumLedgerSlot`、`sendTransaction`、`getTransaction`、`getBlocks`、`getBlocksWithLimit`、`getSlotLeaders`、`getBlock`、`getBlockProduction`、`getMultipleAccounts`、`simulateTransaction`、`getSignaturesForAddress`、`getTokenAccountsByOwner`、`getTokenAccountsByDelegate`、`getInflationReward`、`getClusterNodes`、`getLeaderSchedule`、`getVoteAccounts`、`getSupply`、`getTokenLargestAccounts`、`getProgramAccounts` |

{% callout type="note" title="x402のRPCエンドポイントは記載のないメソッドを拒否します" %}
それ以外のメソッドに対するリクエストには、支払いの前に`{ "error": "method: Unsupported method" }`を含む`400`が返されます。`getAsset`などのDigital Asset Standardのメソッドは記載されていないため、それらには[DAS対応のRPCプロバイダー](/ja/solana/rpcs-and-das)を使ってください。`GET /x402/pricing`が返す`rpc.default`の値は記載された各メソッドの価格であり、記載のないメソッドの価格ではありません。
{% /callout %}

## `MetaplexSvmExactScheme`のオプション {% #metaplexsvmexactscheme-options %}

`MetaplexSvmExactScheme`は、Coreアセットおよびエージェントの支払いに使う支払いスキームです。

| オプション | 必須 | 説明 |
|-----------|------|------|
| `rpcUrl` | はい | 支払いトランザクションの構築に使うRPCエンドポイント |
| `coreExecute.asset` | Coreアセット支払いの場合 | 支払いの資金元となるシグナーPDAを持つCoreアセットまたはエージェント |
| `coreExecute.collection` | アセットがコレクションに属する場合 | そのアセットのCoreコレクション |
| `coreExecute.executionDelegateRecord` | いいえ | 上級者向け: 実行デリゲートレコードを上書きします |
| `commitment` | いいえ | ブロックハッシュ取得時のコミットメント。既定は`confirmed` |
| `computeUnitLimit` | いいえ | Core `execute`支払いでは既定200,000、それ以外では20,000。上限は400,000で、これより高い上限の支払いは `402` で拒否されます |

このスキームはUmiの署名者とSolana Kitのパーシャルトランザクション署名者を受け付けますが、sign-and-send署名者は受け付けません。Kitの署名者は内部で変換されます。

## x402 の支払いトランザクションの上限 {% #x402-payment-transaction-limits %}

サービスはすべての支払いに手数料支払者として共同署名するため、ネットワーク手数料が一定の上限を超えるような支払いトランザクションは拒否します。支払いは、次の条件をすべて満たす場合にのみ受け付けられます：

| 上限 | 値 |
|-------|-------|
| メッセージのバージョン | レガシー、v0、または V1 |
| 署名数 | 最大 2 |
| コンピュートユニット上限 | 最大 400,000 |
| 優先手数料（コンピュートユニット価格） | コンピュートユニットあたり最大 100,000 マイクロラムポート |

これらの上限を超える支払いには `402` が返され、その支払いは署名も送信もされません。V1 メッセージはコンピュートバジェットをメッセージ設定で指定し、Compute Budget 命令を含みません。メッセージ設定ではコンピュートユニット上限とロード済みアカウントデータサイズの上限を指定する必要があり、ヒープサイズを要求してはいけません。メッセージ設定の優先手数料は、コンピュートユニット上限に 100,000 マイクロラムポートを掛けた値以下である必要があり、400,000 ユニットでは 40,000 ラムポートです。`@metaplex-foundation/x402`、`@x402/svm` の `ExactSvmScheme`、および委任エージェント経路で作成された支払いは、いずれも上限を大きく下回ります（署名 2、コンピュートユニット 20,000 または 200,000、ユニットあたり 1 マイクロラムポートで、V1 メッセージではこれが 1 ラムポートの優先手数料に切り上げられます）。上限が関係するのは、`computeUnitLimit` を引き上げる、独自の優先手数料を設定する、または独自に V1 メッセージを作成するカスタムクライアントだけです。

すべての支払いチャレンジは `extra.transactionVersions` に `[0, 1]` を記載します。`@x402/svm` 2.30.0 以降の `ExactSvmScheme` はこの一覧を読み取り、支払いを V1 メッセージとして作成します。それより前のバージョンの `@x402/svm`、`@metaplex-foundation/x402`、および委任エージェント経路は v0 メッセージを作成します。署名者が V1 メッセージに署名できない場合は、v0 メッセージを作成するよう、スキームを `new ExactSvmScheme(signer, { transactionVersions: [0] })` として作成してください。

## クライアントエクスポート {% #client-exports %}

`@metaplex-foundation/x402`は、公開APIをパッケージルートに集約しています。

| カテゴリ | エクスポート |
|---------|-------------|
| 支払い | `MetaplexSvmExactScheme`、`MetaplexSvmSigner`、`kitPartialTransactionSignerToUmiSigner` |
| エージェント委任 | `fetchMetaplexCoreExecuteDelegateStatus`、`approveMetaplexCoreExecuteDelegate`、`revokeMetaplexCoreExecuteDelegate`、`authorizeMetaplexCoreExecuteDelegate` |
| エージェント支払いトランスポート | `createMetaplexCoreExecuteDelegateClientExtension`、`wrapFetchWithMetaplexCoreExecuteDelegate`、各トークンストア実装 |
| ディスカバリー | `getModels`、`getPricing`、`METAPLEX_X402_BASE_URL`、`METAPLEX_X402_RPC_URL` |

オプション型と結果型、プロトコル定数、委任ルートのスキーマもパッケージルートからエクスポートされています。

## 環境変数 {% #environment-variables %}

[x402リポジトリ](https://github.com/metaplex-foundation/x402/tree/main/examples)の実行可能なサンプルは、以下の変数を読み込みます。

| 変数 | 必須 | 説明 |
|------|------|------|
| `SVM_PRIVATE_KEY` | はい | Base58エンコードされた64バイトの開発用キーペア |
| `CORE_ASSET_ADDRESS` | Coreアセット・エージェントのサンプル | そのキーペアが所有するMetaplex Coreアセット |
| `SVM_RPC_URL` | いいえ | x402のSVMスキームが使うカスタムSolana RPC URL |
| `METAPLEX_X402_BASE_URL` | いいえ | APIベースURL。既定は`https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | いいえ | RPC URL。既定は`https://api.metaplex.com/x402/rpc` |
| `METAPLEX_API_BASE_URL` | いいえ | ローカル開発用のAPIルート上書き。例: `http://localhost:3000/api` |

## 注意事項 {% #notes %}

- このリファレンスの価格は2026-12-16に取得したスナップショットです。実効的な価格表はライブサービスの`GET /x402/pricing`であり、無料で呼び出せます。
- チャットまたは画像の支払いはモデルの実行前に決済され、その後にモデル呼び出しが失敗しても返金されません。決済済みの支払い1回につき、支払われるのは1つのレスポンスです。
- 確認中の支払いには `402` ではなく `425` が返されるため、同じ支払いを再送しても二重に支払われることはありません。使用済みの支払いには `410` が返されます（2026-12-15より前は `409` でした）。
- 支払いはクラシックなSPL Tokenの関連トークンアカウントからUSDCで決済されます。Token-2022の支払いミントは現在サポートされていません。
- Coreアセットおよびエージェントの支払いモードでは、Core `execute`手数料のためにアセットシグナーPDAにSOLが必要です。標準ウォレットの支払いには不要です。
- 支払いは、署名が最大2、コンピュートユニットが最大400,000、ユニットあたり最大100,000マイクロラムポートのレガシー、v0、または V1 メッセージである必要があります。それ以外には `402` が返されます。署名数、コンピュートユニット、優先手数料の上限は2026-12-14から有効です。[支払いトランザクションの上限](#x402-payment-transaction-limits)を参照してください。
- ホストされたサーバーはオープンソースではありません。クライアント、そのサンプル、プロトコル型はApache-2.0で公開されています。
- 本APIの利用は、[Metaplex Foundation利用規約](https://www.metaplex.foundation/terms-and-conditions)および[プライバシーポリシー](https://www.metaplex.foundation/privacy-policy)への同意を意味します。

## クイックリファレンス {% #quick-reference %}

| 項目 | 値 |
|------|-----|
| APIベースURL | `https://api.metaplex.com/x402` |
| RPC URL | `https://api.metaplex.com/x402/rpc` |
| JSクライアント | `@metaplex-foundation/x402`（`0.2.0`） |
| ランタイム | Node.js 20.19+（v20）または 22.12+、ES モジュールまたは CommonJS |
| プロトコル | x402バージョン2、`exact`スキーム |
| 推論の支払い | モデルの実行前に決済、返金なし |
| チャット補完の上限 | デフォルト`1,024`トークン、最大`32,768` |
| 画像生成 | `openai/gpt-image-2`、1リクエストあたり1〜4枚 |
| レート制限された推論 | `429` + `Retry-After`（秒、デフォルト `60`）、支払い後 |
| 支払いが確認中 | `425` + `Retry-After: 5`。同じ支払いで同じリクエストを再送 |
| 支払いが使用済み | `410` `payment_already_used` |
| ネットワーク | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`（Solanaメインネット） |
| 支払いミント | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`（USDC） |
| 支払いトランザクションの上限 | レガシー、v0、または V1 メッセージ、署名 ≤ 2、≤ 400,000 CU、≤ CU あたり 100,000 マイクロラムポート |
| 運用エージェント | `MECHjj31U1hBapoVeJtZo5U5WGRd2293JEwRErvPTuF` |
| ソース | [GitHub](https://github.com/metaplex-foundation/x402)（Apache-2.0） |

---

Metaplex Foundationが管理。クライアントの情報の確認日: 2027-01-02。サービスの情報の確認日: 2026-12-16。クライアントバージョン: `@metaplex-foundation/x402` `0.2.0`。[GitHubでソースを見る](https://github.com/metaplex-foundation/x402)。
