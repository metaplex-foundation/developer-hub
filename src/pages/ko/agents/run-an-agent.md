---
title: 에이전트 실행
metaTitle: Solana에서 에이전트 실행 | Metaplex Agent Registry
description: 이그제큐티브 프로필을 설정하고 실행을 위임하며, Solana에서 자율 에이전트를 실행할 때의 보안 모델을 이해합니다.
keywords:
  - run agent
  - executive profile
  - execution delegation
  - revoke execution
  - Agent Tools
  - autonomous agent
programmingLanguage:
  - JavaScript
  - TypeScript
about:
  - Execution Delegation
  - Solana
  - Metaplex
proficiencyLevel: Intermediate
created: '03-11-2026'
updated: '12-21-2026'
faqs:
  - q: RevokeExecutionV1은 정확히 무엇을 중단하나요?
    a: ExecutionDelegateRecordV1을 닫아 해당 이그제큐티브가 더 이상 AgentIdentity 경로를 통해 Execute를 트리거할 수 없게 합니다. SPL Token 승인이나 이전 실행으로 만들어진 다른 다운스트림 상태는 변경하지 않습니다. 자세한 내용은 보안 모델을 참조하세요.
  - q: RevokeExecutionV1에 누가 서명할 수 있나요?
    a: 자산 소유자 또는 위임에 기록된 이그제큐티브 권한자입니다. 자산 소유자는 이그제큐티브의 협조 없이 취소할 수 있고, 이그제큐티브는 소유자의 관여 없이 물러날 수 있습니다.
  - q: 이전 실행에서 부여된 SPL 토큰 승인은 어떻게 정리하나요?
    a: Core의 Execute 경로를 통해 해당 토큰 계정에 SPL Token의 Revoke 명령어를 호출합니다. Core Execute가 소유자를 서명자로 검증하므로 자산 소유자는 활성 이그제큐티브 없이 이를 직접 수행할 수 있습니다.
---

Solana에서 에이전트를 실행하기 위해 이그제큐티브 프로필을 설정하고, 실행을 위임하고, 위임을 취소합니다. {% .lead %}

## 요약

실행 위임을 통해 오프체인 이그제큐티브가 에이전트 자산을 대신하여 트랜잭션에 서명할 수 있으며, 온체인 신원과 오프체인 운영 사이의 격차를 해소합니다.

- **이그제큐티브 프로필 등록** — 지갑당 1회의 온체인 설정으로 검증 가능한 운영자 신원 생성
- **실행 위임** — 자산 소유자가 온체인 위임 레코드를 통해 에이전트를 특정 이그제큐티브에 연결
- **위임 확인** — 위임 레코드 PDA를 파생하여 계정 존재 여부 확인
- **실행 위임 취소** — 위임 레코드를 닫아 해당 이그제큐티브의 이후 Execute 호출을 중단
- [등록된 에이전트](/agents/register-agent)와 `@metaplex-foundation/mpl-agent-registry` 패키지(v0.2.0+)가 **필요**

위임의 라이프사이클과 보안상의 의미(이그제큐티브가 할 수 있는 일, 취소가 다루는 범위, 자산 이전 후에도 남는 것 포함)는 Agent Tools 레퍼런스의 [보안 모델](/ko/smart-contracts/mpl-agent/tools#보안-모델)을 참조하세요.

## 빠른 시작

1. [위임이 필요한 이유](#위임이-필요한-이유) — 위임이 해결하는 문제 이해
2. [이그제큐티브 프로필 등록](#이그제큐티브-프로필-등록) — 지갑당 1회 설정
3. [실행 위임](#실행-위임) — 에이전트를 이그제큐티브에 연결
4. [위임 확인](#위임-확인) — 위임 레코드 존재 확인
5. [실행 위임 취소](#실행-위임-취소) — 위임 레코드 닫기
6. [SPL 승인 정리](#예제-spl-승인-정리) — 소유자가 수행하는 다운스트림 상태 정리
7. [전체 예제](#전체-예제) — 엔드투엔드 코드 샘플

## 위임이 필요한 이유

모든 Core 자산에는 내장 지갑([Asset Signer](/smart-contracts/core/execute-asset-signing))이 있습니다 — 개인 키가 없는 PDA이므로 도난될 수 없습니다. Core의 Execute 라이프사이클 훅을 통해 자산 자체만이 해당 지갑에 대해 서명할 수 있습니다.

문제는 Solana가 백그라운드 작업이나 온체인 추론을 지원하지 않는다는 것입니다. 에이전트는 스스로 깨어나서 트랜잭션을 제출할 수 없습니다. 오프체인의 무언가가 이를 수행해야 합니다. 그러나 에이전트 소유자도 모든 작업을 승인하기 위해 컴퓨터 앞에 앉아 있을 필요는 없습니다.

실행 위임이 이 격차를 해소합니다. 소유자는 **이그제큐티브**에게 위임합니다 — Execute 훅을 사용하여 에이전트를 대신하여 트랜잭션에 서명하는 신뢰할 수 있는 오프체인 운영자입니다. 소유자는 모든 트랜잭션을 위해 온라인 상태일 필요 없이 누가 에이전트를 실행하는지 제어합니다.

## 이그제큐티브란?

이그제큐티브는 에이전트 자산을 운영할 수 있는 권한을 가진 지갑을 나타내는 온체인 프로필입니다. 서비스 계정으로 생각하세요: 지갑을 이그제큐티브로 한 번 등록하면 개별 에이전트 소유자가 실행을 위임할 수 있습니다.

이를 통해 **신원**(에이전트가 누구인지)과 **실행**(누가 운영하는지)이 분리됩니다. 이그제큐티브 프로필은 지갑의 공개 키에서 파생된 PDA입니다 — 지갑당 하나. 위임은 자산별로 이루어집니다: 에이전트 소유자가 에이전트를 특정 이그제큐티브에 연결하는 위임 레코드를 생성합니다. 하나의 이그제큐티브가 여러 에이전트를 실행할 수 있으며, 소유자는 에이전트의 신원을 건드리지 않고 이그제큐티브를 전환할 수 있습니다.

모든 이그제큐티브 프로필은 온체인에 존재하므로 레지스트리가 검증 가능한 디렉토리 역할을 합니다. 누구나 프로필을 열거하고, 이그제큐티브가 어떤 에이전트를 운영하는지 확인하고, 위임 이력을 검사할 수 있습니다. 이는 이그제큐티브가 온체인 실적에 따라 평가되는 평판 레이어의 기반을 마련합니다.

## 사전 요구사항

신원 기록과 AgentIdentity 플러그인이 있는 [등록된 에이전트](/agents/register-agent)와 `@metaplex-foundation/mpl-agent-registry` 패키지(v0.2.0+)가 필요합니다.

## 이그제큐티브 프로필 등록

이그제큐티브가 에이전트를 실행하기 전에 프로필이 필요합니다. 이것은 지갑당 1회 설정입니다:

```typescript
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { mplAgentTools } from '@metaplex-foundation/mpl-agent-registry';
import { registerExecutiveV1 } from '@metaplex-foundation/mpl-agent-registry';

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplAgentTools());

await registerExecutiveV1(umi, {
  payer: umi.payer,
}).sendAndConfirm(umi);
```

프로필 PDA는 시드 `["executive_profile", <authority>]`에서 파생되므로 각 지갑은 하나만 가질 수 있습니다.

## 실행 위임

이그제큐티브 프로필이 준비되면 에이전트 자산 소유자가 실행을 위임할 수 있습니다. 이를 통해 에이전트를 이그제큐티브에 연결하는 온체인 위임 레코드가 생성됩니다:

{% callout title="운영 권한" %}
실행 위임 대상은 Core의 Execute 훅을 통해 전달되는 모든 명령어에 에이전트의 Asset Signer PDA가 서명하도록 만들 수 있습니다. 에이전트 운영을 믿고 맡길 수 있는 운영자에게만 위임하고, 전체 라이프사이클의 의미는 Agent Tools 레퍼런스의 [보안 모델](/ko/smart-contracts/mpl-agent/tools#보안-모델)을 확인하세요.
{% /callout %}

```typescript
import { delegateExecutionV1 } from '@metaplex-foundation/mpl-agent-registry';
import { findAgentIdentityV1Pda, findExecutiveProfileV1Pda } from '@metaplex-foundation/mpl-agent-registry';

const agentIdentity = findAgentIdentityV1Pda(umi, { asset: agentAssetPublicKey });
const executiveProfile = findExecutiveProfileV1Pda(umi, { authority: executiveAuthorityPublicKey });

await delegateExecutionV1(umi, {
  agentAsset: agentAssetPublicKey,
  agentIdentity,
  executiveProfile,
}).sendAndConfirm(umi);
```

자산 소유자만 실행을 위임할 수 있습니다. 프로그램은 다음을 검증합니다:

- 이그제큐티브 프로필이 존재하는지
- 에이전트 자산이 유효한 MPL Core 자산인지
- 에이전트가 등록된 신원을 가지고 있는지
- 서명자가 자산 소유자인지

## 매개변수

### RegisterExecutiveV1

| 매개변수 | 설명 |
|-----------|-------------|
| `payer` | 렌트 및 수수료 지불 (권한으로도 사용) |
| `authority` | 이 이그제큐티브 프로필을 소유하는 지갑 (기본값: `payer`) |

### DelegateExecutionV1

| 매개변수 | 설명 |
|-----------|-------------|
| `agentAsset` | 등록된 에이전트의 MPL Core 자산 |
| `agentIdentity` | 자산의 에이전트 신원 PDA |
| `executiveProfile` | 위임할 이그제큐티브 프로필 PDA |
| `payer` | 렌트 및 수수료 지불 (기본값: `umi.payer`) |
| `authority` | 자산 소유자여야 함 (기본값: `payer`) |

## 위임 확인

위임이 존재하는지 확인하려면 위임 레코드 PDA를 파생하고 계정이 존재하는지 확인합니다:

```typescript
import {
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const executiveProfile = findExecutiveProfileV1Pda(umi, {
  authority: executiveAuthorityPublicKey,
});

const delegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: agentAssetPublicKey,
});

const account = await umi.rpc.getAccount(delegateRecord);
console.log('Delegated:', account.exists);
```

## 실행 위임 취소

`RevokeExecutionV1`은 위임 레코드를 닫아 이그제큐티브가 더 이상 AgentIdentity 경로를 통해 Execute를 트리거할 수 없게 합니다. 자산 소유자 또는 위임에 기록된 이그제큐티브 권한자 중 누구나 서명할 수 있습니다.

```typescript
import {
  revokeExecutionV1,
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const executiveProfile = findExecutiveProfileV1Pda(umi, {
  authority: executiveAuthorityPublicKey,
});

const executionDelegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: agentAssetPublicKey,
});

await revokeExecutionV1(umi, {
  executionDelegateRecord,
  agentAsset: agentAssetPublicKey,
  destination: umi.payer.publicKey, // refunded rent recipient
}).sendAndConfirm(umi);
```

프로그램은 서명자가 자산 소유자이거나 레코드에 기록된 이그제큐티브 권한자인지 검증한 다음 `ExecutionDelegateRecordV1` 계정을 닫고 렌트를 `destination`으로 환불합니다. 취소는 AgentIdentity 경로를 통한 이후의 실행을 중단하지만, 이전 실행으로 만들어진 상태를 되돌리지는 않습니다. 이전 실행에서 부여된 SPL 승인을 정리하려면 아래의 [SPL 승인 정리](#예제-spl-승인-정리)를 참조하세요. 전체 라이프사이클은 [보안 모델](/ko/smart-contracts/mpl-agent/tools#보안-모델)을 참조하세요.

## 예제: SPL 승인 정리

이전 실행이 Asset Signer PDA가 소유한 토큰 계정에 SPL Token 승인을 부여했다면, 그 승인은 `RevokeExecutionV1` 이후에도 남아 있으며 SPL Token 프로그램을 통해 취소해야 합니다. 자산 소유자는 Core의 Execute 경로를 통해 이를 직접 수행할 수 있습니다. Core Execute가 자산 소유자를 서명자로 검증하므로 활성 이그제큐티브가 필요하지 않습니다.

이 예제는 `splTokenMint`에 대한 Asset Signer의 연관 토큰 계정에 있는 승인을 취소합니다. 승인이 Asset Signer가 소유한 다른 토큰 계정에 있다면 그 계정을 `source`로 전달하세요.

```typescript {% title="clean-up-spl-approval.ts" %}
import { execute, findAssetSignerPda, fetchAsset, fetchCollection } from '@metaplex-foundation/mpl-core';
import { revokeTokenDelegate, findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';
import { createNoopSigner, publicKey } from '@metaplex-foundation/umi';

const asset = await fetchAsset(umi, agentAssetPublicKey);
const collection = asset.updateAuthority.type === 'Collection' && asset.updateAuthority.address
  ? await fetchCollection(umi, asset.updateAuthority.address)
  : undefined;

const assetSignerPda = findAssetSignerPda(umi, { asset: agentAssetPublicKey });
const tokenAccount = findAssociatedTokenPda(umi, {
  mint: splTokenMint,
  owner: publicKey(assetSignerPda),
});

const splRevokeIx = revokeTokenDelegate(umi, {
  source: tokenAccount,
  owner: createNoopSigner(publicKey(assetSignerPda)),
});

await execute(umi, {
  asset,
  collection,
  instructions: splRevokeIx,
}).sendAndConfirm(umi);
```

동일한 패턴이 다른 다운스트림 상태에도 적용됩니다. 에스크로 포지션, 위임된 권한, 프로그램별 권한은 모두 이를 소유한 프로그램에서 되돌려야 합니다.

## 전체 예제

```typescript
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { generateSigner } from '@metaplex-foundation/umi';
import { create, createCollection } from '@metaplex-foundation/mpl-core';
import { mplAgentIdentity, mplAgentTools } from '@metaplex-foundation/mpl-agent-registry';
import {
  registerIdentityV1,
  registerExecutiveV1,
  delegateExecutionV1,
  revokeExecutionV1,
  findAgentIdentityV1Pda,
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplAgentIdentity())
  .use(mplAgentTools());

// 1. Create a collection
const collection = generateSigner(umi);
await createCollection(umi, {
  collection,
  name: 'Agent Collection',
  uri: 'https://example.com/collection.json',
}).sendAndConfirm(umi);

// 2. Create an asset
const asset = generateSigner(umi);
await create(umi, {
  asset,
  name: 'My Agent',
  uri: 'https://example.com/agent.json',
  collection,
}).sendAndConfirm(umi);

// 3. Register identity
await registerIdentityV1(umi, {
  asset: asset.publicKey,
  collection: collection.publicKey,
  agentRegistrationUri: 'https://example.com/agent-registration.json',
}).sendAndConfirm(umi);

// 4. Register executive profile
await registerExecutiveV1(umi, {
  payer: umi.payer,
}).sendAndConfirm(umi);

// 5. Delegate execution
const agentIdentity = findAgentIdentityV1Pda(umi, { asset: asset.publicKey });
const executiveProfile = findExecutiveProfileV1Pda(umi, { authority: umi.payer.publicKey });

await delegateExecutionV1(umi, {
  agentAsset: asset.publicKey,
  agentIdentity,
  executiveProfile,
}).sendAndConfirm(umi);

// 6. (Later) Revoke the execution delegate. Either the asset owner or the executive
//    authority on the record can revoke. This stops future Execute calls from this
//    executive through the AgentIdentity path. Downstream state created during
//    delegation must be cleaned up separately.
const executionDelegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: asset.publicKey,
});

await revokeExecutionV1(umi, {
  executionDelegateRecord,
  agentAsset: asset.publicKey,
  destination: umi.payer.publicKey,
}).sendAndConfirm(umi);
```

## 참고사항

- 각 지갑은 하나의 이그제큐티브 프로필만 가질 수 있습니다. PDA는 `["executive_profile", <authority>]`에서 파생되므로 같은 지갑으로 `registerExecutiveV1`을 다시 호출하면 실패합니다.
- 위임은 자산별입니다 — 소유자는 이그제큐티브가 운영할 각 에이전트에 대해 별도의 위임 레코드를 생성해야 합니다.
- 자산 소유자만 실행을 위임할 수 있습니다. 취소는 자산 소유자 또는 위임에 기록된 이그제큐티브 권한자 중 누구나 서명할 수 있습니다.
- 소유자는 기존 위임 레코드를 취소하고 다른 이그제큐티브 프로필로 새 레코드를 생성하거나, 첫 번째 위임을 취소하지 않고 두 번째 위임 대상을 추가하여 이그제큐티브를 전환할 수 있습니다.
- 이그제큐티브가 할 수 있는 일, 취소가 다루는 범위, 자산 이전 시 위임 대상의 동작에 대해서는 [보안 모델](/ko/smart-contracts/mpl-agent/tools#보안-모델)을 참조하세요.

## FAQ

### RevokeExecutionV1은 정확히 무엇을 중단하나요?

`ExecutionDelegateRecordV1`을 닫아 해당 이그제큐티브가 더 이상 AgentIdentity 경로를 통해 Execute를 트리거할 수 없게 합니다. SPL Token 승인이나 이전 실행으로 만들어진 다른 다운스트림 상태는 변경하지 않습니다. 전체 범위는 [보안 모델](/ko/smart-contracts/mpl-agent/tools#보안-모델)을 참조하세요.

### RevokeExecutionV1에 누가 서명할 수 있나요?

자산 소유자 또는 위임에 기록된 이그제큐티브 권한자입니다. 자산 소유자는 이그제큐티브의 협조 없이 취소할 수 있고, 이그제큐티브는 소유자의 관여 없이 물러날 수 있습니다.

### 이전 실행에서 부여된 SPL 토큰 승인은 어떻게 정리하나요?

Core의 [Execute 경로](/ko/smart-contracts/core/execute-asset-signing)를 통해 해당 토큰 계정에 SPL Token의 `Revoke` 명령어를 호출합니다. Core Execute가 소유자를 서명자로 검증하므로 자산 소유자는 활성 이그제큐티브 없이 이를 직접 수행할 수 있습니다. 실제 코드는 [예제: SPL 승인 정리](#예제-spl-승인-정리)를 참조하세요.

계정 레이아웃, PDA 파생 세부사항, 오류 코드, 전체 라이프사이클 및 보안 모델에 대해서는 [Agent Tools](/ko/smart-contracts/mpl-agent/tools) 스마트 컨트랙트 레퍼런스를 참조하세요.
