---
title: 런칭 등록
metaTitle: Metaplex API - 런칭 등록 | REST API | Metaplex
description: 온체인 트랜잭션이 확인된 후 Genesis 런칭을 등록합니다. 온체인 상태를 검증하고 런칭 목록을 생성합니다.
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

[런칭 생성](/ko/api/create-launch)의 온체인 트랜잭션이 확인된 후 Genesis 런칭을 등록합니다. 이 엔드포인트는 온체인 상태를 검증하고, 런칭 목록을 생성하며, 런칭 페이지 URL을 반환합니다. {% .lead %}

{% callout type="warning" title="SDK 사용을 권장합니다" %}
대부분의 통합자는 SDK의 [`createAndRegisterLaunch`](/ko/smart-contracts/genesis/sdk/api-client)를 사용해야 합니다. 이 함수는 트랜잭션 생성, 서명, 전송, 런칭 등록을 한 번의 호출로 처리합니다. 이 엔드포인트는 SDK 없이 직접 HTTP 접근이 필요한 경우에만 사용하세요.
{% /callout %}

## 엔드포인트

```
POST /v1/launches/register
```

## 요청 본문

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `genesisAccount` | `string` | 예 | Genesis 계정 공개 키 (런칭 생성 응답에서 제공) |
| `network` | `string` | 아니오 | `'solana-mainnet'` (기본값) 또는 `'solana-devnet'` |
| `launch` | `object` | 예 | 런칭 생성에서 사용한 것과 동일한 런칭 구성 |
| `twitterVerificationToken` | `string` | 아니오 | [Twitter 인증](/ko/api/verify-twitter)에서 받은 토큰. 제공하면 토큰의 사용자 이름이 `launch.externalLinks.twitter`와 일치할 때 런칭의 Twitter 링크가 인증됨으로 표시됩니다. |
| `creatorWallet` | `string` | 아니오 | 런칭의 생성자로 기록되는 지갑. 생략하면 Genesis 계정 권한자가 기록됩니다. [에이전트 런칭](/ko/api/create-launch#agent-launches)에서는 `agent` 애셋을 소유한 지갑이어야 하며, 생성자로 기록되는 것은 에이전트의 지갑입니다. [로그인한 세션에서 생성된 런칭](#launches-created-from-a-signed-in-session)에서는 필수이며 해당 사용자의 지갑 중 하나여야 합니다. 그 외에는 런칭 대상 사용자 등 어떤 지갑이든 허용됩니다. |
| `agent` | `object` | 아니오 | 기존 에이전트 런칭의 대상 [에이전트](/ko/agents)의 `{ mint }`. 이미 온체인에 존재하는 에이전트 런칭을 등록할 때만 보내세요. [런칭 생성](/ko/api/create-launch#agent-launches)은 더 이상 `agent`를 받지 않습니다 |

`launch` 객체는 런칭 생성 엔드포인트로 전송한 것과 일치해야 API가 온체인 상태가 예상된 구성과 일치하는지 확인할 수 있습니다. 동일한 [런칭 유형](/ko/api/create-launch#launch-types), [할당 규칙](/ko/api/create-launch#allocation-types), [클레임 스케줄 시작 조건과 클리프 조건](/ko/api/create-launch#claim-schedule-start-and-cliff-conditions), [기존 토큰](/ko/api/create-launch#existing-tokens) 규칙이 적용되며, 계정에서 활성화되지 않은 기능(기존 토큰, 사용자 지정 공급량, Raydium CLMM 풀, 또는 [Launch Pool 및 프리세일의 창작자 보상](/ko/api/create-launch#creator-rewards-on-launch-pool-and-presale))에 대한 `403` 응답도 포함됩니다. 최상위 `network` 필드는 검증할 Solana 클러스터를 결정하며, `launch` 내의 `network`도 이와 일치해야 합니다.

### 로그인한 세션에서 생성된 런칭 {% #launches-created-from-a-signed-in-session %}

`derivedSignerPublicKey`와 로그인한 [metaplex.com](https://www.metaplex.com) 세션의 `nonce`로 생성된 런칭은 같은 사용자의 세션에서만 등록할 수 있습니다. [런칭 생성](/ko/api/create-launch)이 Genesis 계정이 아직 온체인에 없는 상태에서 로그인한 세션으로부터 `nonce`를 받으면, API는 그 nonce를 해당 사용자에게 연결해 기록합니다. 이후 런칭 등록은 호출이 그 사용자의 세션에서 온 것이고 `creatorWallet`이 그 사용자의 지갑 중 하나가 아니면 해당 런칭을 `403`으로 거부합니다. 세션 `nonce`를 보내지 않는 직접 API 연동은 영향을 받지 않으며 어떤 생성자 지갑으로든 등록할 수 있습니다.

## 요청 예시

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

## 성공 응답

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

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `boolean` | 성공 시 `true` |
| `existing` | `boolean?` | 런칭이 이미 등록된 경우 `true` (멱등성) |
| `launch.id` | `string` | 고유 런칭 ID |
| `launch.link` | `string` | 공개 런칭 페이지 URL |
| `token.id` | `string` | 고유 토큰 ID |
| `token.mintAddress` | `string` | 토큰 민트 공개 키 |

{% callout type="note" %}
런칭이 이미 등록된 경우, 엔드포인트는 중복 생성 대신 `existing: true`와 함께 기존 레코드를 반환합니다.
{% /callout %}

{% callout type="note" %}
메인넷 런칭은 등록 후 [metaplex.com](https://www.metaplex.com)에 표시됩니다. 반환되는 `launch.link`는 공개 런칭 페이지를 가리킵니다.
{% /callout %}

## 오류 응답

```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [...]
}
```

## 오류 코드

| 코드 | 설명 |
|------|-------------|
| `400` | 잘못된 입력(`Invalid input data`, `details` 포함), JSON이 아닌 본문(`Invalid JSON body`), 온체인 상태 불일치, 또는 Genesis 계정을 찾을 수 없음 |
| `400` | 체인과 일치하지 않는 [기존 토큰](/ko/api/create-launch#existing-tokens). 메시지가 불일치 항목을 알려줍니다. 예: `Only tokens whose metadata lists the type "Fungible" can be launched, and this token's metadata lists the type "NonFungible". Choose a different mint.` 또는 `Supply … does not match the token's on-chain supply ….` |
| `400` | 체인이 읽기를 거부했습니다: SOL 부족(`code: "INSUFFICIENT_SOL"`), 프로그램 오류(`programError: { programId, errorName }` 포함), 시뮬레이션 실패, 존재하지 않는 계정 또는 잘못된 유형의 계정(`The account at the provided address [...] is not of the expected type [...]`) |
| `422` | `launch.network does not match the requested network`: 최상위 `network`와 `launch.network`가 서로 다릅니다. |
| `403` | 크리에이터 지갑을 런치와 연결할 수 없습니다. 메시지는 `Sign in as the creator of this launch to register it`, `creatorWallet is required for this genesis account`, `creatorWallet is not a wallet of this launch's creator` 중 하나입니다. |
| `403` | 런치가 계정에서 활성화되지 않은 기능(기존 토큰, 사용자 지정 공급량, Raydium CLMM 풀, 또는 [Launch Pool 및 프리세일의 창작자 보상](/ko/api/create-launch#creator-rewards-on-launch-pool-and-presale))을 사용하거나, 에이전트가 연결된 지갑의 소유가 아닙니다. [런치 생성 오류 코드](/ko/api/create-launch#error-codes)를 참조하세요. |
| `500` | `Failed to register launch`: 예상하지 못한 오류(위 경우에 해당하지 않는 오류). 내부 오류는 서버에 기록되며 반환되지 않습니다. |

{% callout type="note" %}
2026년 12월 이전에는 예상하지 못한 오류가 내부 오류 텍스트와 함께 `400`으로 응답했습니다. 이제는 `Failed to register launch`와 함께 `500`으로 응답합니다.
{% /callout %}

## 유효성 검사

등록 엔드포인트는 광범위한 온체인 유효성 검사를 수행합니다:

- Genesis V2 계정을 가져와 존재 여부를 확인합니다
- 모든 버킷 계정이 예상된 할당과 일치하는지 검증합니다
- 토큰 메타데이터(이름, 심볼, 이미지)가 입력과 일치하는지 확인합니다
- 민트 속성(공급량, 소수점 자릿수, 권한)을 검사합니다

## 권장: SDK 사용

이 엔드포인트를 직접 호출하는 대신, 트랜잭션 생성, 서명, 전송, 등록의 전체 흐름을 한 번의 호출로 처리하는 [`createAndRegisterLaunch`](/ko/smart-contracts/genesis/sdk/api-client)를 사용하세요:

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

전체 SDK 문서와 세 가지 통합 모드에 대한 자세한 내용은 [API 클라이언트](/ko/smart-contracts/genesis/sdk/api-client)를 참조하세요.
