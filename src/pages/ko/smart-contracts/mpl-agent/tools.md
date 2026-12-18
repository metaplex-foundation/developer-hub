---
title: 에이전트 도구
metaTitle: 에이전트 도구 프로그램 | MPL 에이전트 레지스트리 | Metaplex
description: MPL 에이전트 도구 프로그램 기술 참조 — 임원 프로필, 실행 위임, 취소, 계정, PDA 파생.
keywords:
  - Agent Tools program
  - executive profile
  - execution delegation
  - RegisterExecutiveV1
  - DelegateExecutionV1
  - RevokeExecutionV1
programmingLanguage:
  - JavaScript
  - TypeScript
about:
  - Smart Contracts
  - Solana
  - Metaplex
proficiencyLevel: Advanced
created: '03-11-2026'
updated: '12-18-2026'
---

에이전트 도구 프로그램은 에이전트 자산의 임원 위임을 관리하여, 자산 소유자가 임원 프로필에 실행 권한을 위임하고 이를 취소할 수 있도록 합니다. {% .lead %}

## Summary

에이전트 도구 프로그램(`TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S`)은 실행 위임을 관리하는 세 가지 명령어를 제공합니다: `RegisterExecutiveV1`은 임원 프로필을 생성하고, `DelegateExecutionV1`은 해당 프로필에 에이전트 자산을 대신하여 실행할 권한을 부여하며, `RevokeExecutionV1`은 그 위임을 닫습니다.

- **세 가지 명령어** — `RegisterExecutiveV1`(일회성 프로필 설정), `DelegateExecutionV1`(자산별 위임), `RevokeExecutionV1`(자산별 취소)
- **ExecutiveProfileV1** — `["executive_profile", <authority>]`에서 파생된 40바이트 PDA. 지갑당 하나
- **ExecutionDelegateRecordV1** — 임원 프로필과 특정 에이전트 자산을 연결하는 104바이트 PDA
- **소유자 전용 위임** — 자산 소유자만 위임 레코드를 생성할 수 있습니다. 프로그램이 온체인에서 소유권을 검증합니다
- **소유자 또는 임원의 취소** — 자산 소유자와 레코드의 임원 권한자 모두 `RevokeExecutionV1`에 서명할 수 있습니다. 임원은 소유자의 관여 없이 물러날 수 있습니다
- **임의 실행 권한** — 활성 실행 위임 대상은 Core의 Execute 훅을 통해 전달되는 모든 명령어에 에이전트의 Asset Signer PDA가 서명하도록 만들 수 있습니다. [보안 모델](#보안-모델)을 참조하세요

## 프로그램 ID

동일한 프로그램 주소가 메인넷과 데브넷 모두에 배포되어 있습니다.

| 네트워크 | 주소 |
|---------|------|
| 메인넷 | `TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S` |
| 데브넷 | `TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S` |

## 개요

도구 프로그램은 세 가지 명령어를 제공합니다.

1. **RegisterExecutiveV1** — 에이전트 자산의 실행자 역할을 할 수 있는 임원 프로필을 생성합니다
2. **DelegateExecutionV1** — 임원 프로필에 에이전트 자산을 대신하여 실행할 권한을 부여합니다
3. **RevokeExecutionV1** — 위임 레코드를 닫아 해당 임원이 에이전트 자산에 대한 이후의 실행을 트리거할 수 없게 합니다

임원 프로필은 권한자당 한 번 등록됩니다. 위임은 자산별로 이루어집니다. 자산 소유자가 에이전트 자산을 특정 임원 프로필에 연결하는 위임 레코드를 생성하며, 언제든지 그 레코드를 취소할 수 있습니다.

## 명령어: RegisterExecutiveV1

지정된 권한자의 임원 프로필 PDA를 생성합니다.

### 계정

프로필 PDA, 페이어, 선택적 권한자, 시스템 프로그램의 네 가지 계정이 필요합니다.

| 계정 | 쓰기 가능 | 서명자 | 선택 사항 | 설명 |
|------|---------|--------|--------|------|
| `executiveProfile` | 예 | 아니요 | 아니요 | 생성될 PDA (권한자에서 자동 파생) |
| `payer` | 예 | 예 | 아니요 | 계정 임대 및 수수료 지불 |
| `authority` | 아니요 | 예 | 예 | 이 임원 프로필의 권한자 (기본값은 `payer`) |
| `systemProgram` | 아니요 | 아니요 | 아니요 | 시스템 프로그램 |

### 동작 내용

1. 시드 `["executive_profile", <authority>]`에서 PDA를 파생합니다
2. 계정이 초기화되지 않았음을 검증합니다
3. 권한자를 저장하는 `ExecutiveProfileV1` 계정(40바이트)을 생성하고 초기화합니다

## 명령어: DelegateExecutionV1

에이전트 자산에 대한 실행 권한을 임원 프로필에 위임합니다.

### 계정

임원 프로필, 에이전트 자산, 신원 PDA, 생성될 위임 레코드 PDA를 포함한 7개의 계정이 필요합니다.

| 계정 | 쓰기 가능 | 서명자 | 선택 사항 | 설명 |
|------|---------|--------|--------|------|
| `executiveProfile` | 아니요 | 아니요 | 아니요 | 등록된 임원 프로필 |
| `agentAsset` | 아니요 | 아니요 | 아니요 | 위임할 MPL Core 자산 |
| `agentIdentity` | 아니요 | 아니요 | 아니요 | 자산의 에이전트 신원 PDA |
| `executionDelegateRecord` | 예 | 아니요 | 아니요 | 생성될 PDA (자동 파생) |
| `payer` | 예 | 예 | 아니요 | 계정 임대 및 수수료 지불 |
| `authority` | 아니요 | 예 | 예 | 자산 소유자여야 합니다 (기본값은 `payer`) |
| `systemProgram` | 아니요 | 아니요 | 아니요 | 시스템 프로그램 |

### 동작 내용

1. 임원 프로필이 존재하고 초기화되었음을 검증합니다
2. 에이전트 자산이 유효한 MPL Core 자산임을 검증합니다
3. 에이전트 신원이 자산에 등록되었음을 검증합니다
4. 서명자가 자산 소유자임을 검증합니다
5. 시드 `["execution_delegate_record", <executive_profile>, <agent_asset>]`에서 PDA를 파생합니다
6. `ExecutionDelegateRecordV1` 계정(104바이트)을 생성하고 초기화합니다

## 명령어: RevokeExecutionV1

`ExecutionDelegateRecordV1`을 닫아 임원이 AgentIdentity 경로를 통해 에이전트 자산에 대한 이후의 Execute 호출을 트리거할 수 없게 합니다. 자산 소유자 또는 위임에 기록된 임원 권한자 중 누구나 취소할 수 있습니다.

### 계정

6개의 계정이 필요합니다. 위임 레코드 PDA가 닫히고 해당 계정 임대료는 `destination`으로 환불됩니다.

| 계정 | 쓰기 가능 | 서명자 | 선택 사항 | 설명 |
|------|---------|--------|--------|------|
| `executionDelegateRecord` | 예 | 아니요 | 아니요 | 닫을 위임 레코드 PDA |
| `agentAsset` | 아니요 | 아니요 | 아니요 | 위임이 닫히는 MPL Core 자산 (레코드와 일치해야 합니다) |
| `destination` | 예 | 아니요 | 아니요 | 닫힌 위임 레코드에서 회수된 계정 임대료를 받습니다 |
| `payer` | 예 | 예 | 아니요 | 트랜잭션 수수료 지불 (기본값은 `umi.payer`) |
| `authority` | 아니요 | 예 | 예 | 자산 소유자 또는 레코드의 임원 권한자여야 합니다 (기본값은 `payer`) |
| `systemProgram` | 아니요 | 아니요 | 아니요 | 시스템 프로그램 |

### 동작 내용

1. 위임 레코드가 초기화되었고 에이전트 도구 프로그램이 소유하고 있음을 검증합니다
2. 레코드에서 임원 프로필, 임원 권한자, 에이전트 자산을 읽습니다
3. 전달된 `agentAsset`이 레코드와 일치하고 유효한 MPL Core 자산임을 검증합니다
4. 위임 레코드의 PDA 파생을 검증합니다
5. 서명자가 **자산 소유자 또는 위임에 기록된 임원 권한자 중 하나**임을 검증합니다
6. `ExecutionDelegateRecordV1` 계정을 닫고 계정 임대료를 `destination`으로 환불합니다

### 수행하지 않는 것

`RevokeExecutionV1`은 AgentIdentity 경로를 통한 이후의 실행만 취소합니다. 이전의 유효한 실행으로 만들어진 다운스트림 상태는 되돌리지 **않습니다**. 전체 라이프사이클의 의미는 [보안 모델](#보안-모델)을 참조하세요.

## PDA 파생

두 계정 유형 모두 결정론적 시드에서 파생된 PDA입니다. SDK 헬퍼를 사용하여 계산하세요.

| 계정 | 시드 | 크기 |
|------|------|------|
| `ExecutiveProfileV1` | `["executive_profile", <authority>]` | 40바이트 |
| `ExecutionDelegateRecordV1` | `["execution_delegate_record", <executive_profile>, <agent_asset>]` | 104바이트 |

```typescript
import {
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const profilePda = findExecutiveProfileV1Pda(umi, {
  authority: authorityPublicKey,
});

const delegatePda = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile: profilePda,
  agentAsset: assetPublicKey,
});
```

## 계정: ExecutiveProfileV1

이 임원 프로필을 소유하는 권한자를 저장합니다. 40바이트, 8바이트 정렬.

| 오프셋 | 필드 | 유형 | 크기 | 설명 |
|-------|------|------|------|------|
| 0 | `key` | `u8` | 1 | 계정 판별자 (`1` = ExecutiveProfileV1) |
| 1 | `_padding` | `[u8; 7]` | 7 | 정렬 패딩 |
| 8 | `authority` | `Pubkey` | 32 | 이 임원 프로필의 권한자 |

## 계정: ExecutionDelegateRecordV1

임원 프로필과 에이전트 자산을 연결하여 대신 실행 권한이 있는 사람을 기록합니다. 104바이트, 8바이트 정렬.

| 오프셋 | 필드 | 유형 | 크기 | 설명 |
|-------|------|------|------|------|
| 0 | `key` | `u8` | 1 | 계정 판별자 (`2` = ExecutionDelegateRecordV1) |
| 1 | `bump` | `u8` | 1 | PDA 범프 시드 |
| 2 | `_padding` | `[u8; 6]` | 6 | 정렬 패딩 |
| 8 | `executiveProfile` | `Pubkey` | 32 | 임원 프로필 주소 |
| 40 | `authority` | `Pubkey` | 32 | 임원 권한자 |
| 72 | `agentAsset` | `Pubkey` | 32 | 에이전트 자산 주소 |

## 보안 모델

활성 실행 위임 대상은 에이전트의 [Asset Signer PDA](/ko/smart-contracts/core/execute-asset-signing)가 제어하는 모든 계정에 대해 광범위한 운영 권한을 가집니다. 위임, 취소, 자산 이전과 관련된 라이프사이클의 의미는 아래에 설명되어 있습니다.

### 실행 권한은 임의의 명령어에 미칩니다

권한을 부여받은 실행 위임 대상은 Core의 Execute 훅을 통해 전달되는 **모든 명령어**에 에이전트의 Asset Signer PDA가 서명하도록 만들 수 있습니다. 여기에는 SOL 및 SPL Token 전송, CPI 호출, SPL Token `Approve`, 계정 권한 변경, 프로토콜 상호작용이 포함됩니다.

이는 의도된 설계입니다. 실행 위임은 범위가 좁은 "메서드 호출" 권한이 아니라, 에이전트의 지갑과 Asset Signer가 제어하는 모든 계정에 대한 광범위한 운영 권한입니다. 에이전트 도구 프로그램은 임원이 Execute를 통해 전달하는 명령어를 파싱하거나, 검사하거나, 차단하거나, 제한하지 않습니다.

### 취소 범위

`RevokeExecutionV1`은 `ExecutionDelegateRecordV1`을 닫아 해당 임원이 AgentIdentity 경로를 통해 **이후의** Execute 호출을 트리거하지 못하게 합니다. 자산 소유자와 레코드의 임원 권한자 모두 취소에 서명할 수 있습니다. 임원은 소유자의 관여 없이 에이전트 운영에서 물러날 수 있고, 소유자는 임원의 협조 없이 임원의 위임을 취소할 수 있습니다.

취소는 이전의 유효한 실행으로 만들어진 지속적인 다운스트림 상태를 수정하거나, 되돌리거나, 정리하지 않습니다.

취소 후에도 남을 수 있는 다운스트림 상태의 예:

- SPL Token 승인 (제3자 delegate에 부여된 `Approve`)
- 토큰 계정 권한 변경
- 에스크로 포지션 및 프로토콜 예치금
- 대출, AMM 또는 무기한 선물 프로그램의 미결제 포지션
- 다른 프로그램에 저장된 권한 또는 구성
- 임의의 CPI로 만들어진 그 밖의 모든 상태

다운스트림 상태를 정리하려면 해당 프로그램에 대한 별도의 명령어가 필요합니다. 예를 들어 이전 실행 중에 delegate가 설정된 토큰 계정에 SPL Token의 `Revoke`를 호출합니다.

### 위임 대상은 에이전트 런타임 구성

실행 위임 대상은 에이전트 운영 상태의 일부이며, 현재 소유자 지갑에 묶인 일시적인 승인이 아닙니다. 자산이 소유자 사이(예: 동일한 운영자가 제어하는 지갑 사이)를 이동해도 에이전트가 계속 운영될 수 있도록 호스팅 제공자, 서비스 운영자 또는 에이전트 컨테이너 핫 월렛을 임원으로 승인하는 것이 일반적입니다. 자산 이전은 `ExecutionDelegateRecordV1` 계정을 자동으로 무효화하지 **않습니다**.

{% callout type="warning" title="에이전트 자산을 받는 경우" %}
다른 당사자로부터 에이전트 자산을 받을 때는 기존 실행 위임 대상을 전달받은 에이전트 런타임 구성의 일부로 취급하세요. 에이전트의 Asset Signer PDA에 자금을 넣기 전에 활성 위임 레코드를 열거하고, 승인할 의사가 없는 임원의 위임을 모두 취소하세요.
{% /callout %}

### Asset Signer PDA에 자금 넣기

에이전트의 Asset Signer PDA는 에이전트의 재무 계정 또는 운영 계정으로 흔히 사용됩니다. 활성 실행 위임 대상이 존재하면 그 위임 대상은 Asset Signer PDA가 제어하는 자산을 이동할 수 있습니다. Asset Signer PDA에 자금을 넣기 전에, 특히 에이전트 자산을 받거나 이전한 후에는 어떤 임원이 승인되어 있는지와 그들을 신뢰할 수 있는지 확인하세요.

다운스트림 상태를 정리하는 실제 예제는 "에이전트 실행" 가이드의 [SPL 승인 정리](/ko/agents/run-an-agent#예제-spl-승인-정리)를 참조하세요.

## 오류

프로그램은 등록, 위임 또는 취소 중 검증 실패 시 이 오류들을 반환합니다.

| 코드 | 이름 | 설명 |
|-----|------|------|
| 0 | `InvalidSystemProgram` | 시스템 프로그램 계정이 잘못되었습니다 |
| 1 | `InvalidInstructionData` | 명령어 데이터가 올바르지 않습니다 |
| 2 | `InvalidAccountData` | 유효하지 않은 계정 데이터 |
| 3 | `InvalidMplCoreProgram` | MPL Core 프로그램 계정이 잘못되었습니다 |
| 4 | `InvalidCoreAsset` | 자산이 유효한 MPL Core 자산이 아닙니다 |
| 5 | `ExecutiveProfileMustBeUninitialized` | 임원 프로필이 이미 존재합니다 |
| 6 | `InvalidExecutionDelegateRecordDerivation` | 위임 레코드 PDA 파생 불일치 |
| 7 | `ExecutionDelegateRecordMustBeUninitialized` | 위임 레코드가 이미 존재합니다 |
| 8 | `InvalidAgentIdentity` | 에이전트 신원 계정이 유효하지 않습니다 |
| 9 | `AgentIdentityNotRegistered` | 자산에 등록된 신원이 없습니다 |
| 10 | `AssetOwnerMustBeTheOneToDelegateExecution` | 실행을 위임할 수 있는 것은 자산 소유자뿐입니다 |
| 11 | `InvalidExecutiveProfileDerivation` | 임원 프로필 PDA 파생 불일치 |
| 12 | `ExecutionDelegateRecordMustBeInitialized` | 위임 레코드가 존재하지 않거나 이미 닫혔습니다 |
| 13 | `UnauthorizedRevoke` | 권한자가 자산 소유자도 레코드의 임원 권한자도 아닙니다 |
| 14 | `ExecutiveProfileMustBeInitialized` | 임원 프로필 계정이 초기화되지 않았습니다 |

## 참고사항

- `RevokeExecutionV1`은 에이전트 도구 프로그램의 온체인 동작입니다. AgentIdentity 경로를 통한 이후의 Execute 호출을 중단하지만, 다른 프로그램의 다운스트림 상태를 되돌리지는 않습니다.
- 자산 소유자와 레코드의 임원 권한자 모두 `RevokeExecutionV1`에 서명할 수 있습니다. `DelegateExecutionV1`은 여전히 소유자 전용입니다.
- 자산 이전은 `ExecutionDelegateRecordV1` 계정을 닫지 않습니다. 수령자는 자신의 신뢰 가정에 따라 임원을 검토하고 그 위임을 취소해야 합니다.
- 자산 소유자는 [Execute 및 Asset 서명](/ko/smart-contracts/core/execute-asset-signing)에 문서화된 직접 Core Execute 경로를 항상 유지합니다. 다운스트림 상태(예: SPL `Approve`)의 정리는 임원 없이 소유자가 수행할 수 있습니다.
- [Freeze Execute](/ko/smart-contracts/core/plugins/freeze-execute) 플러그인은 추가 안전장치로 Execute 라이프사이클 이벤트를 완전히 동결할 수 있습니다. 이 플러그인은 Core 레이어에서 동작하며 에이전트 도구의 위임 레코드와는 독립적입니다.

*[Metaplex](https://github.com/metaplex-foundation) 관리 · 2026년 6월 최종 확인 · [GitHub에서 소스 보기](https://github.com/metaplex-foundation/mpl-agent)*
