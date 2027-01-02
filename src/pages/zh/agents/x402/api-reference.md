---
title: Metaplex x402 API 参考
metaTitle: Metaplex x402 API 参考 - 端点、定价与客户端导出 | Metaplex
description: Metaplex x402 API 的完整参考 - 基础 URL，聊天补全、图像生成与 Solana RPC 端点，免费发现端点，委托路由，支付质询字段，最新定价，以及客户端导出的辅助函数与选项。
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

Metaplex x402 API 部署在 `https://api.metaplex.com/x402`，提供三项付费服务、两个免费发现端点和四条 Agent 委托路由。本页是端点、定价和客户端导出的参考；构建付费端点所需的支持支付 `fetch` 的方法见[支付模式指南](/zh/agents/x402/payment-modes)。{% .lead %}

## 摘要 {% #summary %}

每个付费端点都会对未付费请求返回 HTTP `402`，并附带 `PAYMENT-REQUIRED` 头，精确说明需要支付什么，客户端随后携带支付证明重试。标准钱包模式，以及 Core 资产或 Agent 直接支付的模式，都会在本地为每笔支付签名；而委托 Agent 则通过一次消息签名完成认证，由服务从 Agent 钱包构建支付。发现端点无需支付也无需签名者。

- **基础 URL** — API 为 `https://api.metaplex.com/x402`，Solana JSON-RPC 为 `https://api.metaplex.com/x402/rpc`
- **传输格式** — 聊天与图像使用标准 OpenAI 请求/响应体，RPC 使用标准 Solana JSON-RPC
- **结算** — Solana 主网上的 USDC，x402 协议版本 2，`exact` 方案
- **客户端版本** — `@metaplex-foundation/x402` `0.2.0`，Node.js 20.19+（v20）或 22.12+，提供 `import` 和 `require()` 两种入口。peer dependencies：`@solana/kit` 8 或更高版本、`@metaplex-foundation/umi` 1.6 或更高的 1.x 版本
- **推理支付** — 聊天或图像请求在模型运行前根据请求定价，支付先结算，且已结算的支付不会退还

## 基础 URL 与常量 {% #base-urls-and-constants %}

客户端导出了两个基础 URL，因此应用无需硬编码。

| 常量 | 值 |
|------|-----|
| `METAPLEX_X402_BASE_URL` | `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | `https://api.metaplex.com/x402/rpc` |

## 端点 {% #endpoints %}

付费端点需要支持支付的 `fetch`，免费端点则不需要。

| 方法 | 路径 | 支付 | 说明 |
|------|------|------|------|
| `GET` | `/x402/models` | 免费 | 可用的模型 ID |
| `GET` | `/x402/pricing` | 免费 | 模型费率、请求最低金额、RPC 方法价格、法律条款 URL |
| `POST` | `/x402/chat/completions` | 付费 | OpenAI 兼容的聊天补全 |
| `POST` | `/x402/images/generations` | 付费 | OpenAI 兼容的图像生成 |
| `POST` | `/x402/rpc` | 付费 | 支持[已定价方法](#solana-rpc-pricing)的 Solana JSON-RPC，仅限 HTTP |
| `GET` | `/x402/core-execute-delegate/status` | 免费 | Core 资产的委托状态 |
| `POST` | `/x402/core-execute-delegate/approve` | 免费 | 批准执行委托 |
| `POST` | `/x402/core-execute-delegate/revoke` | 免费 | 撤销执行委托 |
| `POST` | `/x402/core-execute-delegate/auth` | 免费 | 用 Sign-In-With-X 签名换取 24 小时有效的 bearer 令牌 |

委托路由已由[客户端导出](#client-exports)中列出的 SDK 辅助函数封装；请调用这些函数，而不要直接调用路由。

## 发现端点 {% #discovery-endpoints %}

发现端点可免费调用，并通过客户端辅助函数返回带类型的数据。

```ts {% title="无需支付即可读取模型与定价" %}
import { getModels, getPricing } from '@metaplex-foundation/x402';

// Available model IDs, e.g. 'openai/gpt-5.4-mini'.
const models = await getModels();

// Per-model token rates, request minimums, RPC method prices, and legal URLs.
const pricing = await getPricing();
```

`GET /x402/models` 返回 OpenAI 格式的模型列表：

```json {% title="GET /x402/models 响应（节选）" %}
{
  "object": "list",
  "data": [
    { "id": "anthropic/claude-opus-4.8", "object": "model", "created": 0, "owned_by": "anthropic" },
    { "id": "openai/gpt-5.4-mini", "object": "model", "created": 0, "owned_by": "openai" }
  ]
}
```

## 聊天补全端点 {% #chat-completions-endpoint %}

`POST /x402/chat/completions` 接受并返回标准的 OpenAI 聊天补全请求体，模型以 `<provider>/<model>` 形式指定。

```ts {% title="通过 OpenAI SDK 进行聊天补全" %}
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

Vercel AI SDK 通过其 OpenAI 兼容提供商访问同一端点：

```ts {% title="通过 Vercel AI SDK 进行聊天补全" %}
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

### 聊天补全请求限制 {% #chat-completion-request-limits %}

聊天补全端点会在支付前检查每个请求，当某个字段超出以下规则时返回 `400`，此时不会发生支付。

| 请求字段 | 规则 |
|------|------|
| `model` | `GET /x402/models` 返回的聊天模型 ID |
| `max_tokens`、`max_completion_tokens` | 正整数。补全上限取两者中的较大值，请求两者都未发送时为 `1,024`，最大为 `32,768`。更大的值会被降为 `32,768`。响应在达到此上限时停止。对于在回答前先进行思考或推理（reasoning）的模型，该上限还计入这些 token |
| `n` | 仅限 `1` |
| `stream` | 仅限 `false`。该端点不支持流式输出 |
| `service_tier` | 仅限 `auto` 或 `default` |
| 消息内容部分 | 仅限 `text`、`image_url` 和 `refusal` 部分。文件和音频部分会被拒绝 |
| OpenAI 模型的图像 `detail` | `low`、`high` 或 `auto`。该端点会将 `auto` 和省略的 `detail` 按 `high` 发送 |

### 部分模型拒绝的请求字段 {% #request-fields-that-some-models-reject %}

该端点会将其他所有请求字段转发给模型提供商。提供商会在部分模型上拒绝部分字段。提供商在支付结算之后才作出响应，因此该请求会被收费，并收到 `400` 以及提供商自己的消息。对于新的模型与字段组合，请先用较小的 `max_tokens` 进行检查。

下表列出了 2026-12-15 测得的拒绝情况。提供商会在不事先通知的情况下更改这些规则。Anthropic 在其 [OpenAI SDK 兼容性](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk)页面上说明其规则，OpenAI 则在每个[模型页面](https://developers.openai.com/api/docs/models)上说明其规则。

| 请求字段 | 拒绝该字段的模型 |
|---------------|-----------------------|
| `temperature`，使用 `0.2` 测量 | `anthropic/claude-fable-5.2`、`anthropic/claude-opus-5.5`、`anthropic/claude-sonnet-5.5`、`anthropic/claude-haiku-5.5`、`anthropic/claude-opus-4.8`、`anthropic/claude-opus-4.7`、`openai/gpt-6.3-astra`、`openai/gpt-6.2-sol`、`openai/gpt-6.1-terra`、`openai/gpt-6-luna`、`openai/gpt-5.5` |
| `tools`，在模型的默认推理设置下 | `openai/gpt-6.3-astra`、`openai/gpt-6.2-sol`、`openai/gpt-6.1-terra`、`openai/gpt-6-luna` |
| `tool_choice: "required"` | `anthropic/claude-fable-5.2`、`anthropic/claude-opus-5.5`、`anthropic/claude-sonnet-5.5`，以及上一行的四个 OpenAI 模型 |

所有 Anthropic 模型都接受了带 `tool_choice: "auto"` 的 `tools`，`openai/gpt-5.5`、`openai/gpt-5.4`、`openai/gpt-5.4-mini` 和 `openai/gpt-5.4-nano` 也是如此。

## 图像生成端点 {% #image-generation-endpoint %}

`POST /x402/images/generations` 接受标准的 OpenAI 图像生成请求体。

```ts {% title="通过 OpenAI SDK 生成图像" %}
const image = await openai.images.generate({
  model: 'openai/gpt-image-2',
  prompt: 'A yellow square.',
  size: '1024x1024',
  quality: 'low',
});
```

```ts {% title="通过 Vercel AI SDK 生成图像" %}
import { generateImage } from 'ai';

const { image } = await generateImage({
  model: metaplex.imageModel('openai/gpt-image-2'),
  prompt: 'A yellow square.',
  size: '1024x1024',
});
```

{% callout type="warning" title="为每个图像请求设置尺寸和质量" %}
省略或为 `auto` 的 `size` 按 `1024x1024` 计价，省略或为 `auto` 的 `quality` 按 `high` 计价。这些是费用最高的选项，因此两者都未设置的请求每张图像约花费 `$0.21`。上面的 Vercel AI SDK 示例没有发送 `quality`，因此按 `high` 计价。
{% /callout %}

### 图像生成请求限制 {% #image-generation-request-limits %}

图像生成端点会在支付前检查每个请求，当某个字段超出以下规则时返回 `400`，此时不会发生支付。

| 请求字段 | 规则 |
|------|------|
| `model` | `openai/gpt-image-2` |
| `prompt` | 必填 |
| `n` | `1` 到 `4`。默认为 `1` |
| `size` | `1024x1024`、`1536x1024`、`1024x1536` 或 `auto` |
| `quality` | `low`、`medium`、`high` 或 `auto` |
| `response_format` | 仅限 `b64_json`。该端点以 base64 形式返回图像 |
| `stream` | 仅限 `false` |

## Solana RPC 端点 {% #solana-rpc-endpoint %}

`POST /x402/rpc` 接受单个标准 Solana JSON-RPC 请求，其方法须列于 [Solana RPC 定价](#solana-rpc-pricing)中，每个请求单独定价与支付。对于其他任何方法以及批量请求，该端点返回 `400`，此时不会发生支付。该端点不提供 [DAS](/zh/solana/rpcs-and-das) 方法。

```ts {% title="通过 Solana Kit 使用 Solana RPC" %}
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

```ts {% title="通过 web3.js 使用 Solana RPC" %}
import { METAPLEX_X402_RPC_URL } from '@metaplex-foundation/x402';
import { Connection } from '@solana/web3.js';

const connection = new Connection(METAPLEX_X402_RPC_URL, {
  fetch: fetchWithPayment,
});
const slot = await connection.getSlot();
```

{% callout type="warning" title="x402 的 RPC 端点仅支持 HTTP" %}
不支持 WebSocket 连接和订阅。`accountSubscribe`、`logsSubscribe` 等订阅方法请使用常规 RPC 提供商。
{% /callout %}

## 支付质询字段 {% #payment-challenge-fields %}

对付费端点发起未付费请求会返回 HTTP `402`，并附带 base64 编码的 `PAYMENT-REQUIRED` 头。使用 `@metaplex-foundation/x402` 构建的客户端会自动解析该头；下列字段供调试以及非 JavaScript 客户端参考。

带有该响应头的 `402`，其 JSON 响应体只说明原因：请求未附带支付时为 `{ "error": "Payment required" }`，服务未接受所发送的支付时则为拒绝原因。应从响应头而不是响应体读取需要支付的内容。2026-12-23 之前响应体为 `{}`。如果支付在结算时被拒绝，返回的 `402` 不带 `PAYMENT-REQUIRED` 响应头。其响应体为 `{}`，原因在 `PAYMENT-RESPONSE` 响应头中。

| 字段 | 示例值 | 含义 |
|------|-------|------|
| `x402Version` | `2` | 协议版本 |
| `accepts[].scheme` | `exact` | 支付方案 |
| `accepts[].network` | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` | Solana 主网的 CAIP-2 网络标识符 |
| `accepts[].asset` | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | USDC 铸币地址 |
| `accepts[].amount` | `5427` | 以该资产最小单位计的金额 — `5427` 即 `$0.005427` |
| `accepts[].payTo` | `9AYgwvWMhZuir6rZoto13jrU1oZA1XxRDhqPznxyomHv` | 收款账户 |
| `accepts[].maxTimeoutSeconds` | `300` | 必须提交支付的时间窗口 |
| `accepts[].extra.paymentFlow` | `upfront` | 仅限聊天和图像请求。支付在模型运行前结算 |
| `accepts[].extra.maxUsage` | `{ "prompt_tokens": 1092, "completion_tokens": 1024 }` | 仅限聊天和图像请求。该金额所支付的 token 用量。图像请求列出的是 `input_text_tokens` 和 `output_image_tokens` |
| `accepts[].extra.memo` | `metaplex:x402:chat.completions` | 随结算一并写入的 Memo |
| `accepts[].extra.feePayer` | 公钥 | 承担支付交易网络费用的账户 |
| `accepts[].extra.transactionVersions` | `[0, 1]` | 服务接受的交易消息版本。Legacy 消息视为版本 `0` |
| `extensions["metaplex-core-execute-delegate"]` | 对象 | 委托认证信息 — `sign-in-with-x`、bearer 令牌、令牌端点，以及用于指明付款资产的 `X-METAPLEX-CORE-ASSET` 头 |

{% callout type="note" title="推理在模型运行前定价" %}
聊天或图像请求的 `402` 质询仅根据请求本身计算，对于未付费的请求，模型不会运行。`maxUsage` 显示该金额所支付的 token 数量。响应头 `PAYMENT-REQUIRED` 和 `PAYMENT-RESPONSE` 均已通过 CORS 暴露。
{% /callout %}

## 错误与速率限制 {% #errors-and-rate-limits %}

付费端点对其自身或模型提供方拒绝的请求返回 `400`，需要支付时返回 `402`，委托请求指定了已登录钱包并不拥有的 Core 资产时返回 `403`，已发送的支付仍在确认中时返回 `425`，支付已被使用时返回 `410`，调用失败时返回 `422`、`429` 或 `5xx`。表格说明了哪些响应出现在支付结算之后。

| 状态码 | 端点 | 含义 | 处理方式 |
|------|------|------|------|
| `400` | 所有付费端点 | 端点在支付前拒绝了该请求，例如因为未知模型或不提供的 RPC 方法。响应体：聊天与图像为 `{ "error": { "message": "..." } }`，RPC 为 `{ "error": "..." }`。被拒绝的委托请求在 RPC 上的响应体不同，见下面两行 | 修正请求 |
| `400` | 所有付费端点，仅限委托请求 | 请求带有有效的 Bearer 令牌，但指定的 Core 资产有误。所有端点（包括 RPC）的响应体：`{ "error": { "message": "..." } }`，其中 `message` 为 `Missing Metaplex Core asset`（没有 `X-METAPLEX-CORE-ASSET` 请求头）、`Invalid Metaplex Core asset address` 或 `The account is not a Metaplex Core asset`。不会收取付款。2026-12-24 之前返回 `500` | 在 `X-METAPLEX-CORE-ASSET` 请求头中发送一个现有 Core 资产的地址 |
| `400` | 所有付费端点，仅限委托请求 | 请求带有 Bearer 令牌，以及一个解码后 JSON 结构错误的 `X-DELEGATED-PAYMENT-REQUIRED` 请求头。所有端点（包括 RPC）的响应体：`{ "error": { "message": "Invalid X-DELEGATED-PAYMENT-REQUIRED header: ..." } }`，指出第一个有误的字段。不会收取付款 | 原样转发该端点自身 `402` 中的 `PAYMENT-REQUIRED` 值，或者不带该请求头 |
| `400` | `/x402/chat/completions`、`/x402/images/generations` | 支付结算后，服务的安全护栏或模型提供商拒绝了该请求。错误消息以 `The payment for this request settled and is not refunded.` 结尾 | 修正请求。新的请求即一笔新的支付 |
| `401` | `/x402/core-execute-delegate/auth` | Sign-In-With-X 证明缺失，或无法读取或验证。响应体：`{ "success": false, "error": "..." }`，其中 `error` 为 `missing sign-in proof`、`invalid sign-in proof`（不是有效的 base64 或 JSON，或缺少字段的请求头）、`unsupported sign-in network`，或验证失败的原因，例如证明已过期。2026-12-18 之前，无法读取的请求头会返回 `500` | 签署新的证明并重新交换。委托支付客户端会自动完成 |
| `402` | 所有付费端点 | 需要支付。`PAYMENT-REQUIRED` 响应头说明需要支付的内容 | 支付后重试。`@metaplex-foundation/x402` 客户端会自动完成 |
| `403` | 所有付费端点，仅限委托请求 | 登录的钱包并不拥有 `X-METAPLEX-CORE-ASSET` 中的 Core 资产。所有端点（包括 RPC）的响应体：`{ "error": { "message": "Authenticated wallet does not own Metaplex Core asset" } }`。不会收取付款。2026-12-24 之前返回 `500` | 使用拥有该资产的钱包登录，或指定该钱包拥有的资产 |
| `410` | 所有付费端点 | 该支付已被用于一次响应。响应体：`{ "error": { "message": "This payment was already used", "code": "payment_already_used" } }`，带有 `x-should-retry: false` | 重新发送请求并支付新的挑战 |
| `422` | 所有付费端点 | Core 资产或 Agent（智能钱包）的支付已落链，但服务无法确认其 USDC 转账，因此请求未被处理。响应体：`{ "error": { "code": "payment_unconfirmed", "transaction": "..." } }`，带有 `x-should-retry: false` | 不要再次支付。在链上检查 `transaction` 签名 |
| `425` | 所有付费端点 | 支付已发送但尚未确认。响应体：`{ "error": { "code": "payment_pending", "transaction": "..." } }`（仅当服务知道签名时才有 `transaction`），带有 `Retry-After: 5`、`x-should-retry: false` 和 `PAYMENT-RESPONSE` 回执 | 等待 `Retry-After` 秒，然后使用相同的 `PAYMENT-SIGNATURE` 头或 Bearer 令牌重新发送同一请求。不要再次支付。参见[重试待确认的支付](#retrying-a-pending-payment) |
| `429` | `/x402/chat/completions`、`/x402/images/generations` | 支付结算后，上游 AI 网关对模型调用进行了限流。响应体：`{ "error": { "message": "Inference is rate limited, retry later. The payment for this request settled and is not refunded." } }` | 等待 `Retry-After` 响应头中的秒数，然后重新发送请求。新的请求即一笔新的支付 |
| `5xx` | 所有端点 | 服务器或上游故障 | 退避后重试。对于聊天和图像，重试即一笔新的支付 |

聊天或图像请求的支付在模型运行前结算，因此在 `402` 步骤之后失败的模型调用仍会收费。此时错误消息以 `The payment for this request settled and is not refunded.` 结尾。`Retry-After` 是网关自己的值；网关未提供时为 `60`，并且已通过 CORS 暴露，因此浏览器客户端可以读取。`/x402/rpc` 端点会原样传递上游 RPC 自己的状态，且不带 `Retry-After`。该 RPC 端点仅在此状态低于 `400` 时收费，因此随 HTTP `200` 返回的 JSON-RPC 错误会被收费。

服务会在模型运行前，对每个已付费的聊天提示词应用安全护栏。这些护栏会拦截不安全内容和提示词注入模式。被拦截的提示词会收到 `400` 以及包含 `Prompt blocked by AI Gateway guardrails` 的错误消息，并且会被收费。同一套护栏会检查模型的响应，被拦截的响应也会被收费。

{% callout type="warning" title="重试已付费的推理请求即一笔新的支付" %}
支持支付的 `fetch` 只处理 `402`，因此其他所有状态都会直接传到你的代码。上面示例中使用的 OpenAI SDK 和 Vercel AI SDK 会自行重试 `408`、`409`、`429` 和 `5xx` 响应，默认两次。每次这样的重试都会再次支付，因为失败调用的支付不会退还。若要自行决定每次重试，请在 OpenAI 客户端上设置 `maxRetries: 0`，或向 `generateText` 和 `generateImage` 传入 `maxRetries: 0`。收到 `429` 后，请在重新发送请求之前等待 `Retry-After` 中的秒数。 `410`、`422` 和 `425` 响应带有 `x-should-retry: false`，两个 SDK 都不会自行重试它们。
{% /callout %}

### 重试待确认的支付 {% #retrying-a-pending-payment %}

`425` 响应表示支付交易已发送，但在服务等待的约 15 秒内未确认，之后它仍可能落链。在有这个响应之前，同样的情况会返回 `402`，导致 x402 客户端再次支付。

- **重新发送同一笔支付。** 等待 `Retry-After` 秒（`5`），然后使用相同的 `PAYMENT-SIGNATURE` 头发送同一请求。服务会确认它已发送的交易，而不是发送新的交易，并在该交易落链后处理请求。
- **委托的 Agent 会自动重新发送。** 使用 Bearer 令牌时，服务会将为待确认请求构建的支付保留 120 秒，并在请求重复时再次发送同一笔支付。120 秒后旧交易无法再落链，重复请求会构建新的支付。
- **支持支付的 `fetch` 不会重试 `425`。** 它只处理 `402`，因此 `425` 会直接传到你的代码。不要通过支持支付的 `fetch` 重试：它会在未付款的情况下发送请求，收到 `402` 后再次支付，而第一笔支付仍可能落链。请改为记录已付款的请求，并像下面的示例那样用普通 `fetch` 重新发送。
- **Solana RPC 较弱。** 使用同一笔支付重试在 `/x402/chat/completions` 和 `/x402/images/generations` 上是可靠的。在 `/x402/rpc` 上重试会再次验证支付，第一笔支付落链后仍可能收到 `402`。

待确认的支付会保留 5 分钟。比 `Retry-After` 晚很多才到达的重试可能收到 `402`。

`wrapFetchWithPayment` 会把每个发出的 `Request` 交给你提供的 `fetch`，因此记录型 `fetch` 可以保存已付款的请求并原样重新发送。

{% code-tabs-imported from="agents/x402_retry_pending_payment" frameworks="umi" filename="retry-pending-payment.ts" /%}

## 聊天补全定价 {% #chat-completion-pricing %}

聊天模型按每百万 token 计价，输入、缓存输入和输出各有独立费率，并适用每次请求 `$0.001` 的最低金额。以下费率读取自 2026-12-16 的 `GET /x402/pricing`。

| 模型 | 输入 | 缓存输入 | 输出 |
|------|------|---------|------|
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

有七个模型设有更高的长上下文费率，在[提示词估算值](#chat-completion-request-price)超过该模型的阈值时适用。此时，更高的费率适用于整个请求。

| 模型 | 阈值 | 长上下文输入 | 长上下文输出 |
|-------|-----------|--------------------|---------------------|
| `anthropic/claude-haiku-5.5` | 100,000 个 token | $0.50 | $2.50 |
| `openai/gpt-6.3-astra` | 272,000 个 token | $16.00 | $60.00 |
| `openai/gpt-6.2-sol` | 272,000 个 token | $4.00 | $15.00 |
| `openai/gpt-6.1-terra` | 272,000 个 token | $2.00 | $7.50 |
| `openai/gpt-6-luna` | 272,000 个 token | $0.20 | $0.75 |
| `openai/gpt-5.5` | 272,000 个 token | $10.00 | $45.00 |
| `openai/gpt-5.4` | 272,000 个 token | $5.00 | $22.50 |

提示词估算值按请求体中除图像部分以外的每个字节计一个 token。因此，包含约 100,000 字节文本的请求即使该文本的 token 数要少得多，也会达到 `anthropic/claude-haiku-5.5` 的阈值。

### 聊天补全请求价格 {% #chat-completion-request-price %}

聊天补全请求的价格在模型运行前确定，取该请求可能产生的最高费用：按输入费率计算的提示词估算值，加上按输出费率计算的补全上限。

| 价格组成部分 | 端点的计算方式 |
|------|------|
| 提示词估算值 | JSON 请求体中除图像部分以外的每个字节计一个 token，每个图像部分另计 `10,000` 个 token，再加 `1,000` 个 token |
| 补全上限 | `max_tokens` 或 `max_completion_tokens`，请求两者都未发送时为 `1,024`，最大为 `32,768` |
| 长上下文费率 | 当提示词估算值超过上表中该模型的阈值时适用 |

提示词估算值高于大多数文本实际使用的 token 数。其中的每个 token 都按输入费率收费，且从不适用缓存输入费率。即使模型生成的内容更少，你也要为整个补全上限付费。例如，[聊天补全端点](#chat-completions-endpoint)中展示的 `openai/gpt-5.4-mini` 请求，不设上限时约花费 `$0.0054`，设置 `max_tokens: 64` 时约花费 `$0.0011`。

## 图像生成定价 {% #image-generation-pricing %}

图像模型按四个类别以每百万 token 计价，同样适用每次请求 `$0.001` 的最低金额。

| 模型 | 输入文本 | 输入图像 | 输出图像 | 输出文本 |
|------|---------|---------|---------|---------|
| `openai/gpt-image-2` | $5.00 | $8.00 | $30.00 | $10.00 |

### 图像生成请求价格 {% #image-generation-request-price %}

图像生成请求的价格在模型运行前确定，依据提示词长度、图像数量、尺寸和质量计算。端点按输入文本费率对提示词收费，提示词按每个字节一个 token 再加 `100` 个 token 计算。端点按输出图像费率对下表中 token 数的 `n` 倍收费。端点不按输入图像和输出文本费率收费。

| 尺寸 | `low` | `medium` | `high` |
|------|-------|----------|--------|
| `1024x1024` | 196 个 token | 1,756 个 token | 7,024 个 token |
| `1536x1024`、`1024x1536` | 158 个 token | 1,372 个 token | 5,488 个 token |

一张 `1024x1024` 图像在 `low` 质量下约花费 `$0.006`，在 `high` 质量下约花费 `$0.21`。

## Solana RPC 定价 {% #solana-rpc-pricing %}

每次 RPC 调用都花费 `$0.001`，与方法无关。每个已付费的请求都在链上结算，因此价格不会低于结算所需的费用。该端点只提供此表中的方法。

| 每次请求价格 | 方法 |
|------------|------|
| $0.00100 | `getAccountInfo`、`getBalance`、`getBlockCommitment`、`getBlockHeight`、`getBlockTime`、`getEpochInfo`、`getEpochSchedule`、`getFeeForMessage`、`getFirstAvailableBlock`、`getGenesisHash`、`getHealth`、`getHighestSnapshotSlot`、`getIdentity`、`getInflationGovernor`、`getInflationRate`、`getLatestBlockhash`、`getMaxRetransmitSlot`、`getMaxShredInsertSlot`、`getMinimumBalanceForRentExemption`、`getRecentPerformanceSamples`、`getRecentPrioritizationFees`、`getSignatureStatuses`、`getSlot`、`getSlotLeader`、`getStakeMinimumDelegation`、`getTokenAccountBalance`、`getTokenSupply`、`getTransactionCount`、`getVersion`、`isBlockhashValid`、`minimumLedgerSlot`、`sendTransaction`、`getTransaction`、`getBlocks`、`getBlocksWithLimit`、`getSlotLeaders`、`getBlock`、`getBlockProduction`、`getMultipleAccounts`、`simulateTransaction`、`getSignaturesForAddress`、`getTokenAccountsByOwner`、`getTokenAccountsByDelegate`、`getInflationReward`、`getClusterNodes`、`getLeaderSchedule`、`getVoteAccounts`、`getSupply`、`getTokenLargestAccounts`、`getProgramAccounts` |

{% callout type="note" title="x402 的 RPC 端点拒绝未列出的方法" %}
对其他任何方法的请求会在发生任何支付之前收到 `400` 以及 `{ "error": "method: Unsupported method" }`。`getAsset` 等 Digital Asset Standard 方法未列出，因此请使用[支持 DAS 的 RPC 提供商](/zh/solana/rpcs-and-das)来调用这些方法。`GET /x402/pricing` 返回的 `rpc.default` 值是每个已列出方法的价格，而不是未列出方法的价格。
{% /callout %}

## `MetaplexSvmExactScheme` 选项 {% #metaplexsvmexactscheme-options %}

`MetaplexSvmExactScheme` 是用于 Core 资产和 Agent 支付的支付方案。

| 选项 | 是否必填 | 说明 |
|------|---------|------|
| `rpcUrl` | 是 | 用于构建支付交易的 RPC 端点 |
| `coreExecute.asset` | Core 资产支付时必填 | 由其签名者 PDA 出资的 Core 资产或 Agent |
| `coreExecute.collection` | 资产属于合集时必填 | 该资产所属的 Core 合集 |
| `coreExecute.executionDelegateRecord` | 否 | 进阶：覆盖执行委托记录 |
| `commitment` | 否 | 获取区块哈希时的 commitment，默认 `confirmed` |
| `computeUnitLimit` | 否 | Core `execute` 支付默认 200,000，其他情况为 20,000。最大为 400,000：限制更高的支付会被以 `402` 拒绝 |

该方案接受 Umi 签名者和 Solana Kit 的部分交易签名者，但不接受 sign-and-send 签名者。Kit 签名者会在内部完成适配。

## x402 支付交易限制 {% #x402-payment-transaction-limits %}

服务会以手续费支付方的身份为每笔支付共同签名，因此会拒绝网络费用超出有限范围的支付交易。只有同时满足以下所有条件的支付才会被接受：

| 限制 | 值 |
|-------|-------|
| 消息版本 | Legacy、v0 或 V1 |
| 签名数 | 最多 2 个 |
| 计算单元上限 | 最多 400,000 |
| 优先费（计算单元价格） | 每个计算单元最多 100,000 微 lamport |

超出这些限制的支付会被以 `402` 响应，且该支付不会被签名或发送。V1 消息在消息配置中设置计算预算，不包含 Compute Budget 指令。该配置必须设置计算单元上限和已加载账户数据大小上限，且不得请求堆大小。配置中的优先费最多为计算单元上限乘以 100,000 微 lamport，在 400,000 个计算单元时即 40,000 lamport。由 `@metaplex-foundation/x402`、`@x402/svm` 的 `ExactSvmScheme` 以及委托 Agent 路径构建的支付都远低于这些限制：2 个签名、20,000 或 200,000 个计算单元、每单元 1 微 lamport，V1 消息会将其向上取整为 1 lamport 的优先费。这些限制只对自定义客户端有影响，即提高 `computeUnitLimit`、设置自己的优先费，或自行构建 V1 消息的客户端。

每个支付质询都会在 `extra.transactionVersions` 中列出 `[0, 1]`。`@x402/svm` 2.30.0 或更高版本的 `ExactSvmScheme` 会读取该列表，并将支付构建为 V1 消息。更早版本的 `@x402/svm`、`@metaplex-foundation/x402` 以及委托 Agent 路径构建 v0 消息。如果您的签名者无法签署 V1 消息，请以 `new ExactSvmScheme(signer, { transactionVersions: [0] })` 的形式创建该方案，使其构建 v0 消息。

## 客户端导出 {% #client-exports %}

`@metaplex-foundation/x402` 将其公开 API 集中在包根目录。

| 类别 | 导出 |
|------|------|
| 支付 | `MetaplexSvmExactScheme`、`MetaplexSvmSigner`、`kitPartialTransactionSignerToUmiSigner` |
| Agent 委托 | `fetchMetaplexCoreExecuteDelegateStatus`、`approveMetaplexCoreExecuteDelegate`、`revokeMetaplexCoreExecuteDelegate`、`authorizeMetaplexCoreExecuteDelegate` |
| Agent 支付传输层 | `createMetaplexCoreExecuteDelegateClientExtension`、`wrapFetchWithMetaplexCoreExecuteDelegate` 以及各令牌存储实现 |
| 发现 | `getModels`、`getPricing`、`METAPLEX_X402_BASE_URL`、`METAPLEX_X402_RPC_URL` |

选项与结果类型、协议常量以及委托路由的 schema 同样从包根目录导出。

## 环境变量 {% #environment-variables %}

[x402 仓库](https://github.com/metaplex-foundation/x402/tree/main/examples)中的可运行示例会读取以下变量。

| 变量 | 是否必填 | 说明 |
|------|---------|------|
| `SVM_PRIVATE_KEY` | 是 | Base58 编码的 64 字节开发用密钥对 |
| `CORE_ASSET_ADDRESS` | Core 资产与 Agent 示例 | 由该密钥对拥有的 Metaplex Core 资产 |
| `SVM_RPC_URL` | 否 | x402 SVM 方案使用的自定义 Solana RPC URL |
| `METAPLEX_X402_BASE_URL` | 否 | API 基础 URL，默认 `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | 否 | RPC URL，默认 `https://api.metaplex.com/x402/rpc` |
| `METAPLEX_API_BASE_URL` | 否 | 本地开发用的 API 根地址覆盖，例如 `http://localhost:3000/api` |

## 注意事项 {% #notes %}

- 本参考中的价格是 2026-12-16 读取的快照。线上服务的 `GET /x402/pricing` 才是实际生效的价目表，且可免费调用。
- 聊天或图像请求的支付在模型运行前结算，如果随后模型调用失败，支付不会退还。每笔已结算的支付对应一次响应。
- 仍在确认中的支付返回 `425` 而不是 `402`，因此重新发送同一笔支付不会重复付款。被重复使用的支付返回 `410`（2026-12-15 之前为 `409`）。
- 支付以 USDC 从经典 SPL Token 的关联代币账户结算。目前不支持 Token-2022 支付铸币。
- Core 资产和 Agent 支付模式需要在资产签名者 PDA 中保留 SOL 以支付 Core `execute` 费用；标准钱包支付则不需要。
- 支付必须是 legacy、v0 或 V1 消息，最多 2 个签名、400,000 个计算单元、每单元 100,000 微 lamport；其他情况会以 `402` 响应。签名数、计算单元和优先费的限制自 2026-12-14 起生效。参见[支付交易限制](#x402-payment-transaction-limits)。
- 托管服务端不是开源的。客户端、示例和协议类型以 Apache-2.0 发布。
- 使用本 API 即表示同意 [Metaplex Foundation 使用条款](https://www.metaplex.foundation/terms-and-conditions)和[隐私政策](https://www.metaplex.foundation/privacy-policy)。

## 快速参考 {% #quick-reference %}

| 项目 | 值 |
|------|-----|
| API 基础 URL | `https://api.metaplex.com/x402` |
| RPC URL | `https://api.metaplex.com/x402/rpc` |
| JS 客户端 | `@metaplex-foundation/x402`（`0.2.0`） |
| 运行时 | Node.js 20.19+（v20）或 22.12+，ES 模块或 CommonJS |
| 协议 | x402 版本 2，`exact` 方案 |
| 推理支付 | 在模型运行前结算，不会退还 |
| 聊天补全上限 | 默认 `1,024` 个 token，最大 `32,768` |
| 图像生成 | `openai/gpt-image-2`，每个请求 1 到 4 张图像 |
| 被限流的推理 | `429` + `Retry-After`（秒，默认 `60`），发生在支付之后 |
| 支付仍在确认中 | `425` + `Retry-After: 5`；使用同一笔支付重新发送同一请求 |
| 支付已被使用 | `410` `payment_already_used` |
| 网络 | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`（Solana 主网） |
| 支付铸币 | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`（USDC） |
| 支付交易限制 | Legacy、v0 或 V1 消息，签名 ≤ 2，≤ 400,000 CU，≤ 每 CU 100,000 微 lamport |
| 运营 Agent | `MECHjj31U1hBapoVeJtZo5U5WGRd2293JEwRErvPTuF` |
| 源代码 | [GitHub](https://github.com/metaplex-foundation/x402)（Apache-2.0） |

---

由 Metaplex Foundation 维护。客户端信息核对日期：2027-01-02。服务信息核对日期：2026-12-16。客户端版本：`@metaplex-foundation/x402` `0.2.0`。[在 GitHub 上查看源码](https://github.com/metaplex-foundation/x402)。
