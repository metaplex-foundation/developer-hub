---
title: Raydium CLMM 졸업
metaTitle: Genesis 런칭을 Raydium CLMM으로 졸업시키기 | Metaplex
description: Genesis JavaScript SDK로 Genesis 런칭에 Raydium CLMM 버킷을 추가하고, 집중 유동성 포지션을 정의하고, Raydium CLMM 풀로 졸업시킨 뒤, 포지션을 여는 방법을 설명합니다.
created: '12-14-2026'
updated: '12-30-2026'
keywords:
  - Raydium CLMM graduation
  - RaydiumClmmBucketV2
  - graduateToRaydiumClmmV2
  - openRaydiumClmmPositionV2
  - addRaydiumClmmBucketV2
  - concentrated liquidity
  - pool seed index
  - Genesis liquidity pool
about:
  - Raydium CLMM graduation
  - Genesis liquidity
  - Concentrated liquidity positions
proficiencyLevel: Advanced
programmingLanguage:
  - JavaScript
  - TypeScript
howToSteps:
  - Raydium CLMM AmmConfig, 사용 가능한 풀 시드 인덱스, 포지션 계획을 정합니다
  - 최종화 전에 RaydiumClmmBucketV2를 추가하고, 판매의 SendQuoteTokenPercentage 및 SendStartPrice 종료 동작이 이 버킷을 대상으로 하도록 설정합니다
  - 판매가 끝나면 checkClmmLaunchReadiness를 실행하고 buildClmmGraduationPlan이 만든 트랜잭션을 전송합니다
  - 졸업 후 크랭크를 실행하여 사용되지 않은 베이스 토큰을 롤오버하고 배포되지 않은 토큰을 스윕합니다
howToTools:
  - Node.js
  - Umi framework
  - Genesis SDK
faqs:
  - q: Genesis에서 Raydium CPMM 졸업과 Raydium CLMM 졸업의 차이점은 무엇인가요?
    a: CPMM 졸업은 상수곱(constant-product) 풀을 생성하고 LP 토큰을 잠금, 소각, 또는 청구 정책에 따라 Genesis에 보관합니다. CLMM 졸업은 집중 유동성 풀을 생성하고 최대 8개의 가격 범위 포지션을 열며, 포지션 NFT는 positionNftOwner 지갑으로 전송됩니다. Genesis는 CLMM 유동성을 잠그지 않습니다.
  - q: CLMM 졸업 후 유동성이 잠기나요?
    a: 아니요. 열린 각 포지션은 버킷의 positionNftOwner로 전송되는 Raydium 포지션 NFT이며, 해당 지갑은 Raydium을 통해 유동성을 인출하고 거래 수수료를 수집할 수 있습니다. 유동성을 반드시 잠가야 한다면 LP 잠금 스케줄 또는 burnLp와 함께 CPMM 버킷을 사용하세요.
  - q: Raydium CLMM 졸업 비용은 얼마인가요?
    a: 풀 생성 비용은 계정 렌트뿐이며, SPL Token 민트 기준 약 0.064 SOL입니다. Raydium 풀 생성 수수료는 없습니다. 각 포지션에는 렌트와 포지션 NFT의 Token Metadata 수수료로 최대 약 0.166 SOL이 듭니다. deferPoolCreationCost가 true가 아니면 addRaydiumClmmBucketV2의 지불자가 풀 생성 비용을 미리 충당하며, buildClmmGraduationPlan은 각 포지션 열기 비용을 보충하는 payer를 전달합니다.
  - q: 다른 사람이 내 풀 시드 인덱스에 풀을 먼저 생성하면 어떻게 되나요?
    a: 버킷이 사용 가능한 인덱스를 가리킬 때까지 졸업이 실패합니다. checkClmmLaunchReadiness가 충돌을 보고하고, findAvailableClmmPoolSeedIndex가 사용 가능한 인덱스를 찾으며, repointToSeedIndex를 지정한 buildClmmGraduationPlan이 같은 트랜잭션에서 버킷을 수정하고 졸업시킵니다. 수정에는 Genesis 권한자 또는 버킷의 백엔드 서명자가 서명할 수 있습니다.
  - q: Metaplex API를 통해 런칭을 Raydium CLMM으로 졸업시킬 수 있나요?
    a: create-launch 엔드포인트는 RaydiumClmmLP 자금 흐름을 받지만, 계정에 CLMM 런칭이 활성화되어 있지 않으면 403을 반환합니다. 이 페이지의 Genesis 프로그램 및 JavaScript SDK 명령어에는 이러한 제한이 없습니다.
---

Raydium CLMM 버킷은 [Genesis](/ko/smart-contracts/genesis) 판매 수익의 일부를 Raydium 집중 유동성(CLMM) 풀로 전환하고, 런칭 가격 주변에 미리 구성된 최대 8개의 유동성 포지션을 엽니다. {% .lead %}

{% callout title="만들게 될 것" %}
이 가이드는 런칭 가격 주변에 세 개의 유동성 밴드를 가진 `RaydiumClmmBucketV2`를 런칭에 추가하고, 판매 후 Raydium CLMM 풀로 졸업시키고, 모든 포지션을 연 뒤, 남은 토큰을 스윕합니다.
{% /callout %}

## 요약 {% #summary %}

`RaydiumClmmBucketV2`는 판매 버킷으로부터 쿼트 토큰과 시작 가격을 받고, `graduateToRaydiumClmmV2`가 해당 가격으로 Raydium CLMM 풀을 생성하며, `openRaydiumClmmPositionV2`가 짝지어진 토큰을 버킷에 미리 구성된 가격 범위에 배포합니다.

- 포지션은 판매 전에 런칭 가격 대비 가격 범위로 정의되며, 각 포지션은 졸업한 베이스 토큰과 쿼트 토큰의 일정 비율을 받습니다
- 졸업과 모든 포지션 열기는 무허가(permissionless) 크랭크이며, SDK의 `buildClmmGraduationPlan`이 이를 모두 구성합니다
- 포지션 NFT는 버킷의 `positionNftOwner` 지갑으로 전송되므로, Genesis는 유동성을 잠그지 않습니다
- 배포된 Genesis 프로그램과 `@metaplex-foundation/genesis@0.44.0`의 Genesis V2 Raydium CLMM 버킷에 적용됩니다. 상수곱 풀은 [Raydium CPMM 졸업](/ko/smart-contracts/genesis/raydium-cpmm-graduation)을 참조하세요

**바로 가기:** [CPMM vs CLMM](#raydium-clmm-compared-with-raydium-cpmm) · [라이프사이클](#raydium-clmm-graduation-lifecycle) · [포지션](#clmm-position-plans) · [버킷 추가](#adding-a-raydium-clmm-bucket) · [시드 인덱스](#raydium-clmm-pool-seed-index) · [졸업](#graduating-and-opening-clmm-positions) · [수정](#amending-a-clmm-bucket-after-finalization) · [오류](#common-raydium-clmm-errors) · [참조](#quick-reference)

## Raydium CLMM과 Raydium CPMM 비교 {% #raydium-clmm-compared-with-raydium-cpmm %}

Raydium CLMM 졸업은 풀의 유동성을 선택한 가격 범위에 집중시키는 반면, [Raydium CPMM 졸업](/ko/smart-contracts/genesis/raydium-cpmm-graduation)은 유동성을 모든 가격에 분산시키고 LP 토큰을 Genesis에 보관합니다.

| | Raydium CPMM 버킷 | Raydium CLMM 버킷 |
|---|---|---|
| 버킷 | `RaydiumCpmmBucketV2` | `RaydiumClmmBucketV2` |
| Raydium 프로그램 | CP-Swap | CLMM (집중 유동성) |
| 유동성 형태 | 전체 가격 범위 | 1~8개 포지션, 각각 런칭 가격 주변의 가격 범위 |
| Genesis가 받는 것 | 버킷 서명자 PDA가 보유하는 LP 토큰 | 없음: 포지션 NFT는 `positionNftOwner`로 전송됨 |
| 유동성 잠금 | `lpLockSchedule` 또는 `burnLp` | 없음. NFT 소유자가 유동성을 제어함 |
| 거래 수수료 | Genesis 수수료 명령어로 수집 | 포지션에 누적되며, NFT 소유자가 Raydium에서 수집 |
| 풀 주소 | Genesis가 도출한 PDA, 선점 불가 | `poolSeedIndex`를 사용하는 Raydium PDA, 다른 풀이 선점할 수 있음 |
| 졸업에 필요한 트랜잭션 | 1 | 1~3 (졸업 후 포지션 열기), 조회 테이블을 사용하는 v0 |
| 졸업이 `Graduate` 시간을 발동시키는 시점 | 풀 생성 시 | 마지막 포지션이 열릴 때 |
| 풀 생성 비용 | 렌트 + 0.15 SOL Raydium 수수료 | 렌트만 (~0.064 SOL), 포지션당 최대 ~0.166 SOL 렌트 추가 |

자금 공급 방식은 두 버킷 모두 같습니다. 판매 버킷의 `SendQuoteTokenPercentage` 및 `SendStartPrice` [종료 동작](/ko/smart-contracts/genesis/end-behaviors)이 쿼트 토큰과 런칭 가격을 전달합니다.

## Raydium CLMM 졸업 라이프사이클 {% #raydium-clmm-graduation-lifecycle %}

Raydium CLMM 런칭은 버킷 추가부터 풀 배포까지 다섯 단계를 거치며, 첫 단계를 제외한 모든 단계는 누구나 크랭크할 수 있습니다.

| 단계 | 명령어 | 실행 주체 | 결과 |
|------|-------------|-----|--------|
| 1. 버킷 추가 | `addRaydiumClmmBucketV2` | Genesis 권한자, `finalizeV2` 전 | 버킷, AmmConfig, 풀 시드 인덱스, 포지션 계획 저장, 풀 생성 렌트 선충당 |
| 2. 버킷에 자금 공급 | 판매 버킷에 대한 `triggerBehaviorsV2` | 누구나, 예치 마감 후 | 쿼트 토큰과 시작 가격 전달 |
| 3. 졸업 | `graduateToRaydiumClmmV2` | 누구나(설정된 경우 백엔드 서명자 추가), 시작 조건 충족 후 | 런칭 가격으로 Raydium CLMM 풀 생성 |
| 4. 포지션 열기 | `openRaydiumClmmPositionV2`, 포지션마다 한 번씩 순서대로 | 누구나(설정된 경우 백엔드 서명자 추가) | 유동성 배포, 포지션 NFT를 `positionNftOwner`에게 발행, 마지막 열기가 `Graduate` 시간 기록 |
| 5. 후속 작업 | CLMM 버킷에 대한 `triggerBehaviorsV2` 및 `sweepRaydiumClmmBucketSignerV2`, 의존하는 버킷에 대한 `triggerConditionsV2` | 누구나 | 사용되지 않은 베이스 토큰 롤오버, 배포되지 않은 토큰을 `positionNftOwner`로 스윕, 졸업 기준 청구 열림 |

{% callout type="warning" %}
풀에서의 거래는 졸업으로 풀이 생성되는 즉시 열립니다. 아직 열리지 않은 포지션은 변동된 가격에서 거래 대상이 될 수 있습니다. `buildClmmGraduationPlan`처럼 졸업을 처음 두 포지션 열기와 함께 전송하고, 나머지는 바로 이어서 처리하세요. 포지션이 8개인 런칭은 세 개의 트랜잭션에 들어가며, 이를 하나의 Jito 번들로 보낼 수 있습니다.
{% /callout %}

## CLMM 포지션 계획 {% #clmm-position-plans %}

포지션 계획은 버킷을 추가할 때 설정하는 1~8개의 가격 범위 목록이며, 각 범위는 졸업한 베이스 토큰과 졸업한 쿼트 토큰의 일정 비율을 받습니다.

- **범위는 상대적입니다.** 런칭 가격은 판매가 끝나야 알 수 있으므로, 각 포지션은 졸업 틱으로부터의 하한 및 상한 틱 오프셋을 저장합니다. 포지션을 열 때 경계는 풀의 틱 간격에 맞게 넓혀집니다.
- **방향성이 강제됩니다.** 런칭 가격보다 완전히 위에 있는 범위는 베이스 토큰만, 완전히 아래에 있는 범위는 쿼트 토큰만 보유하며, 런칭 가격을 포함하는 범위는 둘 다 보유합니다.
- **비율의 합이 맞아야 합니다.** 베이스 비율과 쿼트 비율은 각각 정확히 10,000 베이시스 포인트가 되어야 하며, 자금이 공급되는 각 측은 최소 100 베이시스 포인트여야 합니다.
- **자금 대부분이 배포되어야 합니다.** 프로그램은 계획을 시뮬레이션하고, 자금 가치의 10% 이상을 배포되지 않은 채로 남기는 계획을 거부합니다(`ExcessivePlanResidue`).
- **포지션은 순서대로 열리며**, 마지막 포지션이 앞선 포지션들이 남긴 것을 모두 받으므로, 런칭 가격 주변의 넓은 범위를 마지막 포지션으로 두는 것이 가장 좋습니다.

풀은 두 민트를 주소 순으로 정렬하므로 가격 위쪽 범위에 어떤 토큰이 공급되는지가 뒤바뀔 수 있어, 틱과 비율을 직접 작성하면 실수하기 쉽습니다. SDK의 작성 헬퍼가 이를 처리합니다.

| 헬퍼 | 입력 | 사용 시점 |
|--------|-------|-------------|
| `clmmPositionsFromValueShares` | 런칭 가격 주변의 백분율 범위 + 범위별 자금 가치 비율 | 기본값. "가치의 60%를 -50%와 +100% 사이에 배치" |
| `clmmPositionsFromWeightedBands` | 백분율 범위 + 상대적 유동성 깊이 가중치 | DEX 범위 UI처럼 유동성 깊이 기준으로 생각할 때 |
| `clmmPositionsFromPriceBands` | 가격 배수 + 명시적인 베이스 및 쿼트 비율 | 정확한 토큰 분할이 필요할 때 |
| `simulateClmmDeployment` | 계획 + 모금 시나리오 | RPC 없이 졸업과 모든 포지션 열기를 모의 실행할 때 |

`clmmPositionsFromValueShares`는 배포된 가치가 요청한 비율과 얼마나 가깝게 일치하는지 보고하는 `projection`과 함께 계획을 반환합니다. 요청을 충족할 수 없으면 예외를 던집니다. 예를 들어 런칭 가격 위쪽 범위에 가치의 70%를 배치하는 요청이 그렇습니다. 졸업은 항상 같은 가치의 베이스 토큰과 쿼트 토큰을 짝짓기 때문에, 한쪽에는 최대 절반의 가치만 둘 수 있습니다.

## Raydium CLMM 버킷 추가하기 {% #adding-a-raydium-clmm-bucket %}

`addRaydiumClmmBucketV2`는 `finalizeV2` 전에 CLMM 버킷을 생성하고, 할당량, 졸업 시작, AmmConfig, 풀 시드 인덱스, 포지션 계획, 종료 동작을 고정합니다.

{% code-tabs-imported from="genesis/add_raydium_clmm_bucket_v2" frameworks="umi" filename="addRaydiumClmmBucketV2" /%}

### Raydium CLMM 버킷 인수 {% #raydium-clmm-bucket-arguments %}

| 인수 | 필수 | 설명 |
|----------|----------|-------------|
| `ammConfig` | 예 | Raydium CLMM AmmConfig 계정: 풀의 수수료 등급과 틱 간격. 틱 간격은 추가 시점에 읽혀 저장됨. Raydium은 `api-v3.raydium.io/main/clmm-config`(데브넷은 `api-v3-devnet.raydium.io`)에서 목록을 제공함 |
| `baseTokenAllocation` | 예 | 졸업이 짝지을 수 있는 최대 베이스 토큰. [CPMM 버킷](/ko/smart-contracts/genesis/raydium-cpmm-graduation#raydium-bucket-arguments)과 같은 방식으로 판매 할당량 × 이 버킷으로 보내는 수익 비율로 정함 |
| `startCondition` | 예 | 졸업을 실행할 수 있는 가장 이른 시점: `TimeAbsolute`, `TimeRelative`, 또는 `Always`. [조건](/ko/smart-contracts/genesis/conditions) 참조 |
| `positionNftOwner` | 예 | 모든 포지션 NFT와 스윕된 잔여 토큰을 받는 지갑. 배포된 유동성을 제어함 |
| `positionCount`, `positions` | 예 | 포지션 계획. `buildClmmPositionPlan`의 출력을 전달하면 8개 항목으로 채워짐 |
| `poolSeedIndex` | 아니요 | Raydium 풀 주소의 시드 인덱스, `1`~`65534`. 기본값 `1`. `findAvailableClmmPoolSeedIndex`로 사용 가능한 인덱스를 선택 |
| `quoteMint` | 아니요 | 쿼트 토큰 민트. 기본값은 래핑된 SOL |
| `bucketIndex` | 아니요 | PDA 시드 `["raydium_clmm_v2", genesisAccount, bucketIndex]`의 인덱스. 기본값 `0` |
| `collectFeeOn` | 아니요 | 풀이 거래 수수료를 수집하는 토큰: `CollectFeeOn.Input`(기본값, 각 스왑의 입력 토큰), `Base`, 또는 `Quote` |
| `dynamicFeeConfig` | 아니요 | Raydium `DynamicFeeConfig` 계정. 전달하면 Raydium 동적 수수료가 활성화된 상태로 풀이 생성됨 |
| `backendSigner` | 아니요 | 졸업과 모든 포지션 열기에 필요한 추가 공동 서명자. 최종화 후 풀 시드 인덱스를 다시 지정할 수도 있음 |
| `postponableStart` | 아니요 | Genesis 권한자가 `postponeStartRaydiumClmmBucketV2`로 졸업을 지연할 수 있게 함. 규칙은 [CPMM 연기](/ko/smart-contracts/genesis/raydium-cpmm-graduation#postponing-graduation)와 같음 |
| `deferPoolCreationCost` | 아니요 | `false`(기본값)이면 이 지불자가 풀 생성 렌트를 미리 충당하고, `true`이면 졸업 시 전달한 `payer`에게 부과함 |
| `endBehaviors` | 아니요 | 보통 사용되지 않은 베이스 토큰용 `BaseTokenRollover`와 판매 실패 시를 위한 `ReallocateBaseTokensOnFailure`. 둘 다 [Unlocked 버킷](/ko/smart-contracts/genesis/unlocked-bucket)으로 보냄 |

{% callout type="note" %}
`addRaydiumClmmBucketV2`와 `updateRaydiumClmmBucketV2`에는 컴퓨트 유닛 한도를 약 400,000으로 높이세요. 프로그램이 포지션 계획을 저장하기 전에 시뮬레이션하기 때문입니다.
{% /callout %}

버킷을 추가한 후에는 [판매에서 Raydium 버킷에 자금 공급하기](/ko/smart-contracts/genesis/raydium-cpmm-graduation#funding-the-raydium-bucket-from-the-sale)와 똑같이 판매 버킷의 `SendQuoteTokenPercentage` 및 `SendStartPrice` 종료 동작이 이 버킷을 대상으로 하도록 설정하세요. 런칭 가격은 CPMM과 같은 방식으로 설정됩니다. [Raydium 풀 시작 가격](/ko/smart-contracts/genesis/raydium-cpmm-graduation#raydium-pool-starting-price)을 참조하세요.

`finalizeV2` 전까지 Genesis 권한자는 `updateRaydiumClmmBucketV2`로 이 설정을 모두 변경할 수 있습니다. 계획은 이전 틱 간격을 기준으로 검증되었으므로, `ammConfig`를 변경하려면 새 포지션 계획이 필요합니다.

## Raydium CLMM 풀 시드 인덱스 {% #raydium-clmm-pool-seed-index %}

풀 시드 인덱스는 Raydium이 CLMM 풀 주소에 포함시키는 숫자로, 이를 통해 같은 민트 쌍과 AmmConfig에 대해 여러 풀이 존재할 수 있습니다.

Genesis는 무허가 명령어인 Raydium의 `CreateCustomizablePoolV2`로 풀을 생성합니다. 버킷의 시드 인덱스를 아는 사람은 누구나 해당 주소에 풀을 먼저 생성할 수 있으며, 그러면 졸업은 자신이 생성하지 않은 풀을 채택하는 대신 실패합니다. 버킷은 인덱스를 저장하며, 졸업 전까지 변경할 수 있습니다.

1. 버킷을 추가할 때 `findAvailableClmmPoolSeedIndex`로 사용 가능한 인덱스를 선택하세요. 무작위 인덱스에서 검색을 시작하므로 충돌 가능성이 낮습니다.
2. 졸업 전에 `checkClmmLaunchReadiness`가 `pool-seed-index` 검사에서 이미 사용 중인 인덱스를 보고합니다.
3. `buildClmmGraduationPlan(umi, ctx, { repointToSeedIndex })`로 복구하세요. 졸업 트랜잭션에 `updateRaydiumClmmBucketV2PostFinalize`를 넣으므로, 풀이 생성되기 전에는 새 인덱스가 온체인에 노출되지 않습니다.

lamports만 받은 주소는 사용 중인 것으로 간주되지 않으며, 실제로 생성된 Raydium 풀만 해당됩니다.

## CLMM 졸업 및 포지션 열기 {% #graduating-and-opening-clmm-positions %}

SDK는 버킷의 온체인 상태로부터 졸업과 모든 포지션 열기를 순서가 정해진 트랜잭션 목록으로 구성합니다.

{% code-tabs-imported from="genesis/graduate_to_raydium_clmm_v2" frameworks="umi" filename="graduateToRaydiumClmmV2" /%}

예제는 네 가지 SDK 헬퍼를 사용합니다.

| 헬퍼 | 기능 |
|--------|--------------|
| `checkClmmLaunchReadiness` | `error` 및 `warning` 검사를 반환하는 RPC 사전 점검: `amm-config`, `pool-seed-index`, `start-price`, `quote-funding`, `graduation-amounts`, `deployment-simulation`, `base-rollover`, `graduation-rent` |
| `fetchClmmGraduationContext` | 버킷을 가져오고 체인 상태로부터 민트, 풀 계정, 버킷 서명자 계정을 도출 |
| `buildClmmGraduationPlan` | `transactions` 반환: 졸업 + 처음 2개 포지션 열기, 이후 트랜잭션당 최대 3개 포지션 열기. 각 트랜잭션에는 컴퓨트 유닛 한도와 새 포지션 NFT 민트 서명자가 포함됨 |
| `buildClmmPostGraduationCrank` | CLMM 버킷에 대한 `triggerBehaviorsV2`(베이스 토큰 롤오버)와 `sweepRaydiumClmmBucketSignerV2` |

### 졸업 트랜잭션 크기와 조회 테이블 {% #graduation-transaction-size-and-lookup-tables %}

졸업 트랜잭션은 레거시 트랜잭션에 들어가지 않으므로, [주소 조회 테이블](/ko/dev-tools/umi/toolbox/address-lookup-table)을 사용하는 v0 트랜잭션으로 전송해야 합니다. Solana의 64개 항목 명령어 트레이스 제한 때문에 한 트랜잭션에는 졸업과 포지션 열기 두 개까지만 들어가며, 포지션 열기만 있는 트랜잭션에는 세 개가 들어갑니다. SDK가 공급된 금액으로부터 졸업 틱을 예측하므로, 졸업이 처리되기 전에 모든 계정을 도출할 수 있습니다.

### 졸업과 포지션 열기로 온체인에서 변경되는 사항 {% #what-graduation-and-position-opens-change-onchain %}

졸업과 포지션 열기는 두 단계에 걸쳐 CLMM 버킷을 업데이트합니다.

- `graduateToRaydiumClmmV2`는 짝지어진 베이스 토큰을 이미 쿼트 토큰을 보유한 버킷 서명자로 옮기고, 런칭 가격으로 풀을 생성한 뒤, `poolState`, `graduationTick`, `graduatedBaseTokenAmount`, `graduatedQuoteTokenAmount`를 기록합니다.
- 각 `openRaydiumClmmPositionV2`는 다음 포지션을 순서대로 열고, 해당 포지션 NFT를 `positionNftOwner`에게 발행하며, `positionsOpened`를 증가시킵니다. 예산으로 공급되는 유동성이 0인 포지션은 건너뛰지만 개수에는 포함됩니다.
- 마지막 포지션 열기가 `graduateCondition`을 트리거하여 [`TimeRelative` 조건](/ko/smart-contracts/genesis/conditions#opening-claims-at-raydium-graduation)에서 `BucketTimes.Graduate`를 사용할 수 있게 됩니다. 그 후 의존하는 버킷에 대해 `triggerConditionsV2`를 실행하세요.

### CLMM 버킷의 졸업 후 크랭크 {% #post-graduation-crank-for-clmm-buckets %}

마지막 포지션이 열린 후 두 개의 무허가 명령어가 정리 작업을 합니다. CLMM 버킷에 대한 `triggerBehaviorsV2`는 `BaseTokenRollover`를 실행하여 졸업에서 짝지어지지 않은 베이스 할당량을 옮깁니다. `sweepRaydiumClmmBucketSignerV2`는 Raydium이 가져가지 않은 토큰(대부분 반올림 및 틱 정렬 잔여분)을 버킷 서명자에서 `positionNftOwner` 지갑으로 보냅니다. 두 명령어 모두 모든 포지션이 열릴 때까지 `InvalidBucketState`로 실패합니다.

## 최종화 후 CLMM 버킷 수정하기 {% #amending-a-clmm-bucket-after-finalization %}

`updateRaydiumClmmBucketV2PostFinalize`를 사용하면 Genesis 권한자가 판매가 진행되는 동안 졸업 전까지 풀 배포 방식을 변경할 수 있습니다.

| 필드 | Genesis 권한자 | 백엔드 서명자 |
|-------|-------------------|----------------|
| `poolSeedIndex` | 예 | 예 |
| `positions` (새 계획, 추가 시점과 동일한 검증) | 예 | 아니요 (`BackendSignerSeedIndexOnly`) |
| `collectFeeOn` | 예 | 아니요 |
| `dynamicFeeConfigAction` (`0` 유지, `1` 비활성화, `2` 전달한 계정으로 설정) | 예 | 아니요 |

할당량, 시작 조건, 자금 공급, AmmConfig, `positionNftOwner`는 최종화 후에 변경할 수 없습니다. 시작 조건이 충족되면 무허가 졸업이 수정보다 먼저 처리될 수 있으므로, 수정을 졸업과 함께 번들로 보내거나 백엔드 서명자를 설정하여 자신의 백엔드만 졸업시킬 수 있도록 하세요.

## SDK 헬퍼 없이 CLMM 명령어 구성하기 {% #building-clmm-instructions-without-the-sdk-helpers %}

CLMM 명령어를 직접 구성하거나 `0.43.5`보다 오래된 SDK를 사용하는 호출자는 계정 목록 변경 두 가지를 반영해야 합니다.

- 풀이 무허가 `CreateCustomizablePoolV2`로 생성되므로, `graduateToRaydiumClmmV2`는 더 이상 Raydium `permission` 계정을 받지 않습니다. `raydiumSigner` 이후의 계정은 한 칸씩 앞으로 이동하며, `deriveRaydiumClmmPoolAccounts`는 더 이상 `permission`을 반환하지 않고, `checkClmmLaunchReadiness`에는 더 이상 `permission-account` 검사가 없습니다.
- `openRaydiumClmmPositionV2`에는 `deriveRaydiumClmmPositionAccounts`가 반환하는 풀의 `TickArrayBitmapExtension` 계정(`tickArrayBitmapExtension`)이 필요합니다. 잘못된 주소는 `InvalidTickArrayBitmapExtension`으로 실패합니다.

업데이트 명령어는 `collectFeeOn`을 선택적 `u8`(`null`이면 저장된 값 유지)로, `dynamicFeeConfigAction`을 바이트로 인코딩합니다. `dynamicFeeConfig` 계정은 액션이 `2`일 때만 전달하세요. SDK의 `DYNAMIC_FEE_ACTION_*` 상수를 사용하세요.

## 일반적인 Raydium CLMM 오류 {% #common-raydium-clmm-errors %}

Raydium CLMM 오류는 잘못된 포지션 계획, 너무 이르거나 이미 사용 중인 풀 주소에서 시도한 졸업, 또는 잘못된 서명자의 수정을 나타냅니다.

| 오류 | 원인 | 해결 방법 |
|-------|-------|------------|
| `InvalidPositionShareBps` | 비율의 합이 10,000 bps가 아니거나, 범위에 잘못된 토큰이 공급되거나, 자금이 공급되는 측이 100 bps 미만임 | `clmmPositionsFromValueShares`로 계획 작성 |
| `ExcessivePlanResidue` | 계획이 자금의 10% 이상을 배포되지 않은 채로 남김 | 각 범위의 자금을 범위 형태에 맞추기. SDK 헬퍼가 비율을 도출하도록 함 |
| `InvalidTickRange`, `InvalidPositionCount` | 하한이 상한보다 작지 않거나, 계획의 포지션이 0개 또는 8개 초과 | 계획 수정 |
| `InvalidPoolSeedIndex` | 시드 인덱스 `0` | `1`~`65534` 범위의 인덱스 사용 |
| `GraduationNotStarted` | `startCondition`이 충족되지 않음 | 대기. `TimeRelative` 시작이면 먼저 `triggerConditionsV2` 실행 |
| `InvalidAmount` | 아직 쿼트 토큰이나 시작 가격이 없거나, 짝지을 베이스 토큰 양이 `baseTokenAllocation`보다 큼 | 먼저 판매 버킷에 대해 `triggerBehaviorsV2` 실행. 부족한 할당량은 `finalizeV2` 이후에 수정할 수 없음 |
| 풀 생성 단계에서 졸업 실패 | 시드 인덱스에 다른 풀이 이미 존재함 | `repointToSeedIndex`로 다시 지정([풀 시드 인덱스](#raydium-clmm-pool-seed-index) 참조) |
| `PoolNotGraduated` | 졸업 전에 포지션 열기를 전송함 | 졸업을 먼저 또는 같은 트랜잭션에서 전송 |
| `AllPositionsOpened` | 모든 포지션이 이미 열림 | 졸업 후 크랭크 진행 |
| `InvalidBucketState` | 모든 포지션이 열리기 전에 롤오버나 스윕을 전송함 | 남은 포지션을 먼저 열기 |
| `BucketAlreadyGraduated` | 풀이 생성된 후의 업데이트 또는 수정 | 배포 방식을 더 이상 변경할 수 없음 |
| `BackendSignerSeedIndexOnly` | 백엔드 서명자가 시드 인덱스 외의 항목을 수정하려 함 | Genesis 권한자로 서명 |
| `MissingBackendSigner` | 버킷에 설정된 백엔드 서명자가 서명하지 않음 | `buildClmmGraduationPlan`에 `backendSigner` 전달 |
| `InvalidTickArrayBitmapExtension` | 포지션 열기에서 `tickArrayBitmapExtension`이 잘못되었거나 누락됨 | `deriveRaydiumClmmPositionAccounts`로 도출하거나 SDK 업그레이드 |
| `InvalidCollectFeeOn`, `InvalidDynamicFeeConfig` | 수수료 설정이 범위를 벗어났거나, `dynamicFeeConfig` 계정이 액션과 일치하지 않음 | `CollectFeeOn` 및 `DYNAMIC_FEE_ACTION_*` 상수 사용 |

## 빠른 참조 {% #quick-reference %}

| 항목 | 값 |
|------|-------|
| Genesis 프로그램 | `GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B` |
| Raydium CLMM (메인넷) | `CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK` |
| Raydium CLMM (데브넷) | `DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH` |
| 버킷 PDA 시드 | `"raydium_clmm_v2"`, Genesis 계정, `bucketIndex` (`u8`) |
| 풀 PDA 시드 | `"pool"`, AmmConfig, 토큰 0 민트, 토큰 1 민트, `poolSeedIndex` (`u16`, 리틀 엔디언) (Raydium CLMM 프로그램) |
| 버킷당 포지션 수 | 1~8 |
| 풀 생성 비용 | SPL Token 민트 기준 약 0.064 SOL 렌트 (`clmmGraduationRentLamports`). Raydium 수수료 없음 |
| 포지션 열기 비용 | 최대 약 0.166 SOL (`clmmPositionRentWorstCase`) |
| 트랜잭션 | 졸업 + 2개 포지션 열기, 이후 트랜잭션당 3개 포지션 열기. 주소 조회 테이블을 사용하는 v0 |
| JS SDK | `@metaplex-foundation/genesis@0.44.0` |
| 마지막 검증일 | 2026-12-14 |

## 참고 사항 {% #notes %}

- 졸업, 포지션 열기, 베이스 토큰 롤오버, 스윕은 무허가입니다. 백엔드 서명자가 설정된 경우 졸업과 모든 포지션 열기에 공동 서명해야 하며, 롤오버와 스윕에는 필요하지 않습니다. 키퍼나 백엔드에서 실행하세요. 자동으로 일어나는 일은 없습니다.
- Genesis는 CLMM 유동성을 잠그지 않습니다. `positionNftOwner` 지갑은 Raydium을 통해 유동성을 인출하고 거래 수수료를 수집할 수 있습니다. Genesis에는 CLMM 수수료 수집 명령어가 없습니다.
- Raydium 측의 풀 생성은 무허가이므로 풀 시드 인덱스가 선점될 수 있습니다. 졸업 전에 `checkClmmLaunchReadiness`로 확인하세요.
- 데브넷에서는 `checkClmmLaunchReadiness`, `fetchClmmGraduationContext`, `findAvailableClmmPoolSeedIndex`, `deriveRaydiumClmmPoolAccounts`에 `{ env: 'devnet' }`을 전달하고, 데브넷 AmmConfig를 사용하세요.
- `RaydiumClmmLP` 자금 흐름으로 [Metaplex API](/ko/api/create-launch)를 통해 생성한 런칭은 계정에 CLMM이 활성화되어 있지 않으면 `403`을 반환합니다. 이 페이지의 프로그램 및 SDK 경로에는 이러한 제한이 없습니다.
- 이 페이지의 예제는 `@metaplex-foundation/genesis@0.44.0`에 대해 타입 검사되었으며, 예제 포지션 계획은 SDK의 계획 시뮬레이션으로 검증되었습니다. JavaScript SDK 참조는 [Genesis JavaScript SDK](/ko/smart-contracts/genesis/sdk/javascript)를 확인하세요. Metaplex Foundation이 관리합니다.
- 프로그램은 CLMM 졸업에서 Token-2022 베이스 민트를 허용하며, 포지션 NFT는 기존 SPL Token 프로그램을 그대로 사용합니다. SDK 0.44.0 헬퍼 `fetchClmmGraduationContext`, `buildClmmGraduationPlan`, `buildClmmPostGraduationCrank`는 기존 SPL Token 계정을 도출하므로 Token-2022 베이스 민트에서는 작동하지 않습니다. 인스트럭션을 직접 빌드하는 경우 `graduateToRaydiumClmmV2`, `openRaydiumClmmPositionV2`, `triggerBehaviorsV2`, `sweepRaydiumClmmBucketSignerV2`에 `baseTokenProgram`을 전달하고, 다음 계정을 Token-2022 프로그램으로 도출하세요: `genesisBaseTokenAccount`(졸업), `bucketSignerBaseTokenAccount`(졸업, 포지션 오픈, 스윕), `positionNftOwnerBaseTokenAccount`(스윕). 작동 예제는 없으며, 이 방법은 실행해 보지 않았습니다. [SDK 헬퍼 없이 CLMM 명령어 만들기](#building-clmm-instructions-without-the-sdk-helpers)에서 다루는 것은 계정 목록의 다른 두 가지 변경 사항이며 Token-2022는 다루지 않습니다. [Token-2022 베이스 민트](/smart-contracts/genesis/sdk/javascript#token-2022-base-mints)를 참조하세요.

## FAQ {% #faq %}

### Genesis에서 Raydium CPMM 졸업과 Raydium CLMM 졸업의 차이점은 무엇인가요?

CPMM 졸업은 상수곱(constant-product) 풀을 생성하고 LP 토큰을 잠금, 소각, 또는 청구 정책에 따라 Genesis에 보관합니다. CLMM 졸업은 집중 유동성 풀을 생성하고 최대 8개의 가격 범위 포지션을 열며, 포지션 NFT는 `positionNftOwner` 지갑으로 전송됩니다. Genesis는 CLMM 유동성을 잠그지 않습니다.

### CLMM 졸업 후 유동성이 잠기나요?

아니요. 열린 각 포지션은 버킷의 `positionNftOwner`로 전송되는 Raydium 포지션 NFT이며, 해당 지갑은 Raydium을 통해 유동성을 인출하고 거래 수수료를 수집할 수 있습니다. 유동성을 반드시 잠가야 한다면 LP 잠금 스케줄 또는 `burnLp`와 함께 [CPMM 버킷](/ko/smart-contracts/genesis/raydium-cpmm-graduation)을 사용하세요.

### Raydium CLMM 졸업 비용은 얼마인가요?

풀 생성 비용은 계정 렌트뿐이며, SPL Token 민트 기준 약 0.064 SOL입니다. Raydium 풀 생성 수수료는 없습니다. 각 포지션에는 렌트와 포지션 NFT의 Token Metadata 수수료로 최대 약 0.166 SOL이 듭니다. `deferPoolCreationCost`가 `true`가 아니면 `addRaydiumClmmBucketV2`의 지불자가 풀 생성 비용을 미리 충당하며, `buildClmmGraduationPlan`은 각 포지션 열기 비용을 보충하는 `payer`를 전달합니다.

### 다른 사람이 내 풀 시드 인덱스에 풀을 먼저 생성하면 어떻게 되나요?

버킷이 사용 가능한 인덱스를 가리킬 때까지 졸업이 실패합니다. `checkClmmLaunchReadiness`가 충돌을 보고하고, `findAvailableClmmPoolSeedIndex`가 사용 가능한 인덱스를 찾으며, `repointToSeedIndex`를 지정한 `buildClmmGraduationPlan`이 같은 트랜잭션에서 버킷을 수정하고 졸업시킵니다. 수정에는 Genesis 권한자 또는 버킷의 백엔드 서명자가 서명할 수 있습니다.

### Metaplex API를 통해 런칭을 Raydium CLMM으로 졸업시킬 수 있나요?

[create-launch 엔드포인트](/ko/api/create-launch)는 `RaydiumClmmLP` 자금 흐름을 받지만, 계정에 CLMM 런칭이 활성화되어 있지 않으면 `403`을 반환합니다. 이 페이지의 Genesis 프로그램 및 JavaScript SDK 명령어에는 이러한 제한이 없습니다.
