---
title: 창작자 보상 청구
metaTitle: Metaplex API - 창작자 보상 청구 | REST API | Metaplex
description: 단일 API 호출로 지갑의 모든 Genesis 본딩 커브 및 Raydium 버킷에서, 또는 genesisAccount로 지정한 하나의 런칭에서 누적된 창작자 보상을 청구합니다. 서명할 준비가 된 Solana 트랜잭션을 반환합니다.
method: POST
created: '04-23-2026'
updated: '12-29-2026'
keywords:
  - Genesis API
  - claim creator rewards
  - creator fees
  - claimCreatorRewards
  - v1/creator-rewards/claim
  - payer
  - genesisAccount
about:
  - API endpoint
  - Creator rewards
  - Bonding curve fees
  - Raydium CPMM fees
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
  - Bash
---

지갑이 자격이 있는 모든 Genesis 본딩 커브와 Raydium CPMM 버킷의 누적된 창작자 보상을 단일 호출로 청구하며, 요청에 `genesisAccount`를 지정하면 하나의 런칭에서 청구합니다. 엔드포인트는 지갑(또는 지정된 `payer`)이 서명하고 제출해야 하는 base64 인코딩된 Solana 트랜잭션 목록을 반환합니다. {% .lead %}

{% callout type="note" title="SDK 래퍼 사용 가능" %}
대부분의 통합자는 Genesis JavaScript SDK의 [`claimCreatorRewards`](/ko/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)를 사용해야 합니다 — 트랜잭션을 역직렬화하고 오류 파싱을 처리하며, 서명을 위해 [Umi 신원](/ko/dev-tools/umi/getting-started#지갑-연결)에 직접 연결됩니다. SDK에 의존할 수 없는 경우, 또는 SDK가 아직 지원하지 않는 [하나의 런칭에서 청구](#claim-creator-rewards-from-one-launch)를 하는 경우에만 이 엔드포인트를 직접 호출하세요.
{% /callout %}

## Summary

`POST /v1/creator-rewards/claim`은 한 번의 호출로 지갑의 모든 본딩 커브 및 Raydium CPMM 버킷에서, 또는 요청에 `genesisAccount`를 설정한 경우 하나의 런칭의 버킷에서 누적된 창작자 보상을 청구하는 데 필요한 Solana 트랜잭션을 반환합니다.

- **집계** — 한 번의 요청으로 모든 자격 있는 버킷을 청구하거나, `genesisAccount`를 지정하면 하나의 런칭의 버킷만 청구합니다; 청구는 가능한 한 적은 트랜잭션으로 묶입니다
- **서명** — 응답은 지갑(또는 선택적 `payer`)이 서명하고 제출해야 하는 base64 인코딩된 Solana 트랜잭션입니다
- **오류** — 누적된 것이 없으면 HTTP `400` `"No rewards available to claim"`를 반환합니다; 호출자는 빈 배열이 아니라 오류로 분기해야 합니다
- **SDK 래퍼** — [`claimCreatorRewards`](/ko/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)는 역직렬화, 타입화된 오류, Umi 서명을 처리합니다

## 엔드포인트

```
POST /v1/creator-rewards/claim
```

| 환경 | 베이스 URL |
|-------------|----------|
| Devnet & Mainnet | `https://api.metaplex.com` |

## 요청 본문

| 필드 | 타입 | 필수 | 설명 |
|-------|------|----------|-------------|
| `wallet` | `string` | 예 | 청구할 창작자 수수료 지갑의 base58 인코딩된 공개 키. 이는 버킷에서 `creatorFeeWallet`로 설정된 지갑 — 또는 오버라이드가 구성되지 않은 경우 런칭 지갑입니다. 청구 금액은 이 지갑으로 지급됩니다. `payer`를 생략하면 이 지갑이 트랜잭션에 서명하므로, `wallet`이 서명할 수 없는 경우(예: 에이전트의 지갑) `payer`를 전달하세요. 모두 0인 주소(`11111111111111111111111111111111`)는 거부됩니다. |
| `genesisAccount` | `string` | 아니요 | 하나의 런칭에 대한 base58 인코딩된 [Genesis 계정](/ko/smart-contracts/genesis). [`POST /launches/create`](/ko/api/create-launch)의 `genesisAccount` 또는 [`GET /launches`](/ko/api/list-launches)의 `genesisAddress`입니다. 지정하면 엔드포인트는 해당 런칭의 창작자 수수료(`wallet`에 지급하는 본딩 커브 및 Raydium CPMM 버킷)만 청구합니다. 생략하면 `wallet`에 지급하는 모든 런칭에서 청구합니다. 필드는 `genesisAccount`로 보내세요. `genesisAddress`가 포함된 본문은 거부됩니다. |
| `network` | `string` | 아니요 | `'solana-mainnet'` (기본값) 또는 `'solana-devnet'`. |
| `payer` | `string` | 아니요 | 반환된 트랜잭션에 서명하고 그 수수료와 계정 임대료를 부담하는 base58 인코딩된 공개 키. 생략 시 기본값은 `wallet`입니다. 모두 0인 주소는 거부됩니다. |
| `transactionVersion` | `number` | 아니요 | `0`(기본값)은 버전 0 트랜잭션을 빌드합니다. `1`은 [Solana V1 트랜잭션](/ko/dev-tools/umi/guides/migrate-to-transaction-v1)을 빌드합니다. V1은 최대 4,096바이트를 담을 수 있고 Address Lookup Tables를 사용할 수 없으므로, 요청이 더 적은 수의 트랜잭션을 반환할 수 있습니다. Umi 1.6 이상은 V1 트랜잭션을 읽고 서명할 수 있으며, `@solana/web3.js` 1.99 이상의 1.x 릴리스가 필요합니다. 이 `@solana/web3.js` 릴리스는 단독으로도 읽을 수는 있지만 서명할 수 없으며, 그 이전 릴리스는 읽을 수도 없습니다. V1을 요청하기 전에 서명할 지갑이 V1을 지원하는지 확인하세요. `solana-mainnet`과 `solana-devnet`에서 사용할 수 있습니다. |

### `payer`를 설정하는 시기

창작자 수수료 지갑이 SOL을 보유하고 있지 않을 때(예: 에이전트 PDA 또는 콜드 지갑) `payer`를 다른 지갑으로 설정하세요. `payer`는 반환된 트랜잭션에 서명해야 하므로, 일반적으로 창작자를 대신해 청구를 제출하는 지갑입니다. 창작자 수수료 수령자는 청구된 SOL을 계속 받습니다 — `payer`는 수수료와 임대료만 부담합니다.

### 하나의 런칭에서 창작자 보상 청구 {% #claim-creator-rewards-from-one-launch %}

`wallet`에 지급하는 모든 런칭 대신 단일 런칭의 창작자 수수료를 청구하려면 `genesisAccount`를 설정하세요. 그러면 엔드포인트는 해당 런칭의 본딩 커브 및 Raydium CPMM 버킷 중 창작자 수수료 지갑이 `wallet`인 버킷에 대해서만 청구를 빌드합니다. 응답 형태는 동일합니다.

```bash
curl -X POST https://api.metaplex.com/v1/creator-rewards/claim \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "CREATOR_FEE_WALLET_ADDRESS_HERE",
    "genesisAccount": "GENESIS_ACCOUNT_ADDRESS_HERE",
    "network": "solana-mainnet"
  }'
```

{% callout type="note" title="SDK를 통한 단일 런칭 청구" %}
Genesis SDK의 [`claimCreatorRewards`](/ko/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)는 아직 `genesisAccount`를 보내지 않습니다(`@metaplex-foundation/genesis` 0.44.0은 `wallet`, `network`, `payer`를 보냅니다). 지원되기 전까지는 하나의 런칭에서 청구하려면 엔드포인트를 직접 호출하세요.
{% /callout %}

## 요청 예시

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi,curl,cli" defaultFramework="umi" /%}

## 성공 응답

```json
{
  "data": {
    "transactions": ["<base64 transaction>", "<base64 transaction>"],
    "blockhash": {
      "blockhash": "ERKYmtrmNSKaw3VpnFYAfK3jvWGnd15Nf9kJxZqJ7JHx",
      "lastValidBlockHeight": 445407640
    }
  }
}
```

| 필드 | 타입 | 설명 |
|-------|------|-------------|
| `data.transactions` | `string[]` | base64 인코딩된 Solana 트랜잭션. 각각을 역직렬화하고, payer(및 별도의 서명자인 경우 창작자 수수료 지갑)가 서명한 후 제출해야 합니다. |
| `data.blockhash.blockhash` | `string` | 트랜잭션이 작성된 최근 블록해시. 이를 `confirmTransaction`과 함께 사용하세요 — 새로 가져온 블록해시로 대체하지 마세요. |
| `data.blockhash.lastValidBlockHeight` | `number` | 블록해시가 만료되는 슬롯 높이. |

{% callout type="note" %}
API는 청구를 가능한 한 적은 트랜잭션으로 묶으므로, 한 번의 요청이 트랜잭션 하나 또는 여러 개를 반환할 수 있으며, `transactionVersion: 1`에서는 트랜잭션 하나에 더 많은 청구가 들어갑니다. 순차적으로 제출하세요; 순서는 중요하지 않습니다.
{% /callout %}

## 오류 응답

오류는 아래 형태로 반환됩니다. 예상된 거부는 `400`으로 응답하고, 그 외 모든 오류는 `Failed to claim creator rewards`와 함께 `500`으로 응답하며, 내부 오류는 서버에 기록되고 반환되지 않습니다:

```json
{ "error": { "message": "No rewards available to claim" } }
```

### 알려진 오류 메시지

| 메시지 | HTTP | 원인 |
|---------|------|-------|
| `No rewards available to claim` | `400` | 지갑에 어떤 버킷에서도 누적되어 미청구된 창작자 보상이 없습니다. `genesisAccount`를 지정하면 해당 런칭의 버킷만 확인합니다. 빈 `transactions` 배열 대신 반환되므로, 호출자는 이를 비예외적인 결과로 처리해야 합니다. |
| `✖ Invalid wallet address` | `400` | `wallet`이 유효한 base58 Solana 공개 키가 아닙니다. 잘못된 입력에는 문제마다 `✖` 한 줄씩 사람이 읽을 수 있는 요약이 반환됩니다. |
| `✖ Wallet cannot be the all-zero address` | `400` | `wallet`이 `11111111111111111111111111111111`입니다. |
| `✖ Payer cannot be the all-zero address` | `400` | `payer`가 `11111111111111111111111111111111`입니다. |
| `✖ Invalid genesis account address` | `400` | `genesisAccount`가 유효한 base58 Solana 공개 키가 아닙니다. |
| `✖ Name the launch with genesisAccount, not genesisAddress` | `400` | 본문이 `genesisAddress`를 보냅니다. 필드 이름을 `genesisAccount`로 바꾸세요. 엔드포인트는 모든 런칭에서 청구하는 대신 이를 거부합니다. |
| `genesisAccount is not a genesis account on <network>` | `400` | 해당 네트워크에서 `genesisAccount`에 있는 것이 Genesis 계정이 아닙니다: 계정이 없거나, 소유자가 다르거나, 계정 유형이 다릅니다. |
| `This launch pays no creator fees to this wallet` | `400` | `genesisAccount`로 지정한 런칭의 어떤 버킷도 `wallet`에 지급하지 않습니다. V1 Genesis 계정의 런칭도 이 메시지를 받습니다. |
| `Invalid JSON body` | `400` | 본문이 올바른 JSON이 아닙니다. |
| `Not enough SOL to cover network fees` | `400` | 지갑이 청구 트랜잭션의 수수료를 감당할 수 없습니다. |
| 프로그램 또는 클러스터의 오류 | `400` | Solana 프로그램이 청구를 거부했거나, 시뮬레이션이 실패했거나, 계정이 존재하지 않거나, 주소가 잘못된 유형의 계정을 가리킵니다(`The account at the provided address [...] is not of the expected type [...]`). |
| `Failed to claim creator rewards` | `500` | 그 외 모든 오류. 2026년 12월 이전에는 이러한 오류가 내부 오류 텍스트와 함께 `400`으로 응답했습니다. |

{% callout type="warning" title="보상 없음은 빈 배열이 아닌 400" %}
지갑에 청구할 것이 없을 때(`genesisAccount`를 지정한 경우에는 해당 런칭에 청구할 것이 없을 때) 엔드포인트는 HTTP `400`과 `No rewards available to claim` 메시지를 반환합니다 — `transactions: []`를 포함한 `200`을 반환하지 **않습니다**. 호출자는 오류를 잡거나(또는 `response.status`와 `body.error.message`를 검사하고) 이를 실패가 아닌 "할 일 없음" 사례로 처리해야 합니다. SDK는 이를 타입화된 `GenesisApiError`로 표면화합니다; [오류 처리](/ko/smart-contracts/genesis/creator-fees#handling-the-no-rewards-case)를 참조하세요.
{% /callout %}

## 참고 사항

- `genesisAccount`를 지정한 경우 `No rewards available to claim`은 해당 런칭의 버킷에 `wallet`에 대해 누적된 것이 없다는 뜻이며, 지갑은 다른 런칭에서 여전히 보상을 가질 수 있습니다.
- 엔드포인트는 버킷 수준에서 멱등적입니다 — 성공적인 청구 직후에 다시 호출하면 새 수수료가 누적될 때까지 `No rewards available to claim`을 반환합니다.
- 반환된 트랜잭션은 `data.blockhash`의 블록해시를 사용합니다. 확인이 ~60–90초 이상 걸리면 블록해시가 만료되며, 새로운 트랜잭션 세트를 얻기 위해 호출을 반복해야 합니다.
- 창작자 보상은 매 스왑(본딩 커브)과 LP 거래 활동(Raydium CPMM)에서 누적됩니다 — 이 엔드포인트는 둘 다 집계합니다. 기본 누적 메커니즘과 버킷별 페치 헬퍼는 [Genesis 본딩 커브의 창작자 수수료](/ko/smart-contracts/genesis/creator-fees)를 참조하세요.
- 창작자 수수료 지갑은 버킷 생성 시 `creatorFeeWallet`을 통해 설정되며, 커브가 활성화된 후에는 변경할 수 없습니다.
- Launch Pool 및 프리세일 런칭은 창작자 보상이 기본적으로 꺼져 있으므로, `creatorFee`를 활성화하여 런칭을 만들지 않으면 해당 Raydium CPMM 풀에는 창작자 보상이 누적되지 않습니다. [Launch Pool 및 프리세일의 창작자 보상](/ko/api/create-launch#creator-rewards-on-launch-pool-and-presale)을 참조하세요.

## 권장: SDK 사용

이 엔드포인트를 직접 호출하는 대신 `@metaplex-foundation/genesis`의 [`claimCreatorRewards`](/ko/smart-contracts/genesis/sdk/api-client#claim-creator-rewards)를 사용하세요. 단, 하나의 런칭에서 청구하는 경우는 예외입니다. SDK는 아직 `genesisAccount`를 보내지 않으므로 이 예제는 `wallet`에 지급하는 모든 런칭에서 청구합니다:

{% code-tabs-imported from="genesis/api_claim_creator_rewards" frameworks="umi" filename="claimCreatorRewards" /%}

전체 SDK 표면에 대해서는 [API 클라이언트](/ko/smart-contracts/genesis/sdk/api-client) 페이지를, 엔드투엔드 청구 가이드에 대해서는 [창작자 수수료](/ko/smart-contracts/genesis/creator-fees)를 참조하세요.
