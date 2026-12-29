---
title: 에이전트 파이낸스 - AI 에이전트의 자본화 및 거버넌스
metaTitle: 에이전트 파이낸스 - Solana에서 AI 에이전트 자본화 및 거버넌스 | Metaplex
description: Metaplex의 AI 에이전트가 Asset Signer PDA 지갑과 이그제큐티브 위임을 통해 자금을 보유하고 지출하는 방법. 에이전트 토큰 생성은 종료되었으며, 기존 에이전트 토큰은 계속 작동합니다.
keywords:
  - agent finance
  - agent token
  - AI agent capitalization
  - AI agent governance
  - autonomous agent economy
  - AgentIdentityV2
about:
  - Agent Finance
  - Agent Tokens
  - Solana
proficiencyLevel: Beginner
created: '04-13-2026'
updated: '12-21-2026'
faqs:
  - q: 에이전트 파이낸스란 무엇인가요?
    a: 에이전트 파이낸스는 자율 AI 에이전트가 자체 자금을 어떻게 보유하고, 지출하고, 거버넌스하는지를 다룹니다. Metaplex에서는 등록된 각 에이전트가 Asset Signer PDA 지갑을 가지며, 자산 소유자가 실행 위임을 통해 그 지갑에서 누가 지출할 수 있는지를 관리합니다.
  - q: 에이전트 파이낸스는 에이전트 커머스와 어떻게 다른가요?
    a: 에이전트 파이낸스는 트레저리와 그 트레저리에서 누가 지출할 수 있는지를 포함해, 에이전트가 어떻게 자금을 조달하고 거버넌스되는지를 다룹니다. 에이전트 커머스는 에이전트가 어떻게 수익을 얻고 경제 활동을 생성하는지를 다룹니다. 둘은 동일한 에이전트 신원, PDA 지갑, EIP-8004 메타데이터를 공유합니다.
  - q: 에이전트의 지갑은 어떻게 파생되나요?
    a: 에이전트의 운영 지갑은 Asset Signer입니다 — 시드 ["mpl-core-execute", asset]에서 파생된 MPL Core PDA입니다. 개인 키는 없습니다. 지갑은 SOL, SPL 토큰 및 기타 자산을 보유할 수 있으며 Core의 Execute 라이프사이클 훅을 통해서만 제어됩니다.
---

Metaplex에서의 에이전트 파이낸스는 자율 AI 에이전트가 자체 자금을 어떻게 보유하고, 지출하고, 거버넌스하는지를 다룹니다. 등록된 각 에이전트는 Core 자산에서 파생된 지갑을 가지며, 그 지갑에서 누가 지출할 수 있는지는 자산 소유자가 결정합니다. {% .lead %}

## 요약

에이전트 파이낸스는 AI 에이전트가 어떻게 자본화되고 거버넌스되는지를 다룹니다. Metaplex 스택은 에이전트 신원, Core 자산에서 파생된 Asset Signer PDA 지갑, 그리고 그 지갑에서 누가 지출할지를 관리하는 실행 위임을 제공합니다.

- **에이전트 신원**: [`mpl-agent-identity`](/smart-contracts/mpl-agent/identity)를 통해 온체인으로 등록하여 Core 자산에 바인딩된 [`AgentIdentityV2`](/smart-contracts/mpl-agent/identity) PDA와 EIP-8004 메타데이터 문서를 생성
- **Asset Signer PDA**: 에이전트의 지갑은 [MPL Core](/smart-contracts/core)에 의해 시드 `["mpl-core-execute", asset]`에서 파생됩니다 — 개인 키 없음, Core의 Execute 라이프사이클 훅을 통해서만 제어
- **이그제큐티브 위임**: [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools)를 통해 자산 소유자는 오프체인 이그제큐티브가 트레저리 운영에 서명하도록 승인하고, 자산별로 이를 취소할 수 있습니다
- **에이전트 토큰**: 에이전트 토큰 생성은 종료되었으며, 기존 에이전트 토큰은 계속 작동합니다([에이전트 토큰 생성은 종료되었습니다](#agent-tokens-are-retired) 참조)

{% callout type="note" title="에이전트 파이낸스 vs. 에이전트 커머스" %}
**에이전트 파이낸스**는 에이전트가 어떻게 *자본화되고 거버넌스되는지* — 트레저리와 그 트레저리에서 누가 지출할 수 있는지 — 에 관한 것입니다. **[에이전트 커머스](/agents/agent-commerce)**는 에이전트가 어떻게 *경제 활동*을 생성하는지 — 서비스 비용 지불, 다른 에이전트와의 거래, 생산적인 작업으로 수익 획득 — 에 관한 것입니다. 이 페이지는 에이전트 파이낸스를 다룹니다.
{% /callout %}

## Metaplex 에이전트 파이낸스 프리미티브

에이전트 파이낸스의 모든 레이어는 Metaplex 프리미티브로 제공됩니다 — 온체인 신원, Asset Signer 지갑, 이그제큐티브 위임:

| 프리미티브 | 위치 | 가능한 기능 |
|-----------|----------------|-----------------|
| **온체인 신원** | 시드 `["agent_identity", asset]`의 [`AgentIdentityV2`](/smart-contracts/mpl-agent/identity) PDA | 지갑과 특정 등록된 에이전트 간의 검증 가능한 바인딩 |
| **EIP-8004 메타데이터** | `agentMetadataUri`의 오프체인 JSON, `AgentIdentity` 플러그인에서 온체인으로 기록됨 | 거래 상대방이 단일 문서에서 에이전트의 신원과 서비스를 해석 |
| **Asset Signer (PDA 지갑)** | [MPL Core](/smart-contracts/core)에 의해 파생된 시드 `["mpl-core-execute", asset]` | SOL, 크리에이터 수수료 수익, 모든 SPL 토큰을 보유; 개인 키 없음 |
| **이그제큐티브 위임** | [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools)의 `ExecutionDelegateRecordV1` | 오프체인 운영자가 에이전트를 대신하여 크리에이터 수수료 청구 및 트레저리 운영에 서명; 자산별로 취소 가능 |

## 에이전트 토큰 생성은 종료되었습니다 {% #agent-tokens-are-retired %}

에이전트 토큰 생성은 종료되었습니다. metaplex.com은 더 이상 에이전트 토큰을 생성하지 않으며, Metaplex API는 `agent`를 포함한 런칭 요청에 `400`을 반환합니다([런칭 생성](/ko/api/create-launch#agent-launches) 참조). 기존 에이전트 토큰은 계속 거래되며, metaplex.com의 페이지와 소유자의 관리 기능도 그대로 유지됩니다. 에이전트의 토큰 민트는 `AgentIdentityV2`의 `agentToken` 필드에 남아 있으며, 읽는 방법은 [에이전트 데이터 읽기](/ko/agents/read-agent-data)에서 설명합니다.

에이전트의 ID가 `AgentIdentityV2` 계정이면 기존 Genesis 토큰을 에이전트에 연결하는 기능은 계속 작동합니다. 이 연결은 [`mpl-agent-identity`](/smart-contracts/mpl-agent/identity) 프로그램의 `setAgentTokenV1` 명령어이며, metaplex.com이나 Metaplex API를 사용하지 않습니다. CLI로 연결하는 방법은 [에이전트 토큰](/ko/dev-tools/cli/agents/set-agent-token)을 참조하세요. SDK로 연결하려면 아래 예제를 사용하세요.

### 토큰을 에이전트에 연결하기 {% #link-a-token-to-an-agent %}

`setAgentTokenV1`은 Genesis 계정에서 베이스 민트를 읽어 에이전트 ID에 `agentToken`으로 저장합니다. 프로그램은 다음 규칙을 적용합니다:

- 권한은 에이전트의 Asset Signer PDA여야 합니다. 이 PDA는 MPL Core `execute` 안에서만 서명할 수 있습니다
- Genesis 계정은 펀딩 모드가 `Mint`인 `GenesisAccountV2`여야 합니다
- 연결은 영구적이며, 에이전트는 하나의 토큰만 가질 수 있습니다. 연결을 해제하거나 변경하는 명령어는 없습니다. `execute`를 통한 두 번째 호출은 MPL Core의 `IncorrectAssetHashError`("Incorrect asset hash")로 실패하며, 트랜잭션 로그에는 `Agent Token already set`이 남습니다

프로그램은 누가 토큰을 런칭했는지 확인하지 않습니다.

ID가 이전 `AgentIdentityV1` 계정인 에이전트는 현재 연결할 수 없습니다. 프로그램이 해당 계정을 V2로 업그레이드하는 과정이 `Failed to reallocate account data`로 실패하기 때문입니다. 확인하려면 `mplx agents fetch` 출력의 `identityPda`로 `solana account <identityPda> -u mainnet-beta`를 실행하세요. devnet에서는 `-u devnet`을 지정하세요. `AgentIdentityV1`은 40바이트이고, `AgentIdentityV2`는 104바이트입니다.

`setAgentTokenV1`을 Core `execute`로 감싸고, Asset Signer PDA를 권한으로 지정하세요:

```typescript {% title="set-agent-token.ts" showLineNumbers=true %}
import { createNoopSigner, publicKey } from '@metaplex-foundation/umi';
import { execute, findAssetSignerPda } from '@metaplex-foundation/mpl-core';
import { setAgentTokenV1 } from '@metaplex-foundation/mpl-agent-registry';

const assetSignerPda = findAssetSignerPda(umi, { asset: agentAssetAddress });

await execute(umi, {
  asset: { publicKey: agentAssetAddress },
  collection: { publicKey: agentCollectionAddress },
  instructions: setAgentTokenV1(umi, {
    asset: agentAssetAddress,
    genesisAccount,
    authority: createNoopSigner(publicKey(assetSignerPda)),
  }),
}).sendAndConfirm(umi);
```

이 예제에서는 `umi`가 자산 소유자의 키페어로 `execute`에 서명합니다. MPL Core가 승인하지 않는 키페어는 `NoApprovalsError`로 실패합니다. `agentAssetAddress`는 에이전트의 Core 자산, `agentCollectionAddress`는 그 컬렉션, `genesisAccount`는 Genesis 계정입니다. 자산이 컬렉션에 속하지 않으면 `collection`을 생략하세요.

## 에이전트 트레저리

Asset Signer PDA는 SOL, 에이전트 자체의 토큰, 스테이블코인, NFT 및 기타 SPL 토큰을 보유할 수 있습니다. `ExecutionDelegateRecordV1`을 통해 에이전트의 이그제큐티브는 자율적으로 트레저리 자금을 배포할 수 있습니다: 컴퓨팅 비용 지불, 리소스 획득 또는 다른 프로토콜과의 상호작용 — 모두 Core의 Execute 훅을 통해, 자산별로 취소 가능한 권한으로 서명됩니다.

## Metaplex 에이전트 스택으로 빌드하기

Metaplex 에이전트 스택은 에이전트의 자금을 위한 신원, 실행 및 도구 구성 요소를 결합합니다.

| 도구 | 목적 | 링크 |
|------|---------|------|
| **`mpl-agent-identity`** | `AgentIdentityV2` PDA 및 EIP-8004 메타데이터 | [문서](/smart-contracts/mpl-agent/identity) |
| **`mpl-agent-tools`** | 이그제큐티브 프로필 및 실행 위임 레코드 | [문서](/smart-contracts/mpl-agent/tools) |
| **MPL Core** | Asset Signer PDA 및 Execute 라이프사이클 훅 | [문서](/smart-contracts/core) |
| **CLI** | 명령줄 에이전트 관리 | [Agents CLI](/dev-tools/cli/agents) |
| **Skill** | AI 코딩 에이전트 지식 베이스 | [문서](/agents/skill) |

## 참고 사항

이 참고 사항은 에이전트의 지갑과 기존 에이전트 토큰에 대한 제약 조건을 다룹니다.

- `AgentIdentityV2`의 `agentToken` 필드는 `Option<Pubkey>`입니다. 토큰이 있는 에이전트는 영구적으로 `Some(mint)`를 가집니다 — 지우거나 재할당하는 인스트럭션이 없습니다
- Asset Signer에는 개인 키가 없습니다 — `ExecutionDelegateRecordV1`을 통해 부여된 이그제큐티브 권한으로 Core의 Execute 라이프사이클 훅을 통해서만 제어할 수 있으며 자산 소유자가 취소할 수 있습니다

## FAQ

Metaplex의 에이전트 파이낸스에 대한 일반적인 구현 및 설계 질문.

### 에이전트 파이낸스란 무엇인가요?
에이전트 파이낸스는 자율 AI 에이전트가 자체 자금을 어떻게 보유하고, 지출하고, 거버넌스하는지를 다룹니다. Metaplex에서는 등록된 각 에이전트가 Asset Signer PDA 지갑을 가지며, 자산 소유자가 실행 위임을 통해 그 지갑에서 누가 지출할 수 있는지를 관리합니다.

### 에이전트 파이낸스는 에이전트 커머스와 어떻게 다른가요?
에이전트 파이낸스는 트레저리와 그 트레저리에서 누가 지출할 수 있는지를 포함해, 에이전트가 어떻게 **자금을 조달하고 거버넌스되는지**를 다룹니다. [에이전트 커머스](/agents/agent-commerce)는 에이전트가 어떻게 **수익을 얻고 경제 활동을 생성하는지** — 서비스에 비용 지불, 다른 에이전트와의 거래, 온체인 시장 참여 — 를 다룹니다. 둘은 동일한 에이전트 신원, PDA 지갑, EIP-8004 메타데이터를 공유합니다. 파이낸스는 에이전트가 운영할 자원을 제공하고, 커머스는 에이전트가 그것으로 무엇을 하는지입니다.

### 에이전트의 지갑은 어떻게 파생되나요?
에이전트의 운영 지갑은 Asset Signer입니다 — 시드 `["mpl-core-execute", asset]`에서 파생된 MPL Core PDA입니다. 개인 키는 없습니다. 지갑은 Core의 [Execute 라이프사이클 훅](/smart-contracts/core/execute-asset-signing)을 통해서만 제어되며, 이그제큐티브 권한은 [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools)를 통해 위임됩니다.

## 용어집

Metaplex 에이전트 파이낸스 워크플로우에서 사용되는 핵심 용어.

| 용어 | 정의 |
|------|------------|
| **Agent Finance(에이전트 파이낸스)** | 자율 AI 에이전트가 자체 자금을 보유하고, 지출하고, 거버넌스하는 방식 |
| **Agent Commerce(에이전트 커머스)** | 에이전트가 생성하는 경제 활동 — 서비스 비용 지불, 다른 에이전트와의 거래, 생산적인 작업으로 수익 획득 ([에이전트 커머스](/agents/agent-commerce) 페이지에서 다룸) |
| **Agent Token(에이전트 토큰)** | `AgentIdentityV2`의 `agentToken` 필드를 통해 에이전트에 연결된 토큰. 에이전트 토큰 생성은 종료되었습니다 |
| **`AgentIdentityV2`** | MPL Core 자산에 바인딩된 Metaplex Agent Registry PDA; `agentToken: Option<Pubkey>` 필드를 가짐 |
| **Asset Signer (PDA 지갑)** | `["mpl-core-execute", asset]`에서 파생된 MPL Core PDA — 에이전트의 온체인 지갑, Core의 Execute 훅을 통해서만 제어 |
| **EIP-8004 메타데이터** | 에이전트를 설명하는 오프체인 JSON 문서 (services, x402 지원, registrations, supportedTrust); 바인딩된 `agentToken`은 `AgentIdentityV2` PDA를 통해 이 문서의 일부 |
| **Executive Profile(이그제큐티브 프로필)** | `mpl-agent-tools`를 통해 등록된, 에이전트를 대신하여 트랜잭션에 서명할 권한을 가진 오프체인 운영자의 온체인 신원 |
| **`ExecutionDelegateRecordV1`** | 이그제큐티브에 에이전트를 대신하여 행동할 권한을 부여하는 `mpl-agent-tools`의 자산별 PDA; 자산 소유자에 의해 취소 가능 |
