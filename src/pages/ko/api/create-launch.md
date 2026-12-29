---
title: 런칭 생성
metaTitle: Metaplex API - 런칭 생성 | REST API | Metaplex
description: 새로운 Genesis 토큰 런칭을 위한 온체인 트랜잭션을 빌드합니다. 서명 및 전송 준비가 된 미서명 트랜잭션을 반환합니다.
method: POST
created: '02-19-2026'
updated: '12-28-2026'
keywords:
  - Genesis API
  - create launch
  - token launch
  - launch transactions
about:
  - API endpoint
  - Launch creation
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

새로운 Genesis 토큰 런칭을 위한 온체인 트랜잭션을 빌드합니다. [런칭 등록](/ko/api/register)을 호출하기 전에 서명하여 전송해야 하는 미서명 트랜잭션을 반환합니다. {% .lead %}

{% callout type="warning" title="SDK 사용을 권장합니다" %}
대부분의 통합자는 SDK의 [`createAndRegisterLaunch`](/ko/smart-contracts/genesis/sdk/api-client)를 사용해야 합니다. 이 함수는 트랜잭션 생성, 서명, 전송, 런칭 등록을 한 번의 호출로 처리합니다. 이 엔드포인트는 SDK 없이 직접 HTTP 접근이 필요한 경우에만 사용하세요.
{% /callout %}

{% callout type="note" %}
Genesis 프로그램의 전체 기능을 [metaplex.com](https://www.metaplex.com)에서 아직 지원하지 않으므로, Create API(또는 SDK)를 사용하여 런칭을 프로그래밍 방식으로 생성하는 것을 권장합니다. API를 통해 생성된 메인넷 런칭은 [등록](/ko/api/register) 후 metaplex.com에 표시됩니다.
{% /callout %}

## 엔드포인트

```
POST /v1/launches/create
```

## 요청 본문

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `wallet` | `string` | 예 | 생성자의 지갑 공개 키. 모든 값이 0인 주소(`11111111111111111111111111111111`)는 사용할 수 없습니다 |
| `launch` | `object` | 예 | 전체 런칭 구성 (아래 참조) |
| `transactionVersion` | `number` | 아니오 | `0`(기본값)은 버전 0 트랜잭션을 빌드합니다. `1`은 [Solana V1 트랜잭션](/ko/dev-tools/umi/guides/migrate-to-transaction-v1)을 빌드합니다. V1은 최대 4,096바이트를 담을 수 있고 Address Lookup Tables를 사용할 수 없으므로, 요청이 더 적은 수의 트랜잭션을 반환할 수 있습니다. Umi 1.6 이상은 V1 트랜잭션을 읽고 서명할 수 있으며, `@solana/web3.js` 1.99 이상의 1.x 릴리스가 필요합니다. 이 `@solana/web3.js` 릴리스는 단독으로도 읽을 수는 있지만 서명할 수 없으며, 그 이전 릴리스는 읽을 수도 없습니다. V1을 요청하기 전에 서명할 지갑이 V1을 지원하는지 확인하세요. `solana-mainnet`과 `solana-devnet`에서 사용할 수 있습니다. |

요청 본문은 `includeBackendSigner`, `derivedSignerPublicKey`, `nonce`, `buildAllTxs`도 허용합니다. 이 필드들은 [metaplex.com](https://www.metaplex.com) 자체의 서명 흐름에서 사용되므로, API를 직접 호출할 때는 설정하지 마세요. `nonce`가 로그인한 세션에서 온 경우 API는 이를 해당 사용자에게 연결해 기록합니다. 이후 [런칭 등록](/ko/api/register#launches-created-from-a-signed-in-session)은 그 사용자의 세션에서 온 호출이고 그 사용자의 지갑 중 하나가 `creatorWallet`으로 지정된 경우에만 런칭을 받아들입니다.

### 런칭 구성

`launch` 객체는 전체 토큰 및 런칭 설정을 설명합니다:

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `name` | `string` | 예 | 토큰 이름, 1–32자 |
| `symbol` | `string` | 예 | 토큰 심볼, 1–10자 |
| `image` | `string` | 예 | 토큰 이미지 URL (모든 호스트) |
| `description` | `string` | 아니오 | 토큰 설명, 최대 250자 |
| `decimals` | `number` | 아니오 | 토큰 소수점 자릿수, 1–9 (기본값 6). 새 `launchpool` 토큰은 6이어야 하며, 기존 토큰은 온체인 민트와 일치해야 함 |
| `supply` | `number` | 아니오 | 총 토큰 공급량 (기본값 1,000,000,000) |
| `network` | `string` | 아니오 | `'solana-mainnet'` (기본값) 또는 `'solana-devnet'` |
| `quoteMint` | `string` | 아니오 | 견적 토큰 민트 주소 (기본값은 래핑된 SOL) |
| `type` | `string` | 예 | 런칭 유형 ([런칭 유형](#launch-types) 참조) |
| `finalize` | `boolean` | 아니오 | 런칭 확정 여부 (기본값 `true`) |
| `allocations` | `array` | 예 | 할당 구성 배열 |
| `externalLinks` | `object` | 아니오 | 웹사이트, Twitter, Telegram 링크 |
| `publicKey` | `string` | 예 | 생성자의 지갑 공개 키 (최상위 `wallet` 필드와 동일해야 함) |
| `useExistingToken` | `boolean` | 아니오 | 새 토큰을 민팅하는 대신 기존 SPL 토큰을 런칭 ([기존 토큰](#existing-tokens) 참조) |
| `mintAddress` | `string` | 아니오 | 기존 토큰의 민트. `useExistingToken`이 `true`일 때 필수 |
| `isMutable` | `boolean` | 아니오 | 토큰 메타데이터의 변경 가능 여부 (기본값 `true`) |

새 토큰의 경우 할당 공급량의 합계는 `supply`와 정확히 일치해야 합니다. 기본값 1,000,000,000이 아닌 `supply`를 사용하는 새 토큰은 계정에 사용자 지정 공급량이 활성화되어 있지 않으면 `403`을 반환합니다.

### 런칭 유형 {% #launch-types %}

| `type` | 설명 |
|--------|------|
| `launchpool` | 비례 배분 풀. 할당(순서대로): `launchpoolV2`, `unlockedV2`, 이후 임의 개수의 `claimScheduleV2` |
| `presale` | 고정가 사전 판매. 할당(순서대로): `presaleV2`, `unlockedV2`, 이후 임의 개수의 `claimScheduleV2`. 미판매 토큰과 졸업 시 Raydium 풀이 사용하지 않은 토큰은 `unlockedV2` 할당으로 이월되어 해당 할당과 함께 청구됩니다 |
| `bondingCurve` | 본딩 커브 런칭. 할당: `bondingCurveV2`. 공급량 1,000,000,000, 소수점 6자리, SOL 견적으로 고정 |

스키마에는 `auction`과 `custom`도 정의되어 있습니다. `auction`은 아직 구현되지 않은 자리 표시자이며, `custom`은 공개 API에서 `400`으로 거부됩니다.

### Launch Pool 및 프리세일 할당 규칙 {% #launch-pool-and-presale-allocation-rules %}

`launchpool` 또는 `presale` 런칭은 할당을 고정된 순서로 받습니다. 먼저 판매, 두 번째로 정확히 하나의 `unlockedV2`, 그다음 최대 15개의 `claimScheduleV2` 잠금이 옵니다. 이 규칙을 어긴 요청은 `allocations`에 대한 오류와 함께 `400`을 반환합니다:

| 규칙 | 세부 내용 |
|------|------|
| 순서 | `allocations[0]`은 판매(`launchpoolV2` 또는 `presaleV2`), `allocations[1]`은 `unlockedV2`이며, 이후의 모든 항목은 `claimScheduleV2`입니다 |
| 잠금 해제 할당은 하나 | 두 번째 `unlockedV2` 또는 잠금 뒤에 있는 `unlockedV2`는 거부됩니다. `supply`가 `0`이어도 필수입니다 |
| 잠금 해제 할당 이름 | `unlockedV2`의 이름은 `Unlocked Tokens`입니다. 이 이름을 쓰려면 `name`을 설정하지 마세요. 다른 값은 거부되며, 이전 페이로드가 사용하던 `Creator Allocation`도 마찬가지입니다 |
| 잠금 한도 | `claimScheduleV2` 할당은 최대 15개이므로 전체 할당은 최대 17개입니다 |

`@metaplex-foundation/genesis` 0.43.5 이하로 만든 Launch Pool 페이로드는 두 경우에 거부됩니다. 런칭에 잠금이 있으면 잠금 해제 할당을 잠금 뒤에 두기 때문이고, 잠금 해제 할당에 배정할 공급량이 남지 않으면 해당 할당을 빼기 때문입니다. 0.41.0까지의 릴리스로 만든 페이로드는 이름이 `Creator Allocation`이어서 거부되기도 합니다. 0.43.6 이상으로 업그레이드하거나, 위의 순서와 `Unlocked Tokens`라는 이름으로 페이로드를 만드세요.

### 실패한 세일은 베이스 토큰을 Unlocked Tokens로 반환합니다 {% #failed-sales-return-base-tokens-to-unlocked-tokens %}

Launch Pool 또는 프리세일이 졸업 최소치(`minimumQuoteTokenThreshold`)에 미달한 채 종료되면 베이스 토큰은 `Unlocked Tokens` 할당의 수령인에게 반환됩니다. 예치 기간이 최소치에 미달한 채 끝나면 API의 종료 작업이 후속 버킷을 실패로 표시하고, 판매, Raydium 유동성 버킷, 모든 `claimScheduleV2` 잠금의 베이스 토큰을 `Unlocked Tokens` 할당으로 옮긴 뒤 해당 할당의 수령인에게 청구합니다. Genesis 프로그램 릴리스 0.42.0부터는 세일이 실패하기 전에 취소된 잠금도, 취소 전에 베스팅된 몫과 함께 포함됩니다. 이전 릴리스에서는 실패 처리가 이미 종료된 잠금을 건너뛰며, 그 잠금에 남아 있는 것은 잠금에 그대로 남습니다. 졸업은 이루어지지 않습니다. 예치자는 온체인에서 `refundLaunchPoolV2` 또는 `refundPresaleV2`로 quote 토큰을 돌려받습니다([소프트 캡과 최소 quote 토큰 임계값 함께 사용하기](/ko/smart-contracts/genesis/launch-pool#soft-cap-and-minimum-quote-token-threshold-together) 참조).

### 할당 유형 {% #allocation-types %}

`allocations` 배열의 각 할당에는 `type` 필드, `name`, `supply`, 그리고 같은 유형 이름을 키로 하는 구성 객체가 있습니다:

- **`launchpoolV2`** — 비례 배분 풀
- **`presaleV2`** — 고정가 사전 판매
- **`bondingCurveV2`** — 본딩 커브 판매
- **`unlockedV2`** — 수령인에게 잠금 해제된 토큰
- **`claimScheduleV2`** — 베스팅 일정에 따라 수령인에게 해제되는 토큰 (클리프 선택 사항)

Raydium 유동성은 별도의 할당이 아니라 판매 할당의 펀드 플로우로 구성됩니다. `RaydiumLP` 플로우는 Raydium CPMM 풀을, `RaydiumClmmLP` 플로우는 Raydium CLMM(집중 유동성) 포지션을 생성합니다. CLMM 런칭은 계정에서 활성화되어 있지 않으면 `403`을 반환합니다.

{% callout type="warning" title="Streamflow 할당은 폐지되었습니다" %}
이전의 `lockedV2`(Streamflow) 할당 유형은 더 이상 허용되지 않습니다. 잠금 및 베스팅 할당에는 `claimScheduleV2`를 사용하세요.
{% /callout %}

### 본딩 커브 LP 소각 {% #bonding-curve-lp-burn %}

`bondingCurve` 런칭은 졸업 시 기본적으로 Raydium LP 토큰을 소각합니다. `bondingCurveV2` 할당의 `RaydiumLP` 펀드 플로우는 선택적 `burnLp` 불리언을 받습니다:

| `burnLp` | 졸업 시 동작 |
|----------|-------------------------|
| `true`(기본값) | LP 토큰 전량이 소각되므로 유동성을 다시는 인출할 수 없습니다 |
| `false` | LP 토큰이 영구적으로 잠깁니다. 플로우의 `lpLockSchedule`은 열리지 않습니다 |

LP를 소각해도 창작자 수수료에는 영향이 없습니다. 플로우의 `creatorFee`는 LP 토큰이 아니라 Raydium의 풀 생성자 수수료에서 지급됩니다. `burnLp`는 본딩 커브 런칭에만 적용됩니다. `launchpool`과 `presale`의 `RaydiumLP` 플로우는 이를 받지 않으며 해당 필드를 버립니다.

`burnLp: false`로 만들었거나 소각이 기본값이 되기 전에 만든 본딩 커브는 [Locked LP Tokens](/ko/smart-contracts/genesis/locked-lp-tokens)에 설명된 대로 LP를 보유합니다.

### Launch Pool 및 프리세일의 창작자 보상 {% #creator-rewards-on-launch-pool-and-presale %}

Launch Pool 또는 프리세일이 졸업하는 Raydium CPMM 풀의 창작자 보상은 기본적으로 꺼져 있습니다. `creatorFee`가 없거나 `creatorFee: { enabled: false }`인 `RaydiumLP` 펀드 플로우는 LP 수수료의 창작자 몫이 없는 표준 CPMM 풀을 만듭니다. `creatorFee: { enabled: true, wallet }`을 설정하면 계정에서 창작자 보상이 활성화되어 있지 않은 경우 `403`을 반환합니다:

```json
{
  "success": false,
  "error": "Creator rewards on launch pool and presale graduation pools are not enabled for this account. Set creatorFee to { enabled: false }."
}
```

본딩 커브 런칭은 영향을 받지 않습니다. `bondingCurveV2.creatorFee`와 해당 `RaydiumLP` 플로우의 `creatorFee`는 항상 `{ enabled: true, wallet }`이며, 두 곳에 같은 `wallet`이 들어갑니다. 수수료가 누적되는 방식은 [창작자 수수료](/ko/smart-contracts/genesis/creator-fees)를 참조하세요.

### 클레임 스케줄 시작 조건과 클리프 조건 {% #claim-schedule-start-and-cliff-conditions %}

`claimScheduleV2` 할당에서 `startCondition`은 선형 베스팅이 시작되는 시점을, `cliff.condition`은 활성화된 클리프가 잠금 해제되는 시점을 정합니다. 각각 고정된 날짜를 나타내는 `TimeAbsolute` 조건이나 런칭의 졸업 이후 시점을 나타내는 `TimeRelativeToUnknownAddress` 조건을 받습니다.

졸업은 런칭이 Raydium 유동성을 마련하는 시점입니다. CPMM 런칭에서는 풀이 생성되는 시점이고, CLMM 런칭에서는 마지막 포지션이 열리는 시점입니다. 런칭의 Raydium 버킷은 이 순간을 `Graduate` 시각으로 기록합니다. metaplex.com 앱은 이 순간을 TGE로 표시합니다. 클레임은 항상 졸업 시점에 열리므로 `claimStartCondition`에는 `type`만 있으면 됩니다: `{ "type": "TimeRelativeToUnknownAddress" }`.

SDK 입력 [`claimScheduleAllocations`](/ko/smart-contracts/genesis/sdk/api-client#claimscheduleallocation-베스팅-잠금)는 `@metaplex-foundation/genesis` 0.44.0 기준으로 `TimeAbsolute` 조건만 빌드합니다. `TimeRelativeToUnknownAddress` 시작 조건이나 클리프 조건을 사용하려면 `launch` 객체를 이 엔드포인트와 [런칭 등록](/ko/api/register)에 직접 보내세요.

`TimeAbsolute` 조건은 고정된 날짜를 지정합니다:

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `type` | `string` | 예 | `'TimeAbsolute'` |
| `timestamp` | `string` | 예 | `Z`로 끝나는 UTC 기준 ISO 8601 날짜-시간 (예: `'2027-01-01T00:00:00Z'`). `+00:00` 같은 오프셋은 `400`으로 거부됩니다 |

`TimeRelativeToUnknownAddress` 조건은 졸업 후 `timeOffset`초가 지난 시점을 지정합니다:

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `type` | `string` | 예 | `'TimeRelativeToUnknownAddress'` |
| `timeOffset` | `number` | 예 | 졸업 후 경과한 초 (정수, `0` 이상) |
| `bucketType` | `string` | 아니오 | `'raydiumV2'`, 기본값이자 유일하게 허용되는 값. CPMM 풀이든 CLMM 포지션이든 런칭의 Raydium 버킷을 가리킵니다 |
| `bucketIndex` | `number` | 아니오 | `0`, 기본값이자 유일하게 허용되는 값 |
| `bucketTime` | `string` | 아니오 | `'Graduate'`, 기본값이자 유일하게 허용되는 값 |

`cliff.enabled`가 `true`이면 `cliff.condition`은 `startCondition`과 같은 `type`을 사용해야 합니다. `TimeRelativeToUnknownAddress` 클리프는 같은 `timeOffset`도 사용해야 합니다. 그 밖의 조합은 `400`을 반환하며, `details`에 `Cliff must use the same start as the schedule` 메시지가 포함됩니다.

`timeOffset`에는 졸업부터 클리프 몫이 잠금 해제되고 선형 베스팅이 시작되는 순간까지의 초를 설정합니다. 클리프가 있는 스케줄에서는 이 값에 클리프 기간이 포함됩니다. 선형 베스팅의 길이인 `durationSeconds`는 그 순간부터 셉니다.

아래 할당에서는 30일 지연과 90일 클리프를 합한 10,368,000초(120일)를 하나의 `timeOffset`으로 두 조건에 똑같이 설정합니다. 30일째에는 아무것도 잠금 해제되지 않습니다. 120일이 지나면 토큰의 10%가 잠금 해제되고, 나머지 90%는 365번의 일일 단계로 베스팅됩니다:

```json
{
  "type": "claimScheduleV2",
  "name": "Team",
  "supply": 100000000,
  "claimScheduleV2": {
    "recipient": "RecipientWalletPublicKey...",
    "claimStartCondition": { "type": "TimeRelativeToUnknownAddress" },
    "startCondition": {
      "type": "TimeRelativeToUnknownAddress",
      "timeOffset": 10368000
    },
    "durationSeconds": 31536000,
    "periodSeconds": 86400,
    "cliff": {
      "enabled": true,
      "condition": {
        "type": "TimeRelativeToUnknownAddress",
        "timeOffset": 10368000
      },
      "amountBps": 1000
    }
  }
}
```

온체인에서 `TimeRelativeToUnknownAddress` 조건은 런칭의 Raydium 버킷을 가리키는 `TimeRelative` 조건이 됩니다. 프로그램은 졸업 후 `timeOffset`초가 지난 시점 이후에 할당의 버킷에서 [`triggerConditionsV2`](/ko/smart-contracts/genesis/project-vesting#클레임-게이트와-베스팅-커브)가 실행될 때 이 조건을 충족된 것으로 봅니다. Genesis 프로그램 릴리스 0.42.0부터는 취소 후 재할당이 그 시점 이후에 실행될 때도 마찬가지입니다. 그 전까지 프로그램은 할당을 미베스트 상태로 취급합니다. 트리거가 언제 실행되든 프로그램은 졸업 시각에 `timeOffset`을 더한 시점을 시작으로 기록하므로, 트리거가 늦어도 베스팅 기간은 줄어들지 않습니다. metaplex.com의 클레임 트랜잭션은 필요한 할당에 `triggerConditionsV2`를 추가합니다. `TimeAbsolute` 조건에는 트리거가 필요하지 않습니다.

클레임 트랜잭션을 직접 빌드한다면 같은 트랜잭션이나 그 이전 트랜잭션에서 먼저 `triggerConditionsV2`를 실행하세요. 이때 런칭의 Raydium 버킷을 writable remaining account로 전달하세요. 이 명령어는 누구나 실행할 수 있습니다.

{% callout type="warning" title="취소는 졸업 후에만" %}
이 내용은 시작 조건이 `TimeRelativeToUnknownAddress`이고 `cancelable` 또는 `cancelableByRecipient`가 `true`인 `claimScheduleV2` 할당에 적용됩니다. 미베스팅 토큰을 [재할당](/ko/smart-contracts/genesis/project-vesting#취소-후-미베스트-토큰-재할당)할 수 있는 것은 졸업 후뿐입니다. 졸업 전에 재할당을 실행하면 `ClaimScheduleConditionNotTriggered`로 실패합니다. 졸업 전에 취소만 단독으로 보내면 미베스팅 토큰은 할당에 남으므로, 졸업 후에 재할당을 직접 보내야 합니다. metaplex.com 앱은 졸업 전까지 **Cancel lock**을 비활성화하고, 이후 취소와 재할당을 하나의 트랜잭션으로 보냅니다.

Genesis 프로그램 릴리스 0.42.0부터 재할당은 졸업 후 언제든 실행할 수 있으며, 졸업 후 `timeOffset`초가 지나기 전에도 실행할 수 있습니다. `triggerBehaviorsV2`의 remaining accounts에 한 쌍을 더 추가하세요. 런칭의 Raydium 버킷과, 그 버킷 서명자(`findRaydiumBucketSignerPda`)의 quote 민트용 연결 토큰 계정입니다. 둘 다 읽기 전용이어도 되지만 토큰 계정은 존재해야 합니다. 시작 전에 취소된 스케줄은 베스팅된 것이 없으므로 할당 전체가 이동합니다. 취소 후 세일이 실패하면, 실패한 세일이 해당 할당의 토큰을 나머지와 함께 반환합니다.

이전 릴리스에서는 재할당을 위해 먼저 시작 조건을 트리거해야 하며(졸업 후 `timeOffset`초), 졸업 전에 취소된 할당은 이후 세일이 실패하면 영구히 잠긴 채로 남습니다.
{% /callout %}

### 기존 토큰 {% #existing-tokens %}

이미 민팅한 토큰을 런칭하려면 `useExistingToken: true`를 설정하고 토큰의 `mintAddress`를 전달합니다. Create는 `decimals`가 온체인 민트와 일치하는지만 확인합니다. 이후 [Register Launch](/ko/api/register)가 토큰을 체인과 대조하며, 다음을 모두 충족하지 않으면 `400`을 반환합니다.

- 민트에 Token Metadata 계정이 있고, 해당 메타데이터가 `Fungible` 토큰 표준을 설정합니다.
- `decimals`가 민트와 일치합니다.
- `supply`가 민트의 현재 공급량(기본 단위가 아닌 토큰 단위)과 정확히 같습니다. 허용 오차가 없으므로 create를 호출하기 직전에 민트에서 공급량을 읽으세요.
- `name`, `symbol`, `isMutable`이 온체인 메타데이터와 일치합니다.

Register는 트랜잭션이 전송된 후에 실행되므로, 불일치는 런칭이 온체인에서 자금이 공급된 후에만 거부됩니다. 체인과 일치하는 값으로 register를 다시 호출하면 런칭이 등록됩니다.

새 토큰과 달리 할당은 공급량의 일부만 충당할 수 있습니다. 합계는 0보다 크고 `supply` 이하여야 하며, 나머지는 생성자의 지갑에 남습니다. 기존 토큰 런칭은 계정에서 활성화되어 있지 않으면 `403`을 반환하며, `bondingCurve` 유형에서는 사용할 수 없습니다.

### 에이전트 토큰 런칭은 종료되었습니다 {% #agent-launches %}

이 엔드포인트는 더 이상 에이전트 토큰 런칭을 빌드하지 않습니다. 최상위에 `agent` 키가 있는 요청 본문은 모두 `400`을 반환합니다:

```json
{
  "success": false,
  "error": "Agent token launches are no longer supported. Remove \"agent\" from the request to launch from the wallet instead."
}
```

`wallet`에서 런칭하려면 `agent`를 제거하세요. 시작했지만 완료하지 않은 에이전트 런칭은 더 이상 이 엔드포인트로 완료할 수 없습니다. 기존 에이전트 토큰은 계속 작동하며, [런칭 등록](/ko/api/register)은 이미 온체인에 존재하는 런칭에 대해서는 여전히 `agent`를 받습니다.

{% callout type="note" %}
SDK의 `buildCreateLaunchPayload` 함수는 간소화된 `CreateLaunchInput`을 이 전체 페이로드 형식으로 변환하는 것을 처리합니다. [API 클라이언트](/ko/smart-contracts/genesis/sdk/api-client) 문서를 참조하세요.
{% /callout %}

## 요청 예시 — Launch Pool Type

```bash
curl -X POST https://api.metaplex.com/v1/launches/create \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "YourWalletPublicKey...",
    "launch": {
      "name": "My Token",
      "symbol": "MTK",
      "image": "https://ar-io.dev/...",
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
  "transactions": [
    "base64-encoded-transaction-1...",
    "base64-encoded-transaction-2..."
  ],
  "blockhash": {
    "blockhash": "...",
    "lastValidBlockHeight": 123456789
  },
  "mintAddress": "MintPublicKey...",
  "genesisAccount": "GenesisAccountPDA..."
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `boolean` | 성공 시 `true` |
| `transactions` | `string[]` | Base64로 인코딩된 직렬화 트랜잭션 |
| `blockhash` | `object` | 트랜잭션 확인을 위한 블록해시 |
| `mintAddress` | `string` | 토큰 민트 공개 키 |
| `genesisAccount` | `string` | Genesis 계정 PDA 공개 키 |

## 오류 응답

```json
{
  "success": false,
  "error": "Invalid request body",
  "details": [...]
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `boolean` | 오류 시 `false` |
| `error` | `string` | 오류 메시지 |
| `details` | `array?` | 유효성 검사 오류 세부 정보 (해당되는 경우) |

## 오류 코드 {% #error-codes %}

| 코드 | `error` | 원인 |
|------|---------|-------|
| `400` | `Invalid request body` | 본문이 유효성 검사에 실패했습니다. `details`는 issue 객체의 배열입니다. 각 issue의 `message`가 무엇이 잘못되었는지 알려 줍니다. 예를 들어 `wallet` 또는 `derivedSignerPublicKey`가 모두 0이면 `The all-zero address cannot sign transactions`입니다. |
| `400` | `Invalid JSON body` | 본문이 올바른 JSON이 아닙니다. |
| `400` | `Agent token launches are no longer supported. Remove "agent" from the request to launch from the wallet instead.` | `agent`를 포함한 모든 본문. 에이전트 토큰 런칭은 종료되었습니다([에이전트 토큰 런칭은 종료되었습니다](#agent-launches) 참조). |
| `400` | 거부 시의 고유 메시지 | 요청을 보낸 그대로는 빌드할 수 없습니다. 예: 기존 토큰의 `Decimals do not match between form and mint on-chain: …`. |
| `400` | `Upload is <size> bytes; the free upload limit is <limit> bytes.` | 새 토큰만 해당: 서버가 `name`, `symbol`, `description`, `image`, `externalLinks`로 빌드하는 토큰 메타데이터 JSON이 무료 업로드 크기를 초과하여 업로드 전에 거부됩니다. 이 필드들에는 길이 제한이 있으므로 실제 메타데이터는 한도보다 훨씬 작습니다. |
| `400` | `Not enough SOL to cover network fees` | 수수료 지불자가 트랜잭션 비용을 감당할 수 없습니다. 본문에 `code: "INSUFFICIENT_SOL"`도 포함됩니다. |
| `400` | 프로그램의 오류 메시지 | Solana 프로그램이 트랜잭션을 거부했습니다. 본문에 `programError: { programId, errorName }`도 포함됩니다. |
| `400` | 클러스터의 오류 | 시뮬레이션이 실패했거나, 빌드가 읽는 계정이 존재하지 않거나, 주소가 잘못된 유형의 계정을 가리킵니다(`The account at the provided address [...] is not of the expected type [...]`). |
| `403` | 거부 시의 고유 메시지 | 요청한 옵션이 이 계정에서 활성화되어 있지 않습니다: 기존 토큰, 사용자 지정 공급량, Raydium CLMM 풀, 또는 Launch Pool 및 프리세일 졸업 풀의 창작자 보상. |
| `422` | `Arweave storage refused the free upload. Try again in a minute.` | 새 토큰만 해당: 서버가 토큰 메타데이터를 (ArDrive Turbo를 통해) Arweave에 무료로 업로드하는데, 스토리지 서비스가 이를 거부했습니다. 1분 후 변경하지 않은 요청을 다시 시도하세요. 2026년 12월 이전에는 `500`으로 응답했습니다. |
| `500` | `Failed to prepare create launch transactions` | 예상하지 못한 오류(위 경우에 해당하지 않는 오류). 내부 오류는 서버에 기록되며 반환되지 않습니다. |

{% callout type="note" %}
2026년 12월 이전에는 예상하지 못한 오류가 내부 오류 텍스트와 함께 `400`으로 응답했습니다. 이제는 위의 고정 메시지와 함께 `500`으로 응답하므로 상태 코드로 분기하세요. `500`은 일시적인 장애일 수 있으므로 시도 사이에 간격을 두고 몇 번 재시도하세요. 같은 요청이 계속 실패하면 중단하세요. 빌드할 수 없는 프리세일 허용 목록도 `500`으로 응답하며, 변경 없는 요청을 재시도해도 해결되지 않습니다. 요청을 확인하거나 실패 시각과 함께 보고하세요.
{% /callout %}

## 권장: SDK 사용

이 엔드포인트를 직접 호출하는 대신, 트랜잭션 생성, 서명, 전송, 등록의 전체 흐름을 한 번의 호출로 처리하는 [`createAndRegisterLaunch`](/ko/smart-contracts/genesis/sdk/api-client)를 사용하세요:

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

전체 SDK 문서와 세 가지 통합 모드에 대한 자세한 내용은 [API 클라이언트](/ko/smart-contracts/genesis/sdk/api-client)를 참조하세요.
