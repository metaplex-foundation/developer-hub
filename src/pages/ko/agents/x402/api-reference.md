---
title: Metaplex x402 API 레퍼런스
metaTitle: Metaplex x402 API 레퍼런스 - 엔드포인트, 가격, 클라이언트 익스포트 | Metaplex
description: Metaplex x402 API의 전체 레퍼런스 - 베이스 URL, 채팅 완성·이미지 생성·Solana RPC 엔드포인트, 무료 디스커버리 엔드포인트, 위임 라우트, 결제 챌린지 필드, 최신 가격, 클라이언트가 제공하는 헬퍼와 옵션.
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

Metaplex x402 API는 `https://api.metaplex.com/x402`에서 제공되며 세 가지 유료 서비스, 두 가지 무료 디스커버리 엔드포인트, 네 개의 에이전트 위임 라우트를 노출합니다. 이 페이지는 엔드포인트, 가격, 클라이언트 익스포트 레퍼런스이며, 유료 엔드포인트에 필요한 결제 지원 `fetch`를 구성하는 방법은 [결제 모드 가이드](/ko/agents/x402/payment-modes)에서 다룹니다. {% .lead %}

## 요약 {% #summary %}

모든 유료 엔드포인트는 결제되지 않은 요청에 대해 HTTP `402`와 무엇을 얼마나 결제해야 하는지 정확히 기술한 `PAYMENT-REQUIRED` 헤더로 응답하며, 클라이언트는 결제 증명과 함께 재시도합니다. 표준 지갑 모드와 Core 자산 또는 에이전트가 직접 결제하는 모드는 결제마다 로컬에서 서명합니다. 위임된 에이전트는 대신 메시지 서명으로 한 번 인증하고, 서비스가 에이전트 지갑에서 결제를 구성합니다. 디스커버리 엔드포인트에는 결제도 서명자도 필요 없습니다.

- **베이스 URL** — API는 `https://api.metaplex.com/x402`, Solana JSON-RPC는 `https://api.metaplex.com/x402/rpc`
- **와이어 포맷** — 채팅과 이미지는 표준 OpenAI 요청/응답 바디, RPC는 표준 Solana JSON-RPC
- **정산** — Solana 메인넷의 USDC, x402 프로토콜 버전 2, `exact` 스킴
- **클라이언트 버전** — `@metaplex-foundation/x402` `0.2.0`, Node.js 20.19+(v20) 또는 22.12+, `import`와 `require()` 진입점 지원. peer dependency: `@solana/kit` 8 이상, `@metaplex-foundation/umi` 1.6 이상의 1.x 릴리스
- **추론 결제** — 채팅 또는 이미지 요청은 모델이 실행되기 전에 요청을 기준으로 가격이 산정되고, 결제가 먼저 정산되며, 정산된 결제는 환불되지 않습니다

## 베이스 URL 및 상수 {% #base-urls-and-constants %}

클라이언트는 두 베이스 URL을 모두 익스포트하므로 애플리케이션에서 하드코딩할 필요가 없습니다.

| 상수 | 값 |
|------|-----|
| `METAPLEX_X402_BASE_URL` | `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | `https://api.metaplex.com/x402/rpc` |

## 엔드포인트 {% #endpoints %}

유료 엔드포인트에는 결제 지원 `fetch`가 필요하고, 무료 엔드포인트에는 필요하지 않습니다.

| 메서드 | 경로 | 결제 | 설명 |
|-------|------|------|------|
| `GET` | `/x402/models` | 무료 | 사용 가능한 모델 ID |
| `GET` | `/x402/pricing` | 무료 | 모델 요율, 요청 최소 금액, RPC 메서드별 가격, 법적 고지 URL |
| `POST` | `/x402/chat/completions` | 유료 | OpenAI 호환 채팅 완성 |
| `POST` | `/x402/images/generations` | 유료 | OpenAI 호환 이미지 생성 |
| `POST` | `/x402/rpc` | 유료 | [가격이 책정된 메서드](#solana-rpc-pricing)에 대한 Solana JSON-RPC, HTTP 전용 |
| `GET` | `/x402/core-execute-delegate/status` | 무료 | Core 에셋의 위임 상태 |
| `POST` | `/x402/core-execute-delegate/approve` | 무료 | 실행 위임 승인 |
| `POST` | `/x402/core-execute-delegate/revoke` | 무료 | 실행 위임 취소 |
| `POST` | `/x402/core-execute-delegate/auth` | 무료 | Sign-In-With-X 서명을 24시간 유효한 베어러 토큰으로 교환 |

위임 라우트는 [클라이언트 익스포트](#client-exports)에 나열된 SDK 헬퍼로 래핑되어 있습니다. 라우트를 직접 호출하지 말고 이 헬퍼를 사용하세요.

## 디스커버리 엔드포인트 {% #discovery-endpoints %}

디스커버리 엔드포인트는 무료로 호출할 수 있으며 클라이언트 헬퍼를 통해 타입이 지정된 데이터를 반환합니다.

```ts {% title="결제 없이 모델과 가격 조회하기" %}
import { getModels, getPricing } from '@metaplex-foundation/x402';

// Available model IDs, e.g. 'openai/gpt-5.4-mini'.
const models = await getModels();

// Per-model token rates, request minimums, RPC method prices, and legal URLs.
const pricing = await getPricing();
```

`GET /x402/models`는 OpenAI 형식의 모델 목록을 반환합니다.

```json {% title="GET /x402/models 응답 (발췌)" %}
{
  "object": "list",
  "data": [
    { "id": "anthropic/claude-opus-4.8", "object": "model", "created": 0, "owned_by": "anthropic" },
    { "id": "openai/gpt-5.4-mini", "object": "model", "created": 0, "owned_by": "openai" }
  ]
}
```

## 채팅 완성 엔드포인트 {% #chat-completions-endpoint %}

`POST /x402/chat/completions`는 표준 OpenAI 채팅 완성 바디를 받고 반환하며, 모델은 `<provider>/<model>` 형식으로 지정합니다.

```ts {% title="OpenAI SDK를 통한 채팅 완성" %}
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

Vercel AI SDK는 OpenAI 호환 프로바이더를 통해 동일한 엔드포인트에 도달합니다.

```ts {% title="Vercel AI SDK를 통한 채팅 완성" %}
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

### 채팅 완성 요청 제한 {% #chat-completion-request-limits %}

채팅 완성 엔드포인트는 결제 전에 각 요청을 검사하고, 필드가 다음 규칙을 벗어나면 결제 없이 `400`으로 응답합니다.

| 요청 필드 | 규칙 |
|------|------|
| `model` | `GET /x402/models`가 반환하는 채팅 모델 ID |
| `max_tokens`, `max_completion_tokens` | 양의 정수. 완성 한도는 두 값 중 큰 값이고, 요청에 둘 다 없으면 `1,024`이며, 최대 `32,768`입니다. 더 큰 값은 `32,768`로 낮춰집니다. 응답은 이 한도에서 멈춥니다. 답변하기 전에 사고나 추론(reasoning)을 하는 모델에서는 해당 토큰도 이 한도에 포함됩니다 |
| `n` | `1`만 허용 |
| `stream` | `false`만 허용. 엔드포인트는 스트리밍하지 않습니다 |
| `service_tier` | `auto` 또는 `default`만 허용 |
| 메시지 콘텐츠 파트 | `text`, `image_url`, `refusal` 파트만 허용. 파일과 오디오 파트는 거부됩니다 |
| OpenAI 모델의 이미지 `detail` | `low`, `high` 또는 `auto`. 엔드포인트는 `auto`와 생략된 `detail`을 `high`로 보냅니다 |

### 일부 모델이 거부하는 요청 필드 {% #request-fields-that-some-models-reject %}

엔드포인트는 그 밖의 모든 요청 필드를 모델 제공자에게 전달합니다. 제공자는 일부 모델에서 일부 필드를 거부합니다. 제공자는 결제가 정산된 후에 응답하므로, 이 요청에는 과금되며 제공자 자체의 메시지와 함께 `400`이 반환됩니다. 모델과 필드의 새로운 조합은 먼저 작은 `max_tokens`로 확인하세요.

아래 표는 2026-12-15에 측정한 거부 사례를 나열합니다. 제공자는 이러한 규칙을 예고 없이 변경합니다. Anthropic은 자사 규칙을 [OpenAI SDK 호환성](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk) 페이지에, OpenAI는 자사 규칙을 각 [모델 페이지](https://developers.openai.com/api/docs/models)에 문서화합니다.

| 요청 필드 | 거부하는 모델 |
|---------------|-----------------------|
| `temperature`, `0.2`로 측정 | `anthropic/claude-fable-5.2`, `anthropic/claude-opus-5.5`, `anthropic/claude-sonnet-5.5`, `anthropic/claude-haiku-5.5`, `anthropic/claude-opus-4.8`, `anthropic/claude-opus-4.7`, `openai/gpt-6.3-astra`, `openai/gpt-6.2-sol`, `openai/gpt-6.1-terra`, `openai/gpt-6-luna`, `openai/gpt-5.5` |
| `tools`, 모델의 기본 추론 설정에서 | `openai/gpt-6.3-astra`, `openai/gpt-6.2-sol`, `openai/gpt-6.1-terra`, `openai/gpt-6-luna` |
| `tool_choice: "required"` | `anthropic/claude-fable-5.2`, `anthropic/claude-opus-5.5`, `anthropic/claude-sonnet-5.5` 및 위 행의 OpenAI 모델 네 개 |

모든 Anthropic 모델은 `tool_choice: "auto"`와 함께 `tools`를 허용했으며, `openai/gpt-5.5`, `openai/gpt-5.4`, `openai/gpt-5.4-mini`, `openai/gpt-5.4-nano`도 마찬가지였습니다.

## 이미지 생성 엔드포인트 {% #image-generation-endpoint %}

`POST /x402/images/generations`는 표준 OpenAI 이미지 생성 바디를 받습니다.

```ts {% title="OpenAI SDK를 통한 이미지 생성" %}
const image = await openai.images.generate({
  model: 'openai/gpt-image-2',
  prompt: 'A yellow square.',
  size: '1024x1024',
  quality: 'low',
});
```

```ts {% title="Vercel AI SDK를 통한 이미지 생성" %}
import { generateImage } from 'ai';

const { image } = await generateImage({
  model: metaplex.imageModel('openai/gpt-image-2'),
  prompt: 'A yellow square.',
  size: '1024x1024',
});
```

{% callout type="warning" title="모든 이미지 요청에 크기와 품질을 설정하세요" %}
생략되거나 `auto`인 `size`는 `1024x1024`로, 생략되거나 `auto`인 `quality`는 `high`로 가격이 산정됩니다. 이 둘은 가장 비싼 선택지이므로, 둘 다 설정하지 않은 요청은 이미지 한 장당 약 `$0.21`이 듭니다. 위 Vercel AI SDK 예제는 `quality`를 보내지 않으므로 `high`로 가격이 산정됩니다.
{% /callout %}

### 이미지 생성 요청 제한 {% #image-generation-request-limits %}

이미지 생성 엔드포인트는 결제 전에 각 요청을 검사하고, 필드가 다음 규칙을 벗어나면 결제 없이 `400`으로 응답합니다.

| 요청 필드 | 규칙 |
|------|------|
| `model` | `openai/gpt-image-2` |
| `prompt` | 필수 |
| `n` | `1`부터 `4`까지. 기본값은 `1` |
| `size` | `1024x1024`, `1536x1024`, `1024x1536` 또는 `auto` |
| `quality` | `low`, `medium`, `high` 또는 `auto` |
| `response_format` | `b64_json`만 허용. 엔드포인트는 이미지를 base64로 반환합니다 |
| `stream` | `false`만 허용 |

## Solana RPC 엔드포인트 {% #solana-rpc-endpoint %}

`POST /x402/rpc`는 [Solana RPC 가격](#solana-rpc-pricing)에 나열된 메서드에 대한 표준 Solana JSON-RPC 요청 하나를 받으며, 각 요청을 개별적으로 과금하고 결제합니다. 엔드포인트는 그 밖의 메서드와 배치 요청에 대해 결제 없이 `400`으로 응답합니다. [DAS](/ko/solana/rpcs-and-das) 메서드는 제공되지 않습니다.

```ts {% title="Solana Kit을 통한 Solana RPC" %}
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

```ts {% title="web3.js를 통한 Solana RPC" %}
import { METAPLEX_X402_RPC_URL } from '@metaplex-foundation/x402';
import { Connection } from '@solana/web3.js';

const connection = new Connection(METAPLEX_X402_RPC_URL, {
  fetch: fetchWithPayment,
});
const slot = await connection.getSlot();
```

{% callout type="warning" title="x402 RPC 엔드포인트는 HTTP 전용입니다" %}
WebSocket 연결과 구독은 지원되지 않습니다. `accountSubscribe`, `logsSubscribe` 등 구독 메서드에는 일반 RPC 제공자를 사용하세요.
{% /callout %}

## 결제 챌린지 필드 {% #payment-challenge-fields %}

유료 엔드포인트에 결제 없이 요청하면 base64로 인코딩된 `PAYMENT-REQUIRED` 헤더와 함께 HTTP `402`가 반환됩니다. `@metaplex-foundation/x402`로 만든 클라이언트는 이를 자동으로 파싱하며, 아래 필드는 디버깅 용도와 JavaScript 이외의 클라이언트를 위한 문서입니다.

이 헤더가 있는 `402`의 JSON 본문에는 이유만 담깁니다. 요청에 결제가 없었으면 `{ "error": "Payment required" }`이고, 서비스가 전송된 결제를 받아들이지 않았으면 거부 이유입니다. 결제할 내용은 본문이 아니라 헤더에서 읽으세요. 2026-12-23 이전에는 본문이 `{}`였습니다. 정산 단계에서 거부된 결제에 대한 `402`에는 `PAYMENT-REQUIRED` 헤더가 없습니다. 본문은 `{}`이며, 이유는 `PAYMENT-RESPONSE` 헤더에 담깁니다.

| 필드 | 값 예시 | 의미 |
|------|--------|------|
| `x402Version` | `2` | 프로토콜 버전 |
| `accepts[].scheme` | `exact` | 결제 스킴 |
| `accepts[].network` | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` | Solana 메인넷의 CAIP-2 네트워크 식별자 |
| `accepts[].asset` | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | USDC 민트 |
| `accepts[].amount` | `5427` | 자산의 원자 단위 금액 — `5427`은 `$0.005427` |
| `accepts[].payTo` | `9AYgwvWMhZuir6rZoto13jrU1oZA1XxRDhqPznxyomHv` | 수취 계정 |
| `accepts[].maxTimeoutSeconds` | `300` | 결제를 제출해야 하는 시간 범위 |
| `accepts[].extra.paymentFlow` | `upfront` | 채팅 및 이미지 요청 전용. 결제는 모델이 실행되기 전에 정산됩니다 |
| `accepts[].extra.maxUsage` | `{ "prompt_tokens": 1092, "completion_tokens": 1024 }` | 채팅 및 이미지 요청 전용. 금액으로 결제되는 토큰 사용량. 이미지 요청에서는 `input_text_tokens`와 `output_image_tokens`를 사용합니다 |
| `accepts[].extra.memo` | `metaplex:x402:chat.completions` | 정산과 함께 기록되는 Memo |
| `accepts[].extra.feePayer` | 공개 키 | 결제 트랜잭션의 네트워크 수수료를 부담하는 계정 |
| `accepts[].extra.transactionVersions` | `[0, 1]` | 서비스가 허용하는 트랜잭션 메시지 버전. 레거시 메시지는 버전 `0`으로 간주됩니다 |
| `extensions["metaplex-core-execute-delegate"]` | 객체 | 위임 인증 정보 — `sign-in-with-x`, 베어러 토큰, 토큰 엔드포인트, 결제 에셋을 지정하는 `X-METAPLEX-CORE-ASSET` 헤더 |

{% callout type="note" title="추론 가격은 모델 실행 전에 산정됩니다" %}
채팅 또는 이미지 요청의 `402` 챌린지는 요청만으로 계산되며, 결제되지 않은 요청에 대해서는 모델이 실행되지 않습니다. `maxUsage`는 금액으로 결제되는 토큰 수를 나타냅니다. 응답 헤더 `PAYMENT-REQUIRED`와 `PAYMENT-RESPONSE`는 모두 CORS로 노출됩니다.
{% /callout %}

## 오류 및 속도 제한 {% #errors-and-rate-limits %}

유료 엔드포인트는 엔드포인트나 모델 제공자가 거부한 요청에는 `400`, 결제가 필요하면 `402`, 위임 요청이 로그인한 지갑이 소유하지 않은 Core 에셋을 지정하면 `403`, 전송된 결제가 아직 확인 중이면 `425`, 이미 사용된 결제에는 `410`, 호출이 실패하면 `422`, `429` 또는 `5xx`로 응답합니다. 표는 어떤 응답이 결제 정산 이후에 오는지 알려 줍니다.

| 상태 | 엔드포인트 | 의미 | 대처 |
|------|------|------|------|
| `400` | 모든 유료 엔드포인트 | 엔드포인트가 결제 전에 요청을 거부했습니다. 예를 들어 알 수 없는 모델이나 제공되지 않는 RPC 메서드가 이에 해당합니다. 본문: 채팅과 이미지는 `{ "error": { "message": "..." } }`, RPC는 `{ "error": "..." }`. 거부된 위임 요청은 RPC에서 본문이 다릅니다. 다음 두 행을 참조하세요 | 요청을 수정합니다 |
| `400` | 모든 유료 엔드포인트(위임 요청만) | 요청에 유효한 Bearer 토큰이 있지만 지정한 Core 에셋이 잘못되었습니다. RPC를 포함한 모든 엔드포인트의 본문: `{ "error": { "message": "..." } }`. `message`는 `Missing Metaplex Core asset`(`X-METAPLEX-CORE-ASSET` 헤더 없음), `Invalid Metaplex Core asset address` 또는 `The account is not a Metaplex Core asset`입니다. 결제는 이루어지지 않습니다. 2026-12-24 이전에는 `500`으로 응답되었습니다 | `X-METAPLEX-CORE-ASSET` 헤더에 실제로 존재하는 Core 에셋의 주소를 보냅니다 |
| `400` | 모든 유료 엔드포인트(위임 요청만) | 요청에 Bearer 토큰과, 디코딩하면 형태가 잘못된 JSON이 되는 `X-DELEGATED-PAYMENT-REQUIRED` 헤더가 있습니다. RPC를 포함한 모든 엔드포인트의 본문: `{ "error": { "message": "Invalid X-DELEGATED-PAYMENT-REQUIRED header: ..." } }`. 처음으로 잘못된 필드를 알려 줍니다. 결제는 이루어지지 않습니다 | 엔드포인트 자체의 `402`에서 받은 `PAYMENT-REQUIRED` 값을 그대로 전달하거나 헤더를 생략합니다 |
| `400` | `/x402/chat/completions`, `/x402/images/generations` | 결제가 정산된 후 서비스의 안전 가드레일 또는 모델 제공자가 요청을 거부했습니다. 메시지는 `The payment for this request settled and is not refunded.`로 끝납니다 | 요청을 수정합니다. 새 요청은 새로 결제됩니다 |
| `401` | `/x402/core-execute-delegate/auth` | Sign-In-With-X 증명이 없거나 읽거나 검증할 수 없습니다. 본문: `{ "success": false, "error": "..." }`. `error`는 `missing sign-in proof`, `invalid sign-in proof`(유효한 base64나 JSON이 아니거나 필드가 빠진 헤더), `unsupported sign-in network`, 또는 만료된 증명처럼 검증에 실패한 이유입니다. 읽을 수 없는 헤더는 2026-12-18 이전에는 `500`으로 응답되었습니다 | 새 증명에 서명하고 다시 교환합니다. 위임 결제 클라이언트는 이를 자동으로 처리합니다 |
| `402` | 모든 유료 엔드포인트 | 결제가 필요합니다. `PAYMENT-REQUIRED` 헤더가 결제할 내용을 설명합니다 | 결제한 뒤 다시 시도합니다. `@metaplex-foundation/x402` 클라이언트는 이를 자동으로 처리합니다 |
| `403` | 모든 유료 엔드포인트(위임 요청만) | 로그인한 지갑이 `X-METAPLEX-CORE-ASSET`의 Core 에셋을 소유하고 있지 않습니다. RPC를 포함한 모든 엔드포인트의 본문: `{ "error": { "message": "Authenticated wallet does not own Metaplex Core asset" } }`. 결제는 이루어지지 않습니다. 2026-12-24 이전에는 `500`으로 응답되었습니다 | 에셋을 소유한 지갑으로 로그인하거나, 해당 지갑이 소유한 에셋을 지정합니다 |
| `410` | 모든 유료 엔드포인트 | 결제가 이미 응답에 사용되었습니다. 본문: `{ "error": { "message": "This payment was already used", "code": "payment_already_used" } }`, `x-should-retry: false` 포함 | 요청을 다시 보내고 새 챌린지에 결제합니다 |
| `422` | 모든 유료 엔드포인트 | Core 에셋 또는 에이전트(스마트 월렛) 결제가 반영되었지만, 서비스가 해당 USDC 전송을 확인하지 못해 요청이 처리되지 않았습니다. 본문: `{ "error": { "code": "payment_unconfirmed", "transaction": "..." } }`, `x-should-retry: false` 포함 | 다시 결제하지 마세요. `transaction` 서명을 온체인에서 확인합니다 |
| `425` | 모든 유료 엔드포인트 | 결제가 전송되었지만 아직 확인되지 않았습니다. 본문: `{ "error": { "code": "payment_pending", "transaction": "..." } }`(`transaction`은 서비스가 서명을 아는 경우에만), `Retry-After: 5`, `x-should-retry: false`, `PAYMENT-RESPONSE` 영수증 포함 | `Retry-After` 초만큼 기다린 뒤, 같은 `PAYMENT-SIGNATURE` 헤더 또는 Bearer 토큰으로 같은 요청을 다시 보냅니다. 다시 결제하지 마세요. [보류 중인 결제 재시도](#retrying-a-pending-payment) 참조 |
| `429` | `/x402/chat/completions`, `/x402/images/generations` | 결제가 정산된 후 업스트림 AI 게이트웨이가 모델 호출에 속도 제한을 걸었습니다. 본문: `{ "error": { "message": "Inference is rate limited, retry later. The payment for this request settled and is not refunded." } }` | `Retry-After` 헤더에 적힌 초만큼 기다린 뒤 요청을 다시 보냅니다. 새 요청은 새로 결제됩니다 |
| `5xx` | 모든 엔드포인트 | 서버 또는 업스트림 장애 | 백오프를 두고 재시도합니다. 채팅과 이미지에서는 재시도하면 새로 결제됩니다 |

채팅 또는 이미지 결제는 모델이 실행되기 전에 정산되므로, `402` 단계 이후 실패한 모델 호출에도 과금됩니다. 이때 오류 메시지는 `The payment for this request settled and is not refunded.`로 끝납니다. `Retry-After`는 게이트웨이 자체의 값이며, 게이트웨이가 보내지 않으면 `60`입니다. CORS로 노출되므로 브라우저 클라이언트도 읽을 수 있습니다. `/x402/rpc` 엔드포인트는 업스트림 RPC 자체의 상태를 `Retry-After` 없이 그대로 전달합니다. `/x402/rpc` 엔드포인트는 그 상태가 `400` 미만일 때만 과금하므로, HTTP `200`과 함께 오는 JSON-RPC 오류에도 과금합니다.

서비스는 모델이 실행되기 전에 모든 유료 채팅 프롬프트에 안전 가드레일을 적용합니다. 가드레일은 안전하지 않은 콘텐츠와 프롬프트 인젝션 패턴을 차단합니다. 차단된 프롬프트에는 `Prompt blocked by AI Gateway guardrails`를 포함한 메시지와 함께 `400`으로 응답하며, 과금합니다. 동일한 가드레일이 모델의 응답을 검사하며, 차단된 응답에도 과금됩니다.

{% callout type="warning" title="유료 추론 요청을 재시도하면 새로 결제됩니다" %}
결제를 인식하는 `fetch`는 `402`에만 반응하므로 그 밖의 모든 상태는 그대로 코드에 전달됩니다. 위 예제에서 쓰는 OpenAI SDK와 Vercel AI SDK는 `408`, `409`, `429`, `5xx` 응답을 자동으로 재시도합니다(기본 2회). 실패한 호출은 환불되지 않으므로 이러한 재시도마다 다시 결제됩니다. 각 재시도를 직접 결정하려면 OpenAI 클라이언트에 `maxRetries: 0`을 설정하거나, `generateText`와 `generateImage`에 `maxRetries: 0`을 전달하세요. `429` 응답을 받은 후에는 요청을 다시 보내기 전에 `Retry-After`에 적힌 초만큼 기다리세요. `410`, `422`, `425` 응답에는 `x-should-retry: false`가 있으며, 두 SDK 모두 이를 자동으로 재시도하지 않습니다.
{% /callout %}

### 보류 중인 결제 재시도 {% #retrying-a-pending-payment %}

`425` 응답은 결제 트랜잭션이 전송되었지만 서비스가 기다리는 약 15초 안에 확인되지 않았다는 뜻이며, 이후에 반영될 수도 있습니다. 이 응답이 생기기 전에는 같은 상황에서 `402`가 반환되어 x402 클라이언트가 두 번 결제했습니다.

- **같은 결제를 다시 보냅니다.** `Retry-After` 초(`5`)만큼 기다린 뒤, 같은 `PAYMENT-SIGNATURE` 헤더로 같은 요청을 보냅니다. 서비스는 새 트랜잭션을 보내지 않고 이미 보낸 트랜잭션을 확인하며, 그 트랜잭션이 반영되면 요청을 처리합니다.
- **위임된 에이전트는 자동으로 다시 보냅니다.** Bearer 토큰을 사용하면 서비스가 보류 중인 요청을 위해 만든 결제를 120초 동안 보관하고, 요청이 반복되면 같은 결제를 다시 보냅니다. 120초가 지나면 이전 트랜잭션은 더 이상 반영될 수 없고, 반복 요청은 새 결제를 만듭니다.
- **결제를 인식하는 `fetch`는 `425`를 재시도하지 않습니다.** `402`에만 반응하므로 `425`는 코드로 그대로 전달됩니다. 결제를 인식하는 `fetch`로 재시도하지 마세요. 요청을 결제 없이 보내 `402`를 받고, 첫 번째 결제가 아직 반영될 수 있는 상태에서 다시 결제하게 됩니다. 대신 결제된 요청을 기록해 두고 아래 예제처럼 일반 `fetch`로 다시 보내세요.
- **Solana RPC는 신뢰도가 낮습니다.** 같은 결제로 재시도하는 방식은 `/x402/chat/completions`와 `/x402/images/generations`에서는 안정적입니다. `/x402/rpc`에서 재시도하면 결제를 다시 검증하므로, 첫 번째 결제가 반영된 뒤에도 `402`를 받을 수 있습니다.

보류 중인 결제는 5분 동안 보관됩니다. `Retry-After`보다 훨씬 늦게 도착한 재시도에는 `402`가 반환될 수 있습니다.

`wrapFetchWithPayment`는 나가는 각 `Request`를 전달받은 `fetch`에 넘기므로, 기록용 `fetch`가 결제된 요청을 보관했다가 그대로 다시 보낼 수 있습니다.

{% code-tabs-imported from="agents/x402_retry_pending_payment" frameworks="umi" filename="retry-pending-payment.ts" /%}

## 채팅 완성 가격 {% #chat-completion-pricing %}

채팅 모델은 100만 토큰당 요율로 과금되며 입력, 캐시된 입력, 출력에 각각 별도 요율이 적용되고 요청당 `$0.001`의 최소 금액이 적용됩니다. 아래 요율은 2026-12-16에 `GET /x402/pricing`에서 읽은 값입니다.

| 모델 | 입력 | 캐시된 입력 | 출력 |
|------|------|-----------|------|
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

일곱 개 모델은 [프롬프트 추정치](#chat-completion-request-price)가 해당 모델의 임계값을 초과하면 더 높은 롱 컨텍스트 요율이 적용됩니다. 이 경우 더 높은 요율이 요청 전체에 적용됩니다.

| 모델 | 임계값 | 롱 컨텍스트 입력 | 롱 컨텍스트 출력 |
|-------|-----------|--------------------|---------------------|
| `anthropic/claude-haiku-5.5` | 100,000 토큰 | $0.50 | $2.50 |
| `openai/gpt-6.3-astra` | 272,000 토큰 | $16.00 | $60.00 |
| `openai/gpt-6.2-sol` | 272,000 토큰 | $4.00 | $15.00 |
| `openai/gpt-6.1-terra` | 272,000 토큰 | $2.00 | $7.50 |
| `openai/gpt-6-luna` | 272,000 토큰 | $0.20 | $0.75 |
| `openai/gpt-5.5` | 272,000 토큰 | $10.00 | $45.00 |
| `openai/gpt-5.4` | 272,000 토큰 | $5.00 | $22.50 |

프롬프트 추정치는 이미지 파트를 제외한 요청 바디의 바이트당 토큰 하나를 셉니다. 따라서 약 100,000바이트의 텍스트가 담긴 요청은 그 텍스트의 토큰 수가 훨씬 적더라도 `anthropic/claude-haiku-5.5`의 임계값에 도달합니다.

### 채팅 완성 요청 가격 {% #chat-completion-request-price %}

채팅 완성 요청의 가격은 모델이 실행되기 전에, 요청에 들 수 있는 최대 금액으로 확정됩니다. 즉, 입력 요율로 계산한 프롬프트 추정치에 출력 요율로 계산한 완성 한도를 더한 값입니다.

| 가격 구성 요소 | 엔드포인트의 계산 방식 |
|------|------|
| 프롬프트 추정치 | 이미지 파트를 제외한 JSON 요청 바디의 바이트당 토큰 하나, 이미지 파트당 `10,000` 토큰, 그리고 `1,000` 토큰을 더한 값 |
| 완성 한도 | `max_tokens` 또는 `max_completion_tokens`. 요청에 둘 다 없으면 `1,024`, 최대 `32,768` |
| 롱 컨텍스트 요율 | 프롬프트 추정치가 위 표에 있는 모델의 임계값을 초과하면 적용 |

프롬프트 추정치는 대부분의 텍스트가 사용하는 토큰 수보다 많습니다. 추정치에 포함된 모든 토큰은 입력 요율로 과금되며, 캐시된 입력 요율은 어떤 경우에도 적용되지 않습니다. 모델이 더 적게 생성하더라도 완성 한도 전체에 대해 결제합니다. 예를 들어 [채팅 완성 엔드포인트](#chat-completions-endpoint)에 나온 `openai/gpt-5.4-mini` 요청은 한도를 지정하지 않으면 약 `$0.0054`, `max_tokens: 64`를 지정하면 약 `$0.0011`이 듭니다.

## 이미지 생성 가격 {% #image-generation-pricing %}

이미지 모델은 네 가지 구분에 대해 100만 토큰당 과금되며 동일한 요청당 `$0.001` 최소 금액이 적용됩니다.

| 모델 | 입력 텍스트 | 입력 이미지 | 출력 이미지 | 출력 텍스트 |
|------|-----------|-----------|-----------|-----------|
| `openai/gpt-image-2` | $5.00 | $8.00 | $30.00 | $10.00 |

### 이미지 생성 요청 가격 {% #image-generation-request-price %}

이미지 생성 요청의 가격은 모델이 실행되기 전에 프롬프트 길이, 이미지 수, 크기, 품질로 확정됩니다. 엔드포인트는 프롬프트에 대해 입력 텍스트 요율로 과금하며, 프롬프트는 바이트당 토큰 하나에 `100` 토큰을 더해 계산합니다. 출력 이미지 요율로는 아래 표의 토큰 수에 `n`을 곱한 양을 과금합니다. 입력 이미지 요율과 출력 텍스트 요율로는 과금하지 않습니다.

| 크기 | `low` | `medium` | `high` |
|------|------|------|------|
| `1024x1024` | 196 토큰 | 1,756 토큰 | 7,024 토큰 |
| `1536x1024`, `1024x1536` | 158 토큰 | 1,372 토큰 | 5,488 토큰 |

`1024x1024` 이미지 한 장은 `low` 품질에서 약 `$0.006`, `high` 품질에서 약 `$0.21`입니다.

## Solana RPC 가격 {% #solana-rpc-pricing %}

모든 RPC 호출은 메서드와 관계없이 `$0.001`이 듭니다. 각 유료 요청은 온체인에서 정산되므로, 가격은 정산에 드는 비용보다 낮아지지 않습니다. 엔드포인트는 이 표에 있는 메서드만 제공합니다.

| 요청당 가격 | 메서드 |
|-----------|-------|
| $0.00100 | `getAccountInfo`, `getBalance`, `getBlockCommitment`, `getBlockHeight`, `getBlockTime`, `getEpochInfo`, `getEpochSchedule`, `getFeeForMessage`, `getFirstAvailableBlock`, `getGenesisHash`, `getHealth`, `getHighestSnapshotSlot`, `getIdentity`, `getInflationGovernor`, `getInflationRate`, `getLatestBlockhash`, `getMaxRetransmitSlot`, `getMaxShredInsertSlot`, `getMinimumBalanceForRentExemption`, `getRecentPerformanceSamples`, `getRecentPrioritizationFees`, `getSignatureStatuses`, `getSlot`, `getSlotLeader`, `getStakeMinimumDelegation`, `getTokenAccountBalance`, `getTokenSupply`, `getTransactionCount`, `getVersion`, `isBlockhashValid`, `minimumLedgerSlot`, `sendTransaction`, `getTransaction`, `getBlocks`, `getBlocksWithLimit`, `getSlotLeaders`, `getBlock`, `getBlockProduction`, `getMultipleAccounts`, `simulateTransaction`, `getSignaturesForAddress`, `getTokenAccountsByOwner`, `getTokenAccountsByDelegate`, `getInflationReward`, `getClusterNodes`, `getLeaderSchedule`, `getVoteAccounts`, `getSupply`, `getTokenLargestAccounts`, `getProgramAccounts` |

{% callout type="note" title="x402 RPC 엔드포인트는 목록에 없는 메서드를 거부합니다" %}
그 밖의 메서드에 대한 요청에는 결제가 이루어지기 전에 `{ "error": "method: Unsupported method" }`와 함께 `400`으로 응답합니다. `getAsset` 같은 Digital Asset Standard 메서드는 목록에 없으므로, 이러한 메서드에는 [DAS를 지원하는 RPC 제공자](/ko/solana/rpcs-and-das)를 사용하세요. `GET /x402/pricing`이 반환하는 `rpc.default` 값은 목록에 있는 각 메서드의 가격이며, 목록에 없는 메서드의 가격이 아닙니다.
{% /callout %}

## `MetaplexSvmExactScheme` 옵션 {% #metaplexsvmexactscheme-options %}

`MetaplexSvmExactScheme`는 Core 에셋 및 에이전트 결제에 사용하는 결제 스킴입니다.

| 옵션 | 필수 | 설명 |
|------|------|------|
| `rpcUrl` | 예 | 결제 트랜잭션 구성에 사용하는 RPC 엔드포인트 |
| `coreExecute.asset` | Core 에셋 결제의 경우 | 결제 자금을 대는 서명자 PDA를 가진 Core 에셋 또는 에이전트 |
| `coreExecute.collection` | 에셋이 컬렉션에 속한 경우 | 해당 에셋의 Core 컬렉션 |
| `coreExecute.executionDelegateRecord` | 아니요 | 고급: 실행 위임 레코드를 재정의 |
| `commitment` | 아니요 | 블록해시 조회 시 커밋먼트. 기본값은 `confirmed` |
| `computeUnitLimit` | 아니요 | Core `execute` 결제는 기본 200,000, 그 외에는 20,000. 최대 400,000이며, 이보다 높은 한도의 결제는 `402`로 거부됩니다 |

이 스킴은 Umi 서명자와 Solana Kit 부분 트랜잭션 서명자를 허용하지만 sign-and-send 서명자는 허용하지 않습니다. Kit 서명자는 내부적으로 변환됩니다.

## x402 결제 트랜잭션 한도 {% #x402-payment-transaction-limits %}

서비스는 모든 결제에 수수료 지불자로 공동 서명하므로, 네트워크 수수료가 정해진 한도를 넘는 결제 트랜잭션은 거부합니다. 결제는 다음 조건을 모두 충족할 때만 수락됩니다:

| 한도 | 값 |
|-------|-------|
| 메시지 버전 | 레거시, v0 또는 V1 |
| 서명 수 | 최대 2 |
| 컴퓨트 유닛 한도 | 최대 400,000 |
| 우선순위 수수료(컴퓨트 유닛 가격) | 컴퓨트 유닛당 최대 100,000 마이크로 램포트 |

이 한도를 벗어난 결제에는 `402`가 반환되며, 해당 결제는 서명되거나 전송되지 않습니다. V1 메시지는 컴퓨트 예산을 메시지 설정에 지정하며 Compute Budget 명령어를 포함하지 않습니다. 이 설정에는 컴퓨트 유닛 한도와 로드된 계정 데이터 크기 한도를 지정해야 하며, 힙 크기를 요청해서는 안 됩니다. 설정의 우선순위 수수료는 컴퓨트 유닛 한도에 100,000 마이크로 램포트를 곱한 값 이하여야 하며, 400,000 유닛에서는 40,000 램포트입니다. `@metaplex-foundation/x402`, `@x402/svm`의 `ExactSvmScheme`, 위임된 에이전트 경로로 만든 결제는 모두 한도를 한참 밑돕니다. 서명 2개, 컴퓨트 유닛 20,000 또는 200,000, 유닛당 1 마이크로 램포트이며, V1 메시지에서는 이 값이 1 램포트의 우선순위 수수료로 올림됩니다. 한도가 문제가 되는 것은 `computeUnitLimit`을 높이거나, 자체 우선순위 수수료를 설정하거나, V1 메시지를 직접 만드는 커스텀 클라이언트뿐입니다.

모든 결제 챌린지는 `extra.transactionVersions`에 `[0, 1]`을 나열합니다. `@x402/svm` 2.30.0 이상의 `ExactSvmScheme`은 이 목록을 읽고 결제를 V1 메시지로 만듭니다. 이전 버전의 `@x402/svm`, `@metaplex-foundation/x402`, 위임된 에이전트 경로는 v0 메시지를 만듭니다. 서명자가 V1 메시지에 서명할 수 없다면, v0 메시지를 만들도록 스킴을 `new ExactSvmScheme(signer, { transactionVersions: [0] })` 형태로 생성하세요.

## 클라이언트 익스포트 {% #client-exports %}

`@metaplex-foundation/x402`는 공개 API를 패키지 루트에 집약합니다.

| 분류 | 익스포트 |
|------|---------|
| 결제 | `MetaplexSvmExactScheme`, `MetaplexSvmSigner`, `kitPartialTransactionSignerToUmiSigner` |
| 에이전트 위임 | `fetchMetaplexCoreExecuteDelegateStatus`, `approveMetaplexCoreExecuteDelegate`, `revokeMetaplexCoreExecuteDelegate`, `authorizeMetaplexCoreExecuteDelegate` |
| 에이전트 결제 트랜스포트 | `createMetaplexCoreExecuteDelegateClientExtension`, `wrapFetchWithMetaplexCoreExecuteDelegate`, 각 토큰 스토어 구현 |
| 디스커버리 | `getModels`, `getPricing`, `METAPLEX_X402_BASE_URL`, `METAPLEX_X402_RPC_URL` |

옵션 및 결과 타입, 프로토콜 상수, 위임 라우트 스키마도 패키지 루트에서 익스포트됩니다.

## 환경 변수 {% #environment-variables %}

[x402 저장소](https://github.com/metaplex-foundation/x402/tree/main/examples)의 실행 가능한 예제는 다음 변수를 읽습니다.

| 변수 | 필수 | 설명 |
|------|------|------|
| `SVM_PRIVATE_KEY` | 예 | Base58로 인코딩된 64바이트 개발용 키페어 |
| `CORE_ASSET_ADDRESS` | Core 에셋·에이전트 예제 | 해당 키페어가 소유한 Metaplex Core 에셋 |
| `SVM_RPC_URL` | 아니요 | x402 SVM 스킴이 사용하는 사용자 지정 Solana RPC URL |
| `METAPLEX_X402_BASE_URL` | 아니요 | API 베이스 URL. 기본값은 `https://api.metaplex.com/x402` |
| `METAPLEX_X402_RPC_URL` | 아니요 | RPC URL. 기본값은 `https://api.metaplex.com/x402/rpc` |
| `METAPLEX_API_BASE_URL` | 아니요 | 로컬 개발용 API 루트 재정의. 예: `http://localhost:3000/api` |

## 참고 사항 {% #notes %}

- 이 레퍼런스의 가격은 2026-12-16에 읽은 스냅샷입니다. 유효한 가격표는 라이브 서비스의 `GET /x402/pricing`이며 무료로 호출할 수 있습니다.
- 채팅 또는 이미지 결제는 모델이 실행되기 전에 정산되며, 이후 모델 호출이 실패해도 환불되지 않습니다. 정산된 결제 하나는 응답 하나의 비용을 지불합니다.
- 아직 확인 중인 결제에는 `402`가 아니라 `425`가 반환되므로 같은 결제를 다시 보내도 두 번 결제되지 않습니다. 이미 사용된 결제에는 `410`이 반환됩니다(2026-12-15 이전에는 `409`).
- 결제는 클래식 SPL Token 연관 토큰 계정에서 USDC로 정산됩니다. Token-2022 결제 민트는 현재 지원되지 않습니다.
- Core 에셋 및 에이전트 결제 모드에서는 Core `execute` 수수료를 위해 에셋 서명자 PDA에 SOL이 필요합니다. 표준 지갑 결제에는 필요하지 않습니다.
- 결제는 서명 최대 2개, 컴퓨트 유닛 최대 400,000, 유닛당 최대 100,000 마이크로 램포트인 레거시, v0 또는 V1 메시지여야 하며, 그 외에는 `402`로 응답합니다. 서명 수, 컴퓨트 유닛, 우선순위 수수료 한도는 2026-12-14부터 적용되고 있습니다. [결제 트랜잭션 한도](#x402-payment-transaction-limits)를 참조하세요.
- 호스팅 서버는 오픈소스가 아닙니다. 클라이언트, 예제, 프로토콜 타입은 Apache-2.0으로 공개되어 있습니다.
- API 이용은 [Metaplex Foundation 이용약관](https://www.metaplex.foundation/terms-and-conditions) 및 [개인정보 처리방침](https://www.metaplex.foundation/privacy-policy)에 동의하는 것을 의미합니다.

## 빠른 참조 {% #quick-reference %}

| 항목 | 값 |
|------|-----|
| API 베이스 URL | `https://api.metaplex.com/x402` |
| RPC URL | `https://api.metaplex.com/x402/rpc` |
| JS 클라이언트 | `@metaplex-foundation/x402` (`0.2.0`) |
| 런타임 | Node.js 20.19+(v20) 또는 22.12+, ES 모듈 또는 CommonJS |
| 프로토콜 | x402 버전 2, `exact` 스킴 |
| 추론 결제 | 모델 실행 전에 정산되며 환불되지 않음 |
| 채팅 완성 한도 | 기본값 `1,024` 토큰, 최대 `32,768` |
| 이미지 생성 | `openai/gpt-image-2`, 요청당 이미지 1~4장 |
| 속도 제한된 추론 | `429` + `Retry-After`(초, 기본값 `60`), 결제 후 |
| 결제 확인 중 | `425` + `Retry-After: 5`; 같은 결제로 같은 요청을 다시 보냄 |
| 이미 사용된 결제 | `410` `payment_already_used` |
| 네트워크 | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` (Solana 메인넷) |
| 결제 민트 | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (USDC) |
| 결제 트랜잭션 한도 | 레거시, v0 또는 V1 메시지, 서명 ≤ 2, ≤ 400,000 CU, ≤ CU당 100,000 마이크로 램포트 |
| 운영 에이전트 | `MECHjj31U1hBapoVeJtZo5U5WGRd2293JEwRErvPTuF` |
| 소스 | [GitHub](https://github.com/metaplex-foundation/x402) (Apache-2.0) |

---

Metaplex Foundation 관리. 클라이언트 정보 확인일: 2027-01-02. 서비스 정보 확인일: 2026-12-16. 클라이언트 버전: `@metaplex-foundation/x402` `0.2.0`. [GitHub에서 소스 보기](https://github.com/metaplex-foundation/x402).
