---
title: Metaplex x402 결제 모드
metaTitle: Metaplex x402 결제 모드 - 지갑, Core 에셋, 위임 에이전트 | Metaplex
description: Metaplex x402의 세 가지 결제 모드(표준 Solana 지갑, Core 에셋 또는 에이전트의 직접 결제, 요청마다 서명하지 않고 결제하는 위임 에이전트)를 설정합니다. 위임 승인, 취소, 일반적인 오류를 함께 다룹니다.
keywords:
  - x402 payment modes
  - delegated agent payments
  - Core asset payments
  - execution delegation
  - x402 client setup
  - agent wallet USDC
about:
  - Metaplex x402
  - Agent Commerce
  - Solana
  - Metaplex
proficiencyLevel: Intermediate
programmingLanguage:
  - TypeScript
created: '09-08-2026'
updated: '01-02-2027'
howToTools:
  - "@metaplex-foundation/x402"
  - Node.js 20.19+ (v20) or 22.12+
  - USDC를 보유한 Solana 지갑, Core 에셋 또는 등록된 에이전트
howToSteps:
  - x402 클라이언트와 선택한 Solana 툴킷용 피어 패키지를 설치합니다.
  - 결제 계정에 USDC를 입금하고, Core 에셋 및 에이전트 모드에서는 서명자 PDA에 SOL도 준비합니다.
  - 선택한 모드에 맞는 결제 스킴을 등록해 결제 지원 fetch를 구성합니다.
  - 위임 에이전트의 경우 approveMetaplexCoreExecuteDelegate로 온체인 실행 위임을 한 번 승인합니다.
  - 결제 지원 fetch를 원하는 HTTP 클라이언트에 전달해 유료 요청을 실행합니다.
faqs:
  - q: Metaplex x402에서 어떤 결제 모드를 사용해야 하나요?
    a: 앱이 자기 자신으로서 결제할 때는 표준 지갑을, 소유자 감독하에 에셋이 자체 예산을 갖게 하려면 Core 에셋 또는 에이전트 직접 결제를, 자율 에이전트가 사람의 서명 없이 요청마다 결제해야 한다면 위임 에이전트를 사용하세요.
  - q: Metaplex x402 요청을 결제하려면 SOL이 필요한가요?
    a: Core 에셋 및 에이전트 결제 모드에서만 필요하며, 이 경우 Core execute 트랜잭션 수수료를 충당하기 위해 에셋 서명자 PDA에 SOL이 필요합니다. 표준 지갑 결제에는 SOL이 필요 없으며 결제 트랜잭션의 네트워크 수수료는 서비스의 수수료 지불자가 부담합니다.
  - q: 위임 에이전트의 인증 토큰은 얼마나 유지되나요?
    a: 인가 JWT는 24시간 후 만료됩니다. 만료된 토큰은 폐기되고 자동으로 교체되며, 교체에는 메시지 서명만 필요하고 온체인 위임 승인을 다시 할 필요는 없습니다.
  - q: 리액티브 확장과 프로액티브 fetch 래퍼를 함께 쓸 수 있나요?
    a: 아니요. 둘은 대체 관계이며 함께 구성하면 흐름이 깨집니다. 이미 x402Client를 운영 중이거나 직접 결제 폴백을 선택적으로 사용하려면 리액티브 클라이언트 확장을, Metaplex 엔드포인트만 대상으로 가장 단순하게 연결하려면 프로액티브 fetch 래퍼를 사용하세요.
  - q: 위임 에이전트의 결제를 중단하려면 어떻게 하나요?
    a: 승인할 때 사용한 것과 동일한 서명자, 에셋, RPC 옵션으로 revokeMetaplexCoreExecuteDelegate를 호출하세요. 위임은 온체인 승인이므로 취소는 온체인에서 적용되며, 서버는 더 이상 에이전트의 지갑에서 결제를 구성할 수 없습니다.
  - q: Token-2022 USDC나 다른 스테이블코인으로 결제할 수 있나요?
    a: 아니요. 결제 출처는 항상 클래식 SPL Token 연관 토큰 계정이며 Token-2022 결제 민트는 현재 지원되지 않습니다.
---

Metaplex x402는 세 가지 결제 모드 — 표준 Solana 지갑, [Core 에셋](/ko/smart-contracts/core) 또는 [에이전트](/ko/agents/what-is-an-agent)의 직접 결제, 요청마다 서명하지 않고 결제하는 위임 에이전트 — 를 지원합니다. 모든 모드가 만들어내는 결과물은 동일합니다. 이미 사용 중인 HTTP 클라이언트에 그대로 전달할 수 있는 결제 지원 `fetch`입니다. {% .lead %}

## 요약 {% #summary %}

결제 모드를 고른다는 것은 어떤 계정의 USDC로 요청을 결제하고 그 소유자가 얼마나 자주 서명할지를 정하는 일입니다. 앞의 두 모드는 등록하는 결제 스킴만 다르지만, 위임된 에이전트는 인증 토큰 저장소와 클라이언트 확장 또는 fetch 래퍼 중 하나가 추가로 필요합니다. `fetchWithPayment`가 준비되고 나면 그 이후의 요청 코드는 세 모드 모두 동일합니다.

- **표준 지갑** — `ExactSvmScheme`를 사용하는 순정 x402. 소유자가 결제마다 서명하며 SOL은 필요하지 않습니다
- **Core 에셋 또는 에이전트(직접)** — `coreExecute` 타깃을 지정한 `MetaplexSvmExactScheme`. 자금은 에셋의 서명자 PDA에서 나오지만 소유자는 여전히 결제마다 서명합니다
- **위임 에이전트(즉시)** — 일회성 온체인 승인으로 Mech가 에이전트의 지갑에서 결제를 승인할 수 있게 되며, 클라이언트는 메시지 서명으로 인증합니다
- **언제든 취소 가능** — 위임은 온체인 승인이므로, 취소하면 정책이 아니라 온체인에서 결제가 중단됩니다

{% callout type="note" title="이 가이드에서 만들 것" %}
이 가이드를 마치면 각 요청의 결제를 투명하게 처리하는 `fetchWithPayment` 함수를, 지출시키려는 계정에 연결된 상태로 갖게 됩니다. 이 페이지의 모든 레시피가 바로 그 함수를 만들어냅니다.
{% /callout %}

## 사전 요구 사항 {% #prerequisites %}

Metaplex x402에는 자금이 있는 Solana 계정과 결제 트랜잭션을 구성할 수 있는 서명자가 필요합니다.

- Node.js 20.19+(v20) 또는 22.12+. 패키지는 일반 `node`에서 `import`와 `require()` 어느 쪽으로도 불러올 수 있습니다
- 클라이언트의 peer dependency인 `@solana/kit` 8 이상과 `@metaplex-foundation/umi` 1.6 이상의 1.x 릴리스
- Solana 서명자 — [Solana Kit](https://github.com/anza-xyz/kit) 키페어 서명자 또는 [Umi](/ko/dev-tools/umi) 서명자
- 결제 계정의 클래식 SPL Token 연관 토큰 계정에 있는 USDC
- Core 에셋 및 에이전트 모드의 경우 해당 서명자가 소유한 Core 에셋과 그 서명자 PDA의 SOL
- 위임 에이전트 모드의 경우 [등록된 에이전트 신원](/ko/agents/register-agent) — [새 에이전트를 민팅](/ko/agents/mint-agent)하거나 기존 Core 에셋을 등록하세요

{% callout type="warning" title="브라우저 코드에 개인 키를 넣지 마세요" %}
아래 예제는 개발용 키페어를 환경 변수에서 읽습니다. 브라우저에서는 지갑 어댑터 서명자를 사용하세요 — 클라이언트로 전송된 개인 키는 이미 공개된 개인 키입니다.
{% /callout %}

## 빠른 시작 {% #quick-start %}

클라이언트를 설치하고 결제 계정에 자금을 넣은 다음, 선택한 모드의 스킴을 등록합니다.

```sh {% title="클라이언트 및 피어 패키지 설치" %}
pnpm add @metaplex-foundation/x402 \
  @metaplex-foundation/umi \
  @solana/kit \
  @x402/core \
  @x402/extensions \
  @x402/fetch \
  @x402/svm
```

그런 다음 사용할 클라이언트를 추가합니다.

| 클라이언트 | 설치 |
|----------|------|
| OpenAI SDK | `pnpm add openai` |
| Vercel AI SDK | `pnpm add ai @ai-sdk/openai-compatible` |
| Solana web3.js | `pnpm add @solana/web3.js@1` |

web3.js는 1.x를 설치하세요. 클라이언트가 사용하는 Umi 패키지에는 `@solana/web3.js` 1.99 이상의 1.x 릴리스가 필요하지만, 버전 없이 `pnpm add @solana/web3.js`를 실행하면 3.x가 설치됩니다.

각 모드로 이동: [표준 지갑](#pay-with-a-standard-solana-wallet) · [Core 에셋 또는 에이전트](#pay-directly-with-a-core-asset-or-agent) · [위임 에이전트](#pay-instantly-with-a-delegated-agent).

## 결제 모드별 자금 요건 {% #funding-requirements-by-payment-mode %}

각 모드는 서로 다른 계정에서 USDC를 인출하며, SOL이 필요한 것은 Core `execute` 모드뿐입니다.

| 결제 모드 | USDC 출처 | SOL 요건 |
|----------|----------|---------|
| 표준 지갑 | 해당 지갑의 USDC 토큰 계정 | 불필요 — 네트워크 수수료는 서비스의 수수료 지불자가 부담 |
| Core 에셋 또는 에이전트(직접·위임) | 에셋 서명자 PDA의 USDC 토큰 계정 | Core `execute` 수수료를 위해 서명자 PDA에 필요 |

결제 출처는 항상 클래식 SPL Token 연관 토큰 계정입니다. Token-2022 결제 민트는 현재 지원되지 않습니다.

## 표준 Solana 지갑으로 결제하기 {% #pay-with-a-standard-solana-wallet %}

직접 관리하는 지갑에서 결제하려면 `@x402/svm`의 `ExactSvmScheme`를 등록하세요. 이는 순정 x402이며, Metaplex 클라이언트가 더하는 것은 엔드포인트 상수와 디스커버리 헬퍼뿐입니다.

```ts {% title="표준 지갑 결제" %}
import { createKeyPairSignerFromBytes, getBase58Encoder } from '@solana/kit';
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
import { ExactSvmScheme } from '@x402/svm/exact/client';

const svmSigner = await createKeyPairSignerFromBytes(
  getBase58Encoder().encode(process.env.SVM_PRIVATE_KEY!),
);

const paymentClient = new x402Client();
paymentClient.register('solana:*', new ExactSvmScheme(svmSigner));

const fetchWithPayment = wrapFetchWithPayment(fetch, paymentClient);
```

모든 Metaplex x402 결제 챌린지는 허용되는 메시지 버전으로 Solana V1을 나열합니다. `@x402/svm` 2.30.0 이상의 `ExactSvmScheme`은 이 목록을 읽고 각 결제를 V1 메시지로 만듭니다. 서명자가 V1 메시지에 서명할 수 없다면, v0 메시지를 만들도록 스킴을 `new ExactSvmScheme(svmSigner, { transactionVersions: [0] })` 형태로 생성하세요.

## Core 에셋 또는 에이전트로 직접 결제하기 {% #pay-directly-with-a-core-asset-or-agent %}

소유자가 계속 결제마다 서명하면서도 Core 에셋 자신의 지갑에서 자금을 대려면, `coreExecute` 타깃을 지정한 `MetaplexSvmExactScheme`를 등록하세요. 모든 Core 에셋은 내장 지갑인 [Asset Signer PDA](/ko/smart-contracts/core/execute-asset-signing)를 가지므로, 그 지갑에 자금을 넣으면 메인 지갑과 지출이 분리되고 소유권이 이전되면 예산도 에셋과 함께 이동합니다.

```ts {% title="Core 에셋 또는 에이전트 직접 결제" %}
import { MetaplexSvmExactScheme } from '@metaplex-foundation/x402';
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';

const paymentClient = new x402Client();
paymentClient.register(
  'solana:*',
  new MetaplexSvmExactScheme(svmSigner, {
    rpcUrl: svmRpcUrl,
    coreExecute: {
      asset: coreAssetAddress,
    },
  }),
);

const fetchWithPayment = wrapFetchWithPayment(fetch, paymentClient);
```

`svmSigner`는 에셋을 제어하는 서명자, `svmRpcUrl`은 결제 트랜잭션 구성에 사용하는 Solana RPC 엔드포인트, `coreAssetAddress`는 Core 에셋 또는 에이전트 주소입니다.

{% callout type="note" title="클라이언트 0.1.2는 업그레이드하거나 USDC spend control이 필요합니다" %}
이 예제를 그대로 사용하려면 `@metaplex-foundation/x402` 0.2.0 이상으로 업그레이드하세요. 0.1.2에서는 USDC `allowedAssets` 항목으로 `setSpendControls`를 호출하지 않으면 `x402Client`가 `MetaplexSvmExactScheme`을 통한 모든 결제를 거부합니다. 0.1.2용으로 이 항목을 추가했다면 업그레이드 후 제거할 수 있습니다. 항목이 남아 있는 동안에는 그 `maxAmountPerPayment`가 USDC 상한이 됩니다.
{% /callout %}

{% callout type="note" title="컬렉션에 속한 에셋에는 컬렉션 주소가 필요합니다" %}
에셋이 Core 컬렉션에 속해 있으면 `coreExecute.collection`을 전달하세요. 모든 옵션은 [스킴 옵션 표](/ko/agents/x402/api-reference#metaplexsvmexactscheme-options)에 있습니다.
{% /callout %}

## 요청당 지출 한도 올리기 {% #raise-the-spend-limit-per-request %}

`x402Client`는 표준 지갑 모드와 Core 에셋 또는 에이전트 직접 결제 모드 모두에서 기본적으로 요청당 최대 1 USD를 결제합니다. 상한보다 비싼 요청은 결제를 만들기 전에 거부합니다. 요청 한 번의 비용이 더 클 수 있다면 상한을 올리세요.

```ts {% title="요청당 상한을 5 USD로 올리기" %}
paymentClient.setSpendControls({ maxAmountPerPayment: '$5' });
```

`setSpendControls`는 기존 spend control을 모두 교체하며, 병합하지 않습니다. 이미 `allowedAssets`를 설정했다면 같은 호출에서 다시 전달하세요. 그 목록의 자산에 지정한 `maxAmountPerPayment`는 해당 자산에 대해 USD 상한보다 우선하며, 이를 넘는 가격은 `All payment requirements were rejected by spendControls.allowedAssets maxAmountPerPayment`로 거부됩니다.

이 상한은 클라이언트가 만드는 결제에 적용됩니다. 위임 에이전트 모드에서는 서버가 결제를 만들기 때문에 상한이 적용되지 않습니다. 위임 에이전트의 지출은 지갑에 남겨 두는 잔액으로 제한하세요.

## 위임 에이전트로 즉시 결제하기 {% #pay-instantly-with-a-delegated-agent %}

에이전트를 Mech에 한 번 위임해 두면, 서버가 요청마다 소유자 서명 없이 에이전트의 지갑에서 결제를 승인할 수 있습니다. 자율 에이전트와 고빈도 워크로드에 적합한 모드입니다.

에이전트는 승인하는 서명자가 소유한 [등록된 에이전트 신원](/ko/agents/register-agent)이어야 합니다. 위임 후 클라이언트는 Sign-In-With-X 메시지 서명으로 인증해 24시간 유효한 베어러 토큰을 받고, 서버가 에이전트의 지갑에서 결제를 구성합니다. 이 위임은 언제든 취소할 수 있는 온체인 승인입니다.

### 위임을 한 번만 승인하기 {% #approve-the-delegation-once %}

반복 실행 시 트랜잭션을 다시 제출하지 않도록, 승인 전에 현재 상태를 확인합니다.

```ts {% title="일회성 위임 승인" %}
import {
  approveMetaplexCoreExecuteDelegate,
  fetchMetaplexCoreExecuteDelegateStatus,
} from '@metaplex-foundation/x402';

const status = await fetchMetaplexCoreExecuteDelegateStatus(coreAssetAddress);

if (!status.isDelegated) {
  await approveMetaplexCoreExecuteDelegate(svmSigner, coreAssetAddress, {
    rpcUrl: svmRpcUrl,
  });
}
```

### 리액티브 또는 프로액티브 통합 방식 선택하기 {% #choose-a-reactive-or-proactive-integration-style %}

리액티브와 프로액티브 통합은 대체 관계입니다 — 둘 중 하나만 사용하고 함께 쓰지 마세요.

| 방식 | 인증 방법 | 선택 기준 |
|------|---------|---------|
| **리액티브** | 클라이언트 확장. 최초 `402` 응답이 인증을 이끌며 서버의 동적 결제 요건을 보존합니다 | 이미 다른 유료 서비스와 함께 `x402Client`를 운영 중이거나, 직접 결제 폴백을 선택적으로 쓰고 싶은 경우 |
| **프로액티브** | 리소스 요청 전에 인증하는 `fetch` 래퍼. `402` 왕복이 드러나지 않습니다 | Metaplex 엔드포인트만 대상으로 가장 단순하게 연결하고 싶은 경우 |

아래 두 스니펫 모두에서 `solanaSigner`는 인증에 사용하는 메시지 서명 가능한 Solana 서명자입니다. Solana Kit 키페어 서명자는 런타임에서 동작합니다. TypeScript에서는 캐스팅하세요: `solanaSigner as unknown as SolanaSigner` (타입은 `@x402/extensions/sign-in-with-x`에서 가져옵니다). 위임 에이전트 모드에는 `@metaplex-foundation/x402` 0.1.2 이상과 최신 `@x402/extensions`가 필요합니다.

```ts {% title="리액티브 위임 에이전트 결제" %}
import {
  createMetaplexCoreExecuteDelegateClientExtension,
  InMemoryMetaplexCoreExecuteDelegateAuthTokenStore,
  MetaplexSvmExactScheme,
} from '@metaplex-foundation/x402';
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';

const authTokenStore = new InMemoryMetaplexCoreExecuteDelegateAuthTokenStore();
const paymentClient = new x402Client();

paymentClient.register(
  'solana:*',
  new MetaplexSvmExactScheme(svmSigner, { rpcUrl: svmRpcUrl }),
);
paymentClient.registerExtension(
  createMetaplexCoreExecuteDelegateClientExtension({
    signer: solanaSigner,
    asset: coreAssetAddress,
    authTokenStore,
  }),
);

const fetchWithPayment = wrapFetchWithPayment(fetch, paymentClient);
```

```ts {% title="프로액티브 위임 에이전트 결제" %}
import {
  InMemoryMetaplexCoreExecuteDelegateAuthTokenStore,
  wrapFetchWithMetaplexCoreExecuteDelegate,
} from '@metaplex-foundation/x402';

const authTokenStore = new InMemoryMetaplexCoreExecuteDelegateAuthTokenStore();

const fetchWithPayment = wrapFetchWithMetaplexCoreExecuteDelegate(fetch, {
  signer: solanaSigner,
  asset: coreAssetAddress,
  authTokenStore,
});
```

프로액티브 방식에서도 위임 승인은 여전히 필요하며, 다른 오리진으로 가는 요청은 그대로 통과합니다.

### 인증 토큰 저장과 만료 처리 {% #store-auth-tokens-and-handle-expiry %}

인가 JWT는 24시간 후 만료되며, 클라이언트는 온체인 재승인이 아니라 메시지 서명으로 자동 교체합니다.

- Node.js에서는 `InMemoryMetaplexCoreExecuteDelegateAuthTokenStore`를, 브라우저 전용 코드에서는 `LocalStorageMetaplexCoreExecuteDelegateAuthTokenStore`를 사용하세요
- 다른 스토리지 백엔드를 쓰려면 `MetaplexCoreExecuteDelegateAuthTokenStore` 인터페이스를 구현하세요
- 리액티브 직접 결제 폴백은 기본적으로 비활성화되어 있습니다. 등록된 결제 스킴이 위임 실패를 처리하도록 하려는 경우에만 `fallback: true`를 설정하세요. 폴백 결제에는 [요청당 지출 한도](#raise-the-spend-limit-per-request)가 적용됩니다
- 인증, 캐시, 폴백 동작을 관찰하려면 `onEvent`를 전달하세요

{% callout type="warning" title="인가 토큰은 베어러 자격 증명입니다" %}
`LocalStorageMetaplexCoreExecuteDelegateAuthTokenStore`는 JWT를 브라우저에서 읽을 수 있는 저장소에 보관하므로, 오리진에 XSS가 발생하면 토큰이 만료되거나 위임이 취소될 때까지 공격자가 이를 읽어 위임으로 결제할 수 있습니다. 토큰이 페이지 새로고침 후에도 유지되어야 하는 경우가 아니라면 `InMemoryMetaplexCoreExecuteDelegateAuthTokenStore`를 사용하고, 에이전트 지갑에는 필요한 만큼만 충전하며, 위임이 더 이상 필요하지 않으면 즉시 `revokeMetaplexCoreExecuteDelegate`를 호출하세요.
{% /callout %}

### 위임 취소하기 {% #revoke-the-delegation %}

승인할 때 사용한 것과 동일한 서명자, 에셋, RPC 옵션으로 `revokeMetaplexCoreExecuteDelegate`를 호출하세요.

```ts {% title="위임 취소" %}
import { revokeMetaplexCoreExecuteDelegate } from '@metaplex-foundation/x402';

await revokeMetaplexCoreExecuteDelegate(svmSigner, coreAssetAddress, {
  rpcUrl: svmRpcUrl,
});
```

이 승인은 온체인에 존재하므로, 취소하면 서버는 에이전트의 지갑에서 결제를 구성할 수 없게 됩니다 — 서비스가 선택적으로 지키는 정책이 아닙니다.

## 일반적인 오류 {% #common-errors %}

결제 구성 실패는 거의 항상 자금, 네트워크 불일치, 위임 상태 중 하나로 귀결됩니다.

| 증상 | 원인 | 해결 |
|------|------|------|
| 결제 구성이 실패함 | 결제 계정에 결제 민트의 USDC가 없음 | 지갑, Core 에셋 또는 에이전트 서명자 PDA에 USDC를 입금 |
| `All payment requirements were rejected by spendControls.maxAmountPerPayment` | 요청 비용이 상한(기본값 1 USD)보다 큼 | [지출 한도를 올리세요](#raise-the-spend-limit-per-request). `fallback`이 꺼진 리액티브 위임 흐름에서는 상한을 넘는 요청의 위임 결제가 거부된 경우에도 `Delegated payment was rejected; direct wallet fallback is disabled.` 대신 이 오류가 표시됩니다. 이 경우 위임 설정을 확인하세요 |
| `All payment requirements were rejected by spendControls: only default assets or entries in spendControls.allowedAssets are allowed` | `x402Client`가 기본 자산을 선언하지 않는 클라이언트 0.1.2의 `MetaplexSvmExactScheme`으로 결제함 | `@metaplex-foundation/x402` 0.2.0 이상으로 업그레이드하세요 |
| Core `execute` 결제가 실패함 | 에셋 서명자 PDA에 트랜잭션 수수료용 SOL이 없음 | 에셋 서명자 PDA에 SOL을 전송 |
| 결제가 네트워크 불일치로 거부됨 | `SVM_RPC_URL`이 `402` 응답이 선언한 네트워크와 다름 | `402` 응답이 선언한 네트워크로 RPC URL을 맞춤 |
| Core 에셋의 서명이 거부됨 | 해당 에셋이 전달한 서명자의 제어 대상이 아님 | Core 에셋을 소유한 서명자를 전달 |
| 위임 결제가 폴백되거나 실패함 | 에셋이 등록된 에이전트 신원이 아니거나 위임이 승인되지 않음 | `fetchMetaplexCoreExecuteDelegateStatus()`가 `isDelegated: true`를 반환하는지 확인 |
| 위임 요청에서 Metaplex Core 에셋 관련 메시지와 함께 `400` 또는 `403` | `X-METAPLEX-CORE-ASSET` 헤더가 없거나, Core 에셋 주소가 아니거나, 로그인한 지갑이 소유하지 않은 에셋을 지정함 | 로그인하는 지갑이 소유한 Core 에셋의 주소를 전달함. [오류 및 속도 제한](/agents/x402/api-reference#errors-and-rate-limits) 참조 |
| 인증이 반복되거나 이중 결제가 발생함 | 리액티브 확장과 프로액티브 래퍼를 함께 구성함 | 통합 방식은 하나만 사용 |
| 결제된 채팅 또는 이미지 요청 후 `429` | 업스트림 AI 게이트웨이가 모델 호출에 속도 제한을 걸었음. 결제는 정산되었으며 환불되지 않음 | `Retry-After` 초만큼 기다림. 새 요청은 새로 결제됨. [오류 및 속도 제한](/ko/agents/x402/api-reference#errors-and-rate-limits) 참조 |
| `payment_pending`이 포함된 `425` | 결제가 전송되었지만 아직 확인되지 않음 | `Retry-After` 초만큼 기다린 뒤 같은 `PAYMENT-SIGNATURE` 헤더 또는 Bearer 토큰으로 같은 요청을 보냄. 다시 결제하지 않음. [보류 중인 결제 재시도](/ko/agents/x402/api-reference#retrying-a-pending-payment) 참조 |
| `payment_already_used`가 포함된 `410` | 결제가 이미 응답에 사용됨 | 요청을 다시 보내고 새 챌린지에 결제함 |

## 검증된 구성 {% #tested-configuration %}

| 패키지 | 버전 |
|-------|------|
| `@metaplex-foundation/x402` | `0.2.0` |
| `@solana/kit` | 8 이상 |
| `@metaplex-foundation/umi` | 1.6 이상 (1.x) |
| Node.js | 20.19+(v20) 또는 22.12+ |
| 결제 민트 | USDC (클래식 SPL Token) |

클라이언트 0.2.0은 현재 릴리스입니다. 이 페이지의 예제는 2027-01-02에 TypeScript 7.1.2로 타입 검사를 하고, Metaplex API와 Solana RPC의 로컬 스텁을 대상으로 일회용 키를 사용해 실행했습니다. 실행에는 `@x402/core` 2.35.0, `@solana/kit` 8.7.0, `@metaplex-foundation/umi` 1.6.0, `@solana/web3.js` 1.99.0을 사용했고 Node.js 20.19.0, 22.12.0, 24.10.0에서 확인했습니다. 실제 결제나 온체인 트랜잭션은 발생하지 않았습니다.

## 참고 사항 {% #notes %}

- `MetaplexSvmExactScheme`는 Umi 서명자와 Solana Kit 부분 트랜잭션 서명자를 허용하지만 sign-and-send 서명자는 허용하지 않습니다. Kit 서명자는 내부적으로 변환됩니다.
- 서비스·클라이언트·결제 모드의 모든 조합에 대해 실행 가능한 예제가 [x402 저장소](https://github.com/metaplex-foundation/x402/tree/main/examples)에 있으며 `pnpm example:<name>`으로 실행할 수 있습니다.
- 위임 에이전트 예제는 최초 실행 시 승인 트랜잭션을 제출할 수 있습니다.
- 위임은 요청 결제를 위해 에이전트의 지갑에서 USDC를 옮길 권한을 Mech에 부여합니다. 서명자 PDA에는 운용에 필요한 잔액만 두고, 에이전트를 사용하지 않을 때는 취소하세요.

## 빠른 참조 {% #quick-reference %}

| 항목 | 값 |
|------|-----|
| 표준 지갑 스킴 | `ExactSvmScheme` (`@x402/svm`) |
| Core 에셋·에이전트 스킴 | `MetaplexSvmExactScheme` |
| 위임 헬퍼 | `fetchMetaplexCoreExecuteDelegateStatus`, `approveMetaplexCoreExecuteDelegate`, `revokeMetaplexCoreExecuteDelegate` |
| 위임 트랜스포트 | `createMetaplexCoreExecuteDelegateClientExtension`, `wrapFetchWithMetaplexCoreExecuteDelegate` |
| 기본 지출 한도 | 클라이언트가 만드는 결제는 요청당 1 USD(위임 결제에는 적용되지 않음). `setSpendControls`로 올립니다 |
| 인증 토큰 수명 | 24시간 |
| 위임 엔드포인트 | `/x402/core-execute-delegate/{status,approve,revoke,auth}` |

## FAQ {% #faq %}

Metaplex x402 결제 모드에 대한 일반적인 질문.

### Metaplex x402에서 어떤 결제 모드를 사용해야 하나요? {% #which-metaplex-x402-payment-mode-should-i-use %}
앱이 자기 자신으로서 결제할 때는 표준 지갑을, 소유자 감독하에 에셋이 자체 예산을 갖게 하려면 Core 에셋 또는 에이전트 직접 결제를, 자율 에이전트가 사람의 서명 없이 요청마다 결제해야 한다면 위임 에이전트를 사용하세요.

### Metaplex x402 요청을 결제하려면 SOL이 필요한가요? {% #do-i-need-sol-to-pay-for-metaplex-x402-requests %}
Core 에셋 및 에이전트 결제 모드에서만 필요하며, 이 경우 Core `execute` 트랜잭션 수수료를 충당하기 위해 에셋 서명자 PDA에 SOL이 필요합니다. 표준 지갑 결제에는 SOL이 필요 없으며 결제 트랜잭션의 네트워크 수수료는 서비스의 수수료 지불자가 부담합니다.

### 위임 에이전트의 인증 토큰은 얼마나 유지되나요? {% #how-long-does-a-delegated-agent-auth-token-last %}
인가 JWT는 24시간 후 만료됩니다. 만료된 토큰은 폐기되고 자동으로 교체되며, 교체에는 메시지 서명만 필요하고 온체인 위임 승인을 다시 할 필요는 없습니다.

### 리액티브 확장과 프로액티브 fetch 래퍼를 함께 쓸 수 있나요? {% #can-i-use-the-reactive-extension-and-the-proactive-fetch-wrapper-together %}
아니요. 둘은 대체 관계이며 함께 구성하면 흐름이 깨집니다. 이미 `x402Client`를 운영 중이거나 직접 결제 폴백을 선택적으로 사용하려면 리액티브 클라이언트 확장을, Metaplex 엔드포인트만 대상으로 가장 단순하게 연결하려면 프로액티브 `fetch` 래퍼를 사용하세요.

### 위임 에이전트의 결제를 중단하려면 어떻게 하나요? {% #how-do-i-stop-a-delegated-agent-from-paying %}
승인할 때 사용한 것과 동일한 서명자, 에셋, RPC 옵션으로 `revokeMetaplexCoreExecuteDelegate`를 호출하세요. 위임은 온체인 승인이므로 취소는 온체인에서 적용되며, 서버는 더 이상 에이전트의 지갑에서 결제를 구성할 수 없습니다.

### Token-2022 USDC나 다른 스테이블코인으로 결제할 수 있나요? {% #can-i-pay-with-token-2022-usdc-or-another-stablecoin %}
아니요. 결제 출처는 항상 클래식 SPL Token 연관 토큰 계정이며 Token-2022 결제 민트는 현재 지원되지 않습니다.

---

Metaplex Foundation 관리. 클라이언트 정보 확인일: 2027-01-02. 서비스 정보 확인일: 2026-09-08. 클라이언트 버전: `@metaplex-foundation/x402` `0.2.0`. [GitHub에서 소스 보기](https://github.com/metaplex-foundation/x402).
