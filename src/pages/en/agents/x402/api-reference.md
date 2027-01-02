---
title: Metaplex x402 API Reference
metaTitle: Metaplex x402 API Reference - Endpoints, Pricing, and Client Exports | Metaplex
description: Complete reference for the Metaplex x402 API - base URLs, the chat completions, image generation, and Solana RPC endpoints, the free discovery endpoints, delegation routes, payment challenge fields, live pricing, and the client's exported helpers and options.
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

The Metaplex x402 API is served at `https://api.metaplex.com/x402` and exposes three paid services, two free discovery endpoints, and four agent delegation routes. This page is the endpoint, pricing, and client-export reference; the [payment modes guide](/agents/x402/payment-modes) covers how to build the payment-aware `fetch` that paid endpoints require. {% .lead %}

## Summary

Every paid endpoint answers an unpaid request with HTTP `402` and a `PAYMENT-REQUIRED` header describing exactly what to pay, and the client retries with a payment proof. Standard-wallet and direct Core asset or agent modes sign each payment locally; a delegated agent instead authenticates once with a message signature and lets the service build payments from the agent's wallet. Discovery endpoints need no payment and no signer.

- **Base URLs** — `https://api.metaplex.com/x402` for the API, `https://api.metaplex.com/x402/rpc` for Solana JSON-RPC
- **Wire format** — canonical OpenAI request and response bodies for chat and images, standard Solana JSON-RPC for RPC
- **Settlement** — USDC on Solana mainnet, x402 protocol version 2, `exact` scheme
- **Client version** — `@metaplex-foundation/x402` `0.2.0`, Node.js 20.19+ (v20) or 22.12+, with `import` and `require()` entry points. Peer dependencies: `@solana/kit` 8 or later and `@metaplex-foundation/umi` 1.6 or a later 1.x release
- **Inference payment** — a chat or image request is priced from the request before the model runs, the payment settles first, and a settled payment is not refunded

## Base URLs and Constants

The client exports both base URLs so applications do not hardcode them.

| Constant | Value |
|----------|-------|
| `METAPLEX_X402_BASE_URL` | `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | `https://api.metaplex.com/x402/rpc` |

## Endpoints

Paid endpoints require a payment-aware `fetch`; free endpoints do not.

| Method | Path | Payment | Description |
|--------|------|---------|-------------|
| `GET` | `/x402/models` | Free | Available model IDs |
| `GET` | `/x402/pricing` | Free | Model rates, request minimums, RPC method prices, legal URLs |
| `POST` | `/x402/chat/completions` | Paid | OpenAI-compatible chat completions |
| `POST` | `/x402/images/generations` | Paid | OpenAI-compatible image generation |
| `POST` | `/x402/rpc` | Paid | Solana JSON-RPC for the [priced methods](#solana-rpc-pricing), HTTP only |
| `GET` | `/x402/core-execute-delegate/status` | Free | Delegation status for a Core asset |
| `POST` | `/x402/core-execute-delegate/approve` | Free | Approve execution delegation |
| `POST` | `/x402/core-execute-delegate/revoke` | Free | Revoke execution delegation |
| `POST` | `/x402/core-execute-delegate/auth` | Free | Exchange a Sign-In-With-X signature for a 24-hour bearer token |

The delegation routes are wrapped by the SDK helpers listed under [client exports](#client-exports); call those rather than the routes directly.

## Discovery Endpoints

Discovery endpoints are free to call and return typed data through the client's helpers.

```ts {% title="Read models and pricing without paying" %}
import { getModels, getPricing } from '@metaplex-foundation/x402';

// Available model IDs, e.g. 'openai/gpt-5.4-mini'.
const models = await getModels();

// Per-model token rates, request minimums, RPC method prices, and legal URLs.
const pricing = await getPricing();
```

`GET /x402/models` returns an OpenAI-shaped model list:

```json {% title="GET /x402/models response (excerpt)" %}
{
  "object": "list",
  "data": [
    { "id": "anthropic/claude-opus-4.8", "object": "model", "created": 0, "owned_by": "anthropic" },
    { "id": "openai/gpt-5.4-mini", "object": "model", "created": 0, "owned_by": "openai" }
  ]
}
```

## Chat Completions Endpoint

`POST /x402/chat/completions` accepts and returns canonical OpenAI chat completion bodies, with models addressed as `<provider>/<model>`.

```ts {% title="Chat completion through the OpenAI SDK" %}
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

The Vercel AI SDK reaches the same endpoint through its OpenAI-compatible provider:

```ts {% title="Chat completion through the Vercel AI SDK" %}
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

### Chat Completion Request Limits

The chat completions endpoint checks each request before payment and answers `400`, with no payment, when a field is outside these rules.

| Request field | Rule |
|---------------|------|
| `model` | A chat model ID returned by `GET /x402/models` |
| `max_tokens`, `max_completion_tokens` | Positive integers. The completion limit is the larger of the two values, `1,024` when the request sends neither, and `32,768` at most. A larger value is lowered to `32,768`. The response stops at this limit. On a model that thinks or reasons before it answers, the limit also counts those tokens |
| `n` | `1` only |
| `stream` | `false` only. The endpoint does not stream |
| `service_tier` | `auto` or `default` only |
| Message content parts | `text`, `image_url`, and `refusal` parts only. File and audio parts are refused |
| Image `detail` on OpenAI models | `low`, `high`, or `auto`. The endpoint sends `auto` and an omitted `detail` as `high` |

### Request Fields That Some Models Reject

The endpoint forwards every other request field to the model provider. A provider rejects some fields on some models. The provider answers after the payment settled, so the request is charged and answered `400` with the provider's own message. Check a new combination of model and fields with a small `max_tokens` first.

The table lists the rejections measured on 2026-12-15. Providers change these rules without notice. Anthropic documents its rules on its [OpenAI SDK compatibility](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk) page, and OpenAI documents its rules on each [model page](https://developers.openai.com/api/docs/models).

| Request field | Models that reject it |
|---------------|-----------------------|
| `temperature`, measured with `0.2` | `anthropic/claude-fable-5.2`, `anthropic/claude-opus-5.5`, `anthropic/claude-sonnet-5.5`, `anthropic/claude-haiku-5.5`, `anthropic/claude-opus-4.8`, `anthropic/claude-opus-4.7`, `openai/gpt-6.3-astra`, `openai/gpt-6.2-sol`, `openai/gpt-6.1-terra`, `openai/gpt-6-luna`, `openai/gpt-5.5` |
| `tools`, at the model's default reasoning setting | `openai/gpt-6.3-astra`, `openai/gpt-6.2-sol`, `openai/gpt-6.1-terra`, `openai/gpt-6-luna` |
| `tool_choice: "required"` | `anthropic/claude-fable-5.2`, `anthropic/claude-opus-5.5`, `anthropic/claude-sonnet-5.5`, and the four OpenAI models in the row above |

Every Anthropic model accepted `tools` with `tool_choice: "auto"`, and so did `openai/gpt-5.5`, `openai/gpt-5.4`, `openai/gpt-5.4-mini`, and `openai/gpt-5.4-nano`.

## Image Generation Endpoint

`POST /x402/images/generations` accepts canonical OpenAI image generation bodies.

```ts {% title="Image generation through the OpenAI SDK" %}
const image = await openai.images.generate({
  model: 'openai/gpt-image-2',
  prompt: 'A yellow square.',
  size: '1024x1024',
  quality: 'low',
});
```

```ts {% title="Image generation through the Vercel AI SDK" %}
import { generateImage } from 'ai';

const { image } = await generateImage({
  model: metaplex.imageModel('openai/gpt-image-2'),
  prompt: 'A yellow square.',
  size: '1024x1024',
});
```

{% callout type="warning" title="Set size and quality on every image request" %}
An omitted or `auto` `size` is priced as `1024x1024`, and an omitted or `auto` `quality` is priced as `high`. These are the costliest choices, so a request that sets neither costs about `$0.21` for each image. The Vercel AI SDK example above sends no `quality`, so it is priced as `high`.
{% /callout %}

### Image Generation Request Limits

The image generation endpoint checks each request before payment and answers `400`, with no payment, when a field is outside these rules.

| Request field | Rule |
|---------------|------|
| `model` | `openai/gpt-image-2` |
| `prompt` | Required |
| `n` | `1` to `4`. The default is `1` |
| `size` | `1024x1024`, `1536x1024`, `1024x1536`, or `auto` |
| `quality` | `low`, `medium`, `high`, or `auto` |
| `response_format` | `b64_json` only. The endpoint returns images as base64 |
| `stream` | `false` only |

## Solana RPC Endpoint

`POST /x402/rpc` accepts one standard Solana JSON-RPC request for a method listed under [Solana RPC pricing](#solana-rpc-pricing), pricing and paying for each request independently. The endpoint answers `400`, with no payment, for any other method and for a batch request. [DAS](/solana/rpcs-and-das) methods are not served.

```ts {% title="Solana RPC through Solana Kit" %}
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

```ts {% title="Solana RPC through web3.js" %}
import { METAPLEX_X402_RPC_URL } from '@metaplex-foundation/x402';
import { Connection } from '@solana/web3.js';

const connection = new Connection(METAPLEX_X402_RPC_URL, {
  fetch: fetchWithPayment,
});
const slot = await connection.getSlot();
```

{% callout type="warning" title="The x402 RPC endpoint is HTTP-only" %}
WebSocket connections and subscriptions are not supported. Use a conventional RPC provider for `accountSubscribe`, `logsSubscribe`, and other subscription methods.
{% /callout %}

## Payment Challenge Fields

An unpaid request to a paid endpoint returns HTTP `402` with a base64 `PAYMENT-REQUIRED` header. Clients built with `@metaplex-foundation/x402` parse this automatically; the fields are documented here for debugging and for non-JavaScript clients.

The JSON body of a `402` that carries this header only names the reason: `{ "error": "Payment required" }` when the request had no payment, and the reason for the refusal when the service did not accept the payment it was sent. Read what to pay from the header, not from the body. The body was `{}` before 2026-12-23. A `402` for a payment that was refused at settlement has no `PAYMENT-REQUIRED` header. Its body is `{}`, and its `PAYMENT-RESPONSE` header names the reason.

| Field | Example value | Meaning |
|-------|---------------|---------|
| `x402Version` | `2` | Protocol version |
| `accepts[].scheme` | `exact` | Payment scheme |
| `accepts[].network` | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` | CAIP-2 network identifier for Solana mainnet |
| `accepts[].asset` | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | USDC mint |
| `accepts[].amount` | `5427` | Amount in the asset's atomic units — `5427` is `$0.005427` |
| `accepts[].payTo` | `9AYgwvWMhZuir6rZoto13jrU1oZA1XxRDhqPznxyomHv` | Payee account |
| `accepts[].maxTimeoutSeconds` | `300` | Window in which the payment must be submitted |
| `accepts[].extra.paymentFlow` | `upfront` | Chat and image requests only. The payment settles before the model runs |
| `accepts[].extra.maxUsage` | `{ "prompt_tokens": 1092, "completion_tokens": 1024 }` | Chat and image requests only. The token usage that the amount pays for. An image request names `input_text_tokens` and `output_image_tokens` |
| `accepts[].extra.memo` | `metaplex:x402:chat.completions` | Memo written with the settlement |
| `accepts[].extra.feePayer` | Public key | Account paying the payment transaction's network fee |
| `accepts[].extra.transactionVersions` | `[0, 1]` | Transaction message versions the service accepts. A legacy message counts as version `0` |
| `extensions["metaplex-core-execute-delegate"]` | Object | Delegation auth details — `sign-in-with-x`, bearer token, token endpoint, and the `X-METAPLEX-CORE-ASSET` header used to name the paying asset |

{% callout type="note" title="Inference is priced before the model runs" %}
The `402` challenge for a chat or image request is computed from the request alone, and the model does not run for an unpaid request. `maxUsage` shows the token counts that the amount pays for. Response headers `PAYMENT-REQUIRED` and `PAYMENT-RESPONSE` are both CORS-exposed.
{% /callout %}

## Errors and Rate Limits

The paid endpoints answer `400` for a request that they or the model provider refuse, `402` when payment is required, `403` when a delegated request names a Core asset that the signed-in wallet does not own, `425` while a payment that was sent is still confirming, `410` for a payment that was already used, and `422`, `429` or `5xx` when a call fails. The table says which answers come after the payment settled.

| Status | Endpoints | Meaning | What to do |
|--------|-----------|---------|------------|
| `400` | All paid endpoints | The endpoint refused the request before payment, for example for an unknown model or an RPC method that is not served. Body: `{ "error": { "message": "..." } }` on chat and images, `{ "error": "..." }` on RPC. A refused delegated request has a different body on RPC, see the next two rows | Correct the request |
| `400` | All paid endpoints, delegated requests only | The request has a valid Bearer token but names a bad Core asset. Body on every endpoint, RPC included: `{ "error": { "message": "..." } }`, where `message` is `Missing Metaplex Core asset` (no `X-METAPLEX-CORE-ASSET` header), `Invalid Metaplex Core asset address`, or `The account is not a Metaplex Core asset`. No payment is taken. Answered `500` before 2026-12-24 | Send the address of an existing Core asset in the `X-METAPLEX-CORE-ASSET` header |
| `400` | All paid endpoints, delegated requests only | The request has a Bearer token and an `X-DELEGATED-PAYMENT-REQUIRED` header that decodes to JSON of the wrong shape. Body on every endpoint, RPC included: `{ "error": { "message": "Invalid X-DELEGATED-PAYMENT-REQUIRED header: ..." } }`, naming the first bad field. No payment is taken | Forward the `PAYMENT-REQUIRED` value from the endpoint's own `402` unchanged, or leave the header out |
| `400` | `/x402/chat/completions`, `/x402/images/generations` | The model provider or the service's safety guardrails rejected the request after the payment settled. The message ends with `The payment for this request settled and is not refunded.` | Correct the request. A new request is a new payment |
| `401` | `/x402/core-execute-delegate/auth` | The Sign-In-With-X proof is missing or could not be read or verified. Body: `{ "success": false, "error": "..." }`, where `error` is `missing sign-in proof`, `invalid sign-in proof` (a header that is not valid base64 or JSON, or misses fields), `unsupported sign-in network`, or the reason validation failed, for example an expired proof. A header that cannot be read was answered `500` before 2026-12-18 | Sign a new proof and exchange it again. The delegated payment clients do this for you |
| `402` | All paid endpoints | Payment required. The `PAYMENT-REQUIRED` header describes what to pay | Pay and retry. `@metaplex-foundation/x402` clients do this automatically |
| `403` | All paid endpoints, delegated requests only | The wallet that signed in does not own the Core asset in `X-METAPLEX-CORE-ASSET`. Body on every endpoint, RPC included: `{ "error": { "message": "Authenticated wallet does not own Metaplex Core asset" } }`. No payment is taken. Answered `500` before 2026-12-24 | Sign in with the wallet that owns the asset, or name an asset that the wallet owns |
| `410` | All paid endpoints | The payment was already used for a response. Body: `{ "error": { "message": "This payment was already used", "code": "payment_already_used" } }`, with `x-should-retry: false` | Send the request again and pay the new challenge |
| `422` | All paid endpoints | A Core asset or agent (smart-wallet) payment landed, but the service could not confirm its USDC transfer, so the request was not served. Body: `{ "error": { "code": "payment_unconfirmed", "transaction": "..." } }`, with `x-should-retry: false` | Do not pay again. Check the `transaction` signature on chain |
| `425` | All paid endpoints | The payment was sent but is not confirmed yet. Body: `{ "error": { "code": "payment_pending", "transaction": "..." } }` (`transaction` only when the service knows the signature), with `Retry-After: 5`, `x-should-retry: false` and the `PAYMENT-RESPONSE` receipt | Wait `Retry-After` seconds, then send the same request again with the same `PAYMENT-SIGNATURE` header or Bearer token. Do not pay again. See [Retrying a Pending Payment](#retrying-a-pending-payment) |
| `429` | `/x402/chat/completions`, `/x402/images/generations` | The upstream AI gateway rate limited the model call after the payment settled. Body: `{ "error": { "message": "Inference is rate limited, retry later. The payment for this request settled and is not refunded." } }` | Wait the number of seconds in the `Retry-After` header, then send the request again. The new request is a new payment |
| `5xx` | All endpoints | Server or upstream failure | Retry with backoff. On chat and images, a retry is a new payment |

A chat or image payment settles before the model runs, so a model call that fails after the `402` step is still charged. The error message then ends with `The payment for this request settled and is not refunded.` `Retry-After` is the gateway's own value, or `60` when the gateway sends none, and it is CORS-exposed, so browser clients can read it. The `/x402/rpc` endpoint passes through the upstream RPC's own status, without `Retry-After`. It charges only when that status is below `400`, so a JSON-RPC error that arrives with HTTP `200` is charged.

The service runs safety guardrails on every paid chat prompt before the model runs. The guardrails block unsafe content and prompt injection patterns. A blocked prompt is answered `400` with a message that contains `Prompt blocked by AI Gateway guardrails`, and it is charged. The same guardrails check the model's response, and a blocked response is charged too.

{% callout type="warning" title="A retry of a paid inference request is a new payment" %}
The payment-aware `fetch` only acts on `402`, so every other status passes straight through to your code. The OpenAI SDK and the Vercel AI SDK used in the examples above retry `408`, `409`, `429`, and `5xx` responses on their own, twice by default. Each of those retries pays again, because the failed call is not refunded. To decide each retry yourself, set `maxRetries: 0` on the OpenAI client, or pass `maxRetries: 0` to `generateText` and `generateImage`. After a `429`, wait the number of seconds in `Retry-After` before you send the request again. The `410`, `422`, and `425` answers carry `x-should-retry: false`, and neither SDK retries them on its own.
{% /callout %}

### Retrying a Pending Payment

A `425` answer means the payment transaction was sent but did not confirm within the service's wait of about 15 seconds, and it may still land. Before this answer existed, the same case returned `402`, which made x402 clients pay a second time.

- **Resend the same payment.** Wait the `Retry-After` seconds (`5`), then send the same request with the same `PAYMENT-SIGNATURE` header. The service confirms the transaction it already sent instead of sending a new one, and serves the request once that transaction lands.
- **Delegated agents resend automatically.** With a Bearer token, the service keeps the payment it built for the pending request for 120 seconds and sends that same payment again when the request is repeated. After 120 seconds the old transaction can no longer land, and a repeat builds a new payment.
- **The payment-aware `fetch` does not retry `425`.** It acts only on `402`, so the `425` reaches your code. Do not retry through the payment-aware `fetch`: it sends the request unpaid, gets a `402` and pays again while the first payment can still land. Record the paid request instead and resend it with plain `fetch`, as in the example below.
- **Solana RPC is weaker.** The same-payment retry is reliable on `/x402/chat/completions` and `/x402/images/generations`. A retry on `/x402/rpc` verifies the payment again and can still get a `402` once the first payment has landed.

A pending payment is held for 5 minutes. A retry that comes back much later than `Retry-After` can be answered `402`.

`wrapFetchWithPayment` passes each outgoing `Request` to the `fetch` you give it, so a recording `fetch` can keep the paid request and resend it unchanged.

{% code-tabs-imported from="agents/x402_retry_pending_payment" frameworks="umi" filename="retry-pending-payment.ts" /%}

## Chat Completion Pricing

Chat models are priced per million tokens with separate input, cached-input, and output rates, subject to a `$0.001` per-request minimum. The rates below were read from `GET /x402/pricing` on 2026-12-16.

| Model | Input | Cached input | Output |
|-------|-------|--------------|--------|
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

Seven models carry higher long-context rates when the [prompt estimate](#chat-completion-request-price) is above the model's threshold. The higher rates then apply to the whole request.

| Model | Threshold | Long-context input | Long-context output |
|-------|-----------|--------------------|---------------------|
| `anthropic/claude-haiku-5.5` | 100,000 tokens | $0.50 | $2.50 |
| `openai/gpt-6.3-astra` | 272,000 tokens | $16.00 | $60.00 |
| `openai/gpt-6.2-sol` | 272,000 tokens | $4.00 | $15.00 |
| `openai/gpt-6.1-terra` | 272,000 tokens | $2.00 | $7.50 |
| `openai/gpt-6-luna` | 272,000 tokens | $0.20 | $0.75 |
| `openai/gpt-5.5` | 272,000 tokens | $10.00 | $45.00 |
| `openai/gpt-5.4` | 272,000 tokens | $5.00 | $22.50 |

The prompt estimate counts one token for each byte of the request body outside its image parts. A request with about 100,000 bytes of text therefore reaches the `anthropic/claude-haiku-5.5` threshold, although that text is far fewer tokens.

### Chat Completion Request Price

The price of a chat completion request is fixed before the model runs, at the most that the request can cost: the prompt estimate at the input rate plus the completion limit at the output rate.

| Part of the price | How the endpoint counts it |
|-------------------|----------------------------|
| Prompt estimate | One token for each byte of the JSON request body without its image parts, plus `10,000` tokens for each image part, plus `1,000` tokens |
| Completion limit | `max_tokens` or `max_completion_tokens`, `1,024` when the request sends neither, and `32,768` at most |
| Long-context rates | Applied when the prompt estimate is above the model's threshold in the table above |

The prompt estimate is higher than the tokens most text uses. Every token in it is charged at the input rate, and the cached-input rate is never applied. You pay for the whole completion limit, even when the model writes less. For example, the `openai/gpt-5.4-mini` request shown under [Chat Completions Endpoint](#chat-completions-endpoint) costs about `$0.0054` with no limit and about `$0.0011` with `max_tokens: 64`.

## Image Generation Pricing

Image models are priced per million tokens across four categories, with the same `$0.001` per-request minimum.

| Model | Input text | Input image | Output image | Output text |
|-------|-----------|-------------|--------------|-------------|
| `openai/gpt-image-2` | $5.00 | $8.00 | $30.00 | $10.00 |

### Image Generation Request Price

The price of an image generation request is fixed before the model runs, from the prompt length, the image count, the size, and the quality. The endpoint charges the input text rate for the prompt, counted as one token for each byte plus `100` tokens. It charges the output image rate for `n` times the tokens below. The input image and output text rates are not charged.

| Size | `low` | `medium` | `high` |
|------|-------|----------|--------|
| `1024x1024` | 196 tokens | 1,756 tokens | 7,024 tokens |
| `1536x1024`, `1024x1536` | 158 tokens | 1,372 tokens | 5,488 tokens |

One `1024x1024` image costs about `$0.006` at `low` quality and about `$0.21` at `high` quality.

## Solana RPC Pricing

Every RPC call costs `$0.001`, whatever the method. Each paid request settles on chain, so the price does not go below what a settlement costs. The endpoint serves only the methods in this table.

| Price per request | Methods |
|-------------------|---------|
| $0.00100 | `getAccountInfo`, `getBalance`, `getBlockCommitment`, `getBlockHeight`, `getBlockTime`, `getEpochInfo`, `getEpochSchedule`, `getFeeForMessage`, `getFirstAvailableBlock`, `getGenesisHash`, `getHealth`, `getHighestSnapshotSlot`, `getIdentity`, `getInflationGovernor`, `getInflationRate`, `getLatestBlockhash`, `getMaxRetransmitSlot`, `getMaxShredInsertSlot`, `getMinimumBalanceForRentExemption`, `getRecentPerformanceSamples`, `getRecentPrioritizationFees`, `getSignatureStatuses`, `getSlot`, `getSlotLeader`, `getStakeMinimumDelegation`, `getTokenAccountBalance`, `getTokenSupply`, `getTransactionCount`, `getVersion`, `isBlockhashValid`, `minimumLedgerSlot`, `sendTransaction`, `getTransaction`, `getBlocks`, `getBlocksWithLimit`, `getSlotLeaders`, `getBlock`, `getBlockProduction`, `getMultipleAccounts`, `simulateTransaction`, `getSignaturesForAddress`, `getTokenAccountsByOwner`, `getTokenAccountsByDelegate`, `getInflationReward`, `getClusterNodes`, `getLeaderSchedule`, `getVoteAccounts`, `getSupply`, `getTokenLargestAccounts`, `getProgramAccounts` |

{% callout type="note" title="The x402 RPC endpoint refuses methods that are not listed" %}
A request for any other method is answered `400` with `{ "error": "method: Unsupported method" }` before any payment. Digital Asset Standard methods such as `getAsset` are not listed, so use a [DAS-capable RPC provider](/solana/rpcs-and-das) for them. The `rpc.default` value that `GET /x402/pricing` returns is the price of each listed method, not a price for unlisted methods.
{% /callout %}

## `MetaplexSvmExactScheme` Options {% #metaplexsvmexactscheme-options %}

`MetaplexSvmExactScheme` is the payment scheme used for Core asset and agent payments.

| Option | Required | Description |
|--------|----------|-------------|
| `rpcUrl` | Yes | RPC endpoint used to build payment transactions |
| `coreExecute.asset` | For Core asset payments | Core asset or agent whose signer PDA funds payments |
| `coreExecute.collection` | When the asset is in a collection | The asset's Core collection |
| `coreExecute.executionDelegateRecord` | No | Advanced: override the execution delegate record |
| `commitment` | No | Commitment for blockhash fetches; defaults to `confirmed` |
| `computeUnitLimit` | No | Defaults to 200,000 for Core `execute` payments, 20,000 otherwise. At most 400,000: a payment with a higher limit is refused with `402` |

The scheme accepts Umi signers and Solana Kit partial transaction signers, but not sign-and-send signers. Kit signers are adapted internally.

## x402 Payment Transaction Limits

The service co-signs every payment as fee payer, so it refuses a payment transaction that would cost it more than a bounded network fee. A payment is accepted only when all of these hold:

| Limit | Value |
|-------|-------|
| Message version | Legacy, v0, or V1 |
| Signatures | At most 2 |
| Compute unit limit | At most 400,000 |
| Priority fee (compute unit price) | At most 100,000 micro-lamports per compute unit |

A payment outside these limits is answered `402`, and the payment is not signed or sent. A V1 message sets its compute budget in the message config and carries no Compute Budget instructions. The config must set a compute unit limit and a loaded accounts data size limit, and it must not request a heap size. The priority fee in the config must be at most the compute unit limit times 100,000 micro-lamports, which is 40,000 lamports at 400,000 units. Payments built by `@metaplex-foundation/x402`, by `ExactSvmScheme` from `@x402/svm`, and by the delegated-agent path stay well inside the limits: 2 signatures, 20,000 or 200,000 compute units, and 1 micro-lamport per unit, which a V1 message rounds up to a 1-lamport priority fee. The limits matter only for a custom client that raises `computeUnitLimit`, sets its own priority fee, or builds its own V1 messages.

Every payment challenge lists `[0, 1]` in `extra.transactionVersions`. `ExactSvmScheme` from `@x402/svm` 2.30.0 or later reads that list and builds its payment as a V1 message. Earlier `@x402/svm` versions, `@metaplex-foundation/x402`, and the delegated-agent path build v0 messages. If your signer cannot sign a V1 message, create the scheme as `new ExactSvmScheme(signer, { transactionVersions: [0] })` so that it builds v0 messages.

## Client Exports

`@metaplex-foundation/x402` centralizes its public API in the package root.

| Category | Exports |
|----------|---------|
| Payments | `MetaplexSvmExactScheme`, `MetaplexSvmSigner`, `kitPartialTransactionSignerToUmiSigner` |
| Agent delegation | `fetchMetaplexCoreExecuteDelegateStatus`, `approveMetaplexCoreExecuteDelegate`, `revokeMetaplexCoreExecuteDelegate`, `authorizeMetaplexCoreExecuteDelegate` |
| Agent payment transports | `createMetaplexCoreExecuteDelegateClientExtension`, `wrapFetchWithMetaplexCoreExecuteDelegate`, the token-store implementations |
| Discovery | `getModels`, `getPricing`, `METAPLEX_X402_BASE_URL`, `METAPLEX_X402_RPC_URL` |

Option and result types, protocol constants, and delegate route schemas are exported from the package root as well.

## Environment Variables

The runnable examples in the [x402 repository](https://github.com/metaplex-foundation/x402/tree/main/examples) read the following variables.

| Variable | Required | Description |
|----------|----------|-------------|
| `SVM_PRIVATE_KEY` | Yes | Base58-encoded 64-byte development keypair |
| `CORE_ASSET_ADDRESS` | Core asset and agent examples | Metaplex Core asset owned by the keypair |
| `SVM_RPC_URL` | No | Custom Solana RPC URL used by the x402 SVM scheme |
| `METAPLEX_X402_BASE_URL` | No | API base URL; defaults to `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | No | RPC URL; defaults to `https://api.metaplex.com/x402/rpc` |
| `METAPLEX_API_BASE_URL` | No | API-root override for local development, e.g. `http://localhost:3000/api` |

## Notes

- Prices in this reference are a snapshot read on 2026-12-16. `GET /x402/pricing` on the live service is the operative price list and is free to call.
- A chat or image payment settles before the model runs and is not refunded when the model call then fails. Each settled payment pays for one response.
- A payment that is still confirming is answered `425`, not `402`, so resending the same payment never pays twice. A reused payment is answered `410` (it was `409` before 2026-12-15).
- Payments settle in USDC from a classic SPL Token associated token account. Token-2022 payment mints are not currently supported.
- Core asset and agent payment modes require SOL in the asset signer PDA to cover Core `execute` fees; standard wallet payments do not.
- A payment must be a legacy, v0, or V1 message with at most 2 signatures, 400,000 compute units, and 100,000 micro-lamports per unit; anything else is answered `402`. The limits on signatures, compute units, and priority fee have been in force since 2026-12-14. See [Payment Transaction Limits](#x402-payment-transaction-limits).
- The hosted server is not open source. The client, its examples, and the protocol types are published under Apache-2.0.
- Using the API means agreeing to the [Metaplex Foundation Terms and Conditions](https://www.metaplex.foundation/terms-and-conditions) and [Privacy Policy](https://www.metaplex.foundation/privacy-policy).

## Quick Reference

| Item | Value |
|------|-------|
| API base URL | `https://api.metaplex.com/x402` |
| RPC URL | `https://api.metaplex.com/x402/rpc` |
| JS client | `@metaplex-foundation/x402` (`0.2.0`) |
| Runtime | Node.js 20.19+ (v20) or 22.12+, ES modules or CommonJS |
| Protocol | x402 version 2, `exact` scheme |
| Inference payment | Settles before the model runs, not refunded |
| Chat completion limit | Default `1,024` tokens, maximum `32,768` |
| Image generation | `openai/gpt-image-2`, 1 to 4 images per request |
| Rate-limited inference | `429` + `Retry-After` (seconds, default `60`), after payment |
| Payment still confirming | `425` + `Retry-After: 5`; resend the same request with the same payment |
| Payment already used | `410` `payment_already_used` |
| Network | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` (Solana mainnet) |
| Payment mint | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (USDC) |
| Payment transaction limits | Legacy, v0, or V1 message, ≤ 2 signatures, ≤ 400,000 CU, ≤ 100,000 micro-lamports/CU |
| Operating agent | `MECHjj31U1hBapoVeJtZo5U5WGRd2293JEwRErvPTuF` |
| Source | [GitHub](https://github.com/metaplex-foundation/x402) (Apache-2.0) |

---

Maintained by Metaplex Foundation. Client details checked: 2027-01-02. Service details checked: 2026-12-16. Client version: `@metaplex-foundation/x402` `0.2.0`. [View source on GitHub](https://github.com/metaplex-foundation/x402).
