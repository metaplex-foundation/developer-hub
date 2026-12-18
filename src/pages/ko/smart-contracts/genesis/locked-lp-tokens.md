---
title: Locked LP Tokens
metaTitle: 졸업 시 LP 토큰 소각 및 잠금 | Genesis Bonding Curve | Metaplex
description: Genesis 본딩 커브가 졸업하면 Raydium CPMM LP 토큰은 졸업 시점에 소각되거나(본딩 커브의 기본값) Genesis 버킷에 프로그램 잠금됩니다. 어느 쪽이 적용되는지, 온체인에서 어떻게 검증하는지 알아봅니다.
created: '04-22-2026'
updated: '12-12-2026'
keywords:
  - locked LP tokens
  - LP token lock
  - LP burn
  - burnLp
  - graduation
  - bonding curve graduation
  - Raydium CPMM
  - program locked
  - program locked liquidity
  - Genesis
  - liquidity lock
about:
  - LP token burning
  - LP token locking
  - Bonding curve graduation
  - Raydium CPMM liquidity
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: 졸업 시 LP 토큰은 소각되나요, 아니면 잠기나요?
    a: Raydium CPMM 버킷에 따라 다릅니다. 버킷에 BurnLp 확장이 있으면 졸업 시 LP 포지션 전체가 소각됩니다. Genesis API 또는 metaplex.com으로 생성된 본딩 커브는 2026년 10월 29일부터 기본적으로 이를 설정합니다. 그렇지 않으면 LP 토큰은 버킷 서명자 PDA가 보유하며, Never 조건의 잠금 스케줄이 프로그램 잠금합니다.
  - q: 졸업한 본딩 커브의 LP 토큰을 인출할 수 있는 지갑이 있나요?
    a: 아니요, 두 결과 모두 인출할 수 없습니다. 소각된 LP 토큰은 더 이상 존재하지 않습니다. 프로그램 잠금된 LP 토큰은 startCondition과 cliffCondition이 Never인 lpLockSchedule 아래에 있어, 이를 해제할 수 있는 명령어나 권한이 없습니다.
  - q: LP 토큰에 무슨 일이 있었는지 온체인에서 어떻게 검증할 수 있나요?
    a: Genesis SDK로 RaydiumCpmmBucketV2 계정을 가져옵니다. extensions.burnLp가 Some이고 lpTokensBurned가 lpTokenBalance와 같으면 LP는 소각된 것입니다. extensions.lpLockSchedule이 Some이고 startCondition과 cliffCondition이 모두 Never이면 LP는 프로그램 잠금된 것입니다.
  - q: LP 토큰을 소각하는 것과 프로그램 잠금하는 것의 차이는 무엇인가요?
    a: 소각은 SPL Token burn 명령어로 토큰을 파괴해 유통에서 영구적으로 제거합니다. 프로그램 잠금은 베스팅이 Never로 설정된 PDA로 토큰을 전송합니다. 토큰은 온체인에 남아 있지만 어떤 지갑도 인출할 수 없습니다. 두 방식 모두 유동성을 영구적으로 만듭니다.
---

[본딩 커브 졸업](/ko/smart-contracts/genesis/bonding-curve#본딩-커브-라이프사이클) 중에 생성된 LP 토큰은 졸업 시점에 소각되거나 Genesis 소유 버킷에 프로그램 잠금됩니다. 어느 경우든 어떤 지갑도 유동성을 인출할 수 없습니다. {% .lead %}

## 요약

Genesis 본딩 커브가 완판되어 [Raydium CPMM](/ko/smart-contracts/genesis/raydium-cpmm-graduation) 풀로 졸업하면, `RaydiumCpmmBucketV2` 계정이 LP 토큰의 처리 방식을 결정합니다. `BurnLp` 확장이 있으면 소각하고, 없으면 `Never`로 설정된 잠금 스케줄이 프로그램 잠금합니다.

- **새 본딩 커브는 기본적으로 소각** — [Genesis API](/ko/api/create-launch#bonding-curve-lp-burn) 또는 metaplex.com으로 생성된 본딩 커브는 2026년 10월 29일부터 기본적으로 `burnLp: true`를 설정하므로, 졸업 시 LP 포지션 전체가 소각됩니다
- **그 외에는 프로그램 잠금** — 해당 날짜 이전에 생성되었거나 `burnLp: false`인 본딩 커브는 LP 토큰을 버킷 서명자 PDA에 보관하며, 그 `lpLockSchedule`의 시작 조건과 클리프 조건은 `Never`입니다
- **온체인 검증 가능** — `RaydiumCpmmBucketV2` 계정을 가져와 `extensions.burnLp`, `lpTokensBurned`, `extensions.lpLockSchedule`을 읽습니다
- **자동 발생** — 소각 또는 잠금은 졸업 명령어 안에서 수행되며 수동 단계가 없습니다

## 졸업 시 LP 토큰의 결과

Raydium CPMM 버킷의 구성(버킷 생성 시 설정)이 결과를 결정합니다. 두 옵션은 상호 배타적이며, 둘 다 설정하면 `BurnLpConflictsWithLpLockSchedule`(263)이 반환됩니다.

| 결과 | 버킷 구성 | 졸업 시 동작 | 일반적인 출처 |
|---------|---------------------|----------------------------|----------------|
| **소각** | `extensions.burnLp`가 `Some` | 발행된 LP 포지션 전체가 Raydium 서명자에서 소각되고 `lpTokensBurned`가 `lpTokenBalance`로 설정됩니다. 버킷 서명자의 LP ATA는 생성되지 않습니다 | 2026년 10월 29일 이후 Genesis API 또는 metaplex.com으로 생성된 본딩 커브(`burnLp` 기본값은 `true`) |
| **프로그램 잠금** | `extensions.lpLockSchedule`이 `Some`이고 `startCondition`과 `cliffCondition`이 `Never` | LP 토큰이 버킷 서명자의 ATA로 전송되며, 어떤 지갑도 청구할 수 없습니다 | 2026년 10월 29일 이전에 생성되었거나 `burnLp: false`인 본딩 커브 |

SDK로 직접 만든 버킷은 LP를 청구 가능하게 하거나 베스팅하도록 둘 수도 있습니다. 모든 LP 정책은 [Raydium CPMM 졸업](/ko/smart-contracts/genesis/raydium-cpmm-graduation#managing-raydium-lp-tokens)에 나와 있습니다.

{% callout type="note" %}
일부 플랫폼은 잠금을 가리켜 "소각"이라고 말합니다. Genesis는 두 용어를 문자 그대로 사용합니다. **소각된** 포지션은 SPL Token burn 명령어로 파괴되어 LP 토큰이 남지 않고, **프로그램 잠금된** 포지션은 어떤 지갑도 접근할 수 없는 검증 가능한 온체인 계정에 그대로 존재합니다.
{% /callout %}

## LP 토큰 소각 동작 방식

LP 소각은 `graduateToRaydiumCpmmV2` 안에서 LP 포지션 전체를 파괴하므로 풀의 유동성은 영원히 인출할 수 없습니다.

1. 본딩 커브가 완판됨(`baseTokenBalance`가 0에 도달)
2. 졸업이 발동됨 — 누적된 SOL과 토큰이 Raydium CPMM 풀로 이전됨
3. Raydium이 LP 토큰을 Raydium 서명자 PDA에 발행함
4. 버킷에 `BurnLp` 확장이 있으므로, 프로그램이 Raydium 서명자의 LP 계정에서 LP 전량을 소각함
5. 버킷이 `lpTokenBalance`(발행된 LP)와 `lpTokensBurned`(`lpTokenBalance`와 같음)를 기록함

LP를 소각해도 창작자 수수료에는 영향이 없습니다. 졸업 후 창작자 수수료는 LP 토큰이 아니라 Raydium의 풀 생성자 수수료에서 나옵니다. [창작자 수수료](/ko/smart-contracts/genesis/creator-fees)를 참조하세요.

SDK로 런칭을 구성하는 개발자는 `addRaydiumCpmmBucketV2`의 `burnLp: true` 인자로 소각을 활성화합니다. [Raydium CPMM 졸업](/ko/smart-contracts/genesis/raydium-cpmm-graduation)을 참조하세요. Genesis API 호출자는 본딩 커브의 `RaydiumLP` 펀드 플로우에 있는 `burnLp` 필드로 제어합니다. [본딩 커브 LP 소각](/ko/api/create-launch#bonding-curve-lp-burn)을 참조하세요.

## LP 토큰 잠금 동작 방식

프로그램 잠금은 LP 토큰을 **버킷 서명자 PDA**(개인 키가 없는 프로그램 파생 주소)가 소유한 ATA에 예치합니다. `RaydiumCpmmBucketV2` 계정은 `lpLockSchedule.startCondition`과 `cliffCondition`을 모두 `{ __kind: 'Never' }`로 설정해 인출을 막습니다.

1. 본딩 커브가 완판됨(`baseTokenBalance`가 0에 도달)
2. 졸업이 발동됨 — 누적된 SOL과 토큰이 Raydium CPMM 풀로 이전됨
3. Raydium이 LP 토큰을 Genesis 프로그램에 반환함
4. LP 토큰이 버킷 서명자의 ATA에 예치됨
5. `lpLockSchedule`의 시작 조건과 클리프 조건이 `Never`이므로 LP 토큰은 프로그램 잠금된 상태로 유지됨

## 온체인에서 LP 토큰 검증하기 {% #verifying-lp-tokens-onchain %}

`RaydiumCpmmBucketV2` 계정을 가져오면 졸업한 본딩 커브의 LP가 소각되었는지 프로그램 잠금되었는지 알 수 있습니다.

### 계정 도출

관련된 세 가지 계정:

| 계정 | 설명 | 도출 방법 |
|---------|-------------|---------------|
| **Raydium Bucket PDA** | 졸업 상태와 LP 정책을 저장하는 `RaydiumCpmmBucketV2` 계정 | `findRaydiumCpmmBucketV2Pda(umi, { genesisAccount, bucketIndex })` |
| **Bucket Signer PDA** | 잠금 경로에서 LP 토큰 ATA를 소유하는 PDA — 개인 키가 없음 | `findRaydiumBucketSignerPda(umi, { bucket })` |
| **Bucket Signer ATA** | 프로그램 잠금된 LP 토큰을 보관하는 연결 토큰 계정. 소각 경로에서는 생성되지 않음 | 버킷 서명자 + LP 민트를 사용한 표준 ATA 도출 |

### 버킷 가져오기와 확인

```typescript {% title="verify-lp-tokens.ts" showLineNumbers=true %}
import {
  genesis,
  findRaydiumCpmmBucketV2Pda,
  fetchRaydiumCpmmBucketV2,
  findRaydiumBucketSignerPda,
  findLpMintPda,
  RAYDIUM_CP_SWAP_PROGRAM_ID_MAINNET,
} from '@metaplex-foundation/genesis';
import { publicKey } from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';

const umi = createUmi('https://api.mainnet-beta.solana.com').use(genesis());

const genesisAccount = publicKey('YOUR_GENESIS_ACCOUNT_PUBKEY');

// 1. Derive the Raydium bucket PDA
const [raydiumBucketPda] = findRaydiumCpmmBucketV2Pda(umi, {
  genesisAccount,
  bucketIndex: 0,
});

// 2. Fetch the bucket account
const raydiumBucket = await fetchRaydiumCpmmBucketV2(umi, raydiumBucketPda);
console.log('LP token balance:', raydiumBucket.lpTokenBalance);

// 3. Burned? The BurnLp extension is set and every LP token was burned
if (raydiumBucket.extensions.burnLp.__option === 'Some') {
  console.log('LP policy: burned at graduation');
  console.log('LP tokens burned:', raydiumBucket.lpTokensBurned);
  // Expected after graduation: lpTokensBurned === lpTokenBalance
}

// 4. Program-locked? The lock schedule never opens
const lpLockSchedule = raydiumBucket.extensions.lpLockSchedule;
if (lpLockSchedule.__option === 'Some') {
  console.log('LP policy: program-locked');
  console.log('LP lock start condition:', lpLockSchedule.value.startCondition.__kind);
  console.log('LP lock cliff condition:', lpLockSchedule.value.cliffCondition.__kind);
  // Expected output: both "Never"

  // 5. Derive where the locked LP tokens are held
  const [bucketSignerPda] = findRaydiumBucketSignerPda(umi, {
    bucket: raydiumBucketPda,
  });
  const [lpMint] = findLpMintPda(umi, RAYDIUM_CP_SWAP_PROGRAM_ID_MAINNET, raydiumBucket.poolState);
  const [bucketSignerAta] = findAssociatedTokenPda(umi, {
    mint: lpMint,
    owner: bucketSignerPda,
  });

  console.log('Bucket signer (LP token owner):', bucketSignerPda);
  console.log('LP mint:', lpMint);
  console.log('Bucket signer ATA (holds LP tokens):', bucketSignerAta);
}
```

### 소각된 LP 포지션의 예상 출력

졸업 시 LP를 소각한 본딩 커브는 일치하는 잔액을 출력합니다:

```
LP token balance: 123456789
LP policy: burned at graduation
LP tokens burned: 123456789
```

`lpTokensBurned`가 `lpTokenBalance`와 같다는 것은 졸업 시 LP 포지션 전체가 파괴되었음을 증명합니다.

### 프로그램 잠금된 LP 포지션의 예상 출력

LP를 프로그램 잠금한 본딩 커브는 `Never` 조건을 출력합니다:

```
LP token balance: 123456789
LP policy: program-locked
LP lock start condition: Never
LP lock cliff condition: Never
Bucket signer (LP token owner): <PDA address>
LP mint: <LP mint address>
Bucket signer ATA (holds LP tokens): <ATA address>
```

`startCondition.__kind` 값이 `Never`이면 베스팅이 시작되지 않음을 확인하고, `cliffCondition`의 `Never`는 클리프 해제가 없음을 확인합니다. 이 둘을 합쳐 LP 토큰을 인출할 수 없음을 증명합니다.

## RaydiumCpmmBucketV2 계정 필드

LP 결과를 나타내는 `RaydiumCpmmBucketV2` 계정 필드는 다음과 같습니다:

| 필드 | 타입 | 설명 |
|-------|------|-------------|
| `lpTokenBalance` | `bigint` | 졸업 시 버킷에 발행된 LP 토큰 수 |
| `lpTokensBurned` | `bigint` | 누적 소각된 LP 토큰 — 졸업 시 LP가 소각된 경우 `lpTokenBalance`와 같음 |
| `lpClaimAuthority` | `Option<PublicKey>` | LP 토큰을 청구하거나 소각할 수 있는 권한 — 권한이 설정되지 않은 경우 `None` |
| `lpTokensClaimed` | `bigint` | 누적 청구된 LP 토큰 (소각되었거나 완전히 잠긴 경우 0) |
| `bucketSigner` | `PublicKey` | 프로그램 잠금된 LP 토큰을 보관하는 ATA를 소유하는 PDA |
| `extensions.burnLp` | `Option<BurnLp>` | 졸업 시 LP 포지션을 소각하면 `Some` |
| `extensions.lpLockSchedule` | `Option<ClaimSchedule>` | LP 토큰의 베스팅 스케줄 — 프로그램 잠금에서는 `startCondition`이 `Never` |
| `poolState` | `PublicKey` | Raydium CPMM 풀 상태 계정의 주소 (LP 민트가 아님 — LP 민트를 얻으려면 풀 상태를 읽어야 함) |

### ClaimSchedule 필드

`lpLockSchedule` 확장은 다음 필드를 가진 `ClaimSchedule`입니다:

| 필드 | 타입 | 설명 |
|-------|------|-------------|
| `startCondition` | `Condition` | 청구가 시작될 수 있는 시점 — 프로그램 잠금의 경우 `{ __kind: 'Never' }` |
| `duration` | `bigint` | 베스팅 기간(초) (시작이 `Never`이면 무관) |
| `period` | `bigint` | 베스팅 주기 간격 (시작이 `Never`이면 무관) |
| `cliffCondition` | `Condition` | 베스팅의 클리프 조건 — LP 잠금에서도 `{ __kind: 'Never' }` |
| `cliffAmountBps` | `number` | 클리프 해제 비율(베이시스 포인트) (시작이 `Never`이면 무관) |

{% callout type="note" %}
`duration`, `period`, `cliffAmountBps` 필드는 `ClaimSchedule` 구조체에 존재하지만, `startCondition`과 `cliffCondition`이 모두 `Never`이면 기능적으로 무관합니다. 베스팅도 클리프 해제도 시작될 수 없습니다.
{% /callout %}

## 참고 사항

- 소각 기본값은 2026년 10월 29일부터 Genesis API 또는 metaplex.com으로 생성된 본딩 커브에 적용됩니다. 그 이전에 생성된 본딩 커브는 프로그램 잠금을 유지합니다. 결과는 버킷 생성 시 고정되며 졸업 후에는 바뀔 수 없습니다.
- Genesis API에서 `burnLp`는 본딩 커브 런칭에만 적용됩니다. Launch Pool 및 프리세일의 `RaydiumLP` 펀드 플로우는 이를 받지 않습니다.
- `burnLp`와 `lpLockSchedule`을 같은 버킷에 설정할 수 없습니다(`BurnLpConflictsWithLpLockSchedule`, 263).
- 소각 경로에서는 버킷 서명자의 LP ATA가 생성되지 않으므로, ATA가 없는 것은 정상이며 오류가 아닙니다.

## FAQ

### 졸업 시 LP 토큰은 소각되나요, 아니면 잠기나요?

Raydium CPMM 버킷에 따라 다릅니다. 버킷에 `BurnLp` 확장이 있으면 졸업 시 LP 포지션 전체가 소각됩니다. Genesis API 또는 metaplex.com으로 생성된 본딩 커브는 2026년 10월 29일부터 기본적으로 이를 설정합니다. 그렇지 않으면 LP 토큰은 버킷 서명자 PDA가 보유하며, `Never` 조건의 잠금 스케줄이 프로그램 잠금합니다.

### 졸업한 본딩 커브의 LP 토큰을 인출할 수 있는 지갑이 있나요?

아니요, 두 결과 모두 인출할 수 없습니다. 소각된 LP 토큰은 더 이상 존재하지 않습니다. 프로그램 잠금된 LP 토큰은 `startCondition`과 `cliffCondition`이 `Never`인 `lpLockSchedule` 아래에 있어, 이를 해제할 수 있는 명령어나 권한이 없습니다.

### LP 토큰에 무슨 일이 있었는지 온체인에서 어떻게 검증할 수 있나요?

Genesis SDK로 `RaydiumCpmmBucketV2` 계정을 가져옵니다. `extensions.burnLp`가 `Some`이고 `lpTokensBurned`가 `lpTokenBalance`와 같으면 LP는 소각된 것입니다. `extensions.lpLockSchedule`이 `Some`이고 `startCondition`과 `cliffCondition`이 모두 `Never`이면 LP는 프로그램 잠금된 것입니다. 전체 코드 예제는 [온체인에서 LP 토큰 검증하기](#verifying-lp-tokens-onchain)를 참조하세요.

### LP 토큰을 소각하는 것과 프로그램 잠금하는 것의 차이는 무엇인가요?

소각은 SPL Token burn 명령어로 토큰을 파괴해 유통에서 영구적으로 제거합니다. 프로그램 잠금은 베스팅이 `Never`로 설정된 PDA로 토큰을 전송합니다. 토큰은 온체인에 남아 있지만 어떤 지갑도 인출할 수 없습니다. 두 방식 모두 유동성을 영구적으로 만듭니다.

## 용어집

| 용어 | 정의 |
|------|------------|
| **Graduation** | 본딩 커브가 완판되면 트리거되는 자동 프로세스 — 누적된 SOL과 토큰을 Raydium CPMM 풀로 이전 |
| **LP Token** | Raydium CPMM 풀의 지분을 나타내는 유동성 공급자 토큰 |
| **BurnLp** | 졸업 시 LP 포지션 전체를 소각하는 Raydium CPMM 버킷 확장 |
| **Program-Locked** | 인출 경로가 없는 PDA 소유 계정에 보관된 토큰 — 접근할 수 없지만 온체인에서 검증 가능 |
| **Bucket Signer PDA** | 프로그램 잠금된 LP 토큰을 보관하는 ATA를 소유하는 프로그램 파생 주소; 개인 키가 없음 |
| **ClaimSchedule** | 시작 조건, 기간, 주기, 클리프를 가진 베스팅 구성 — Raydium 버킷에서 LP 토큰 해제 규칙을 정의하는 데 사용 |
| **Condition: Never** | 절대 충족되지 않는 조건 변형 — `lpLockSchedule`의 `startCondition`과 `cliffCondition` 모두에 사용되어 LP 토큰 청구를 방지 |
| **RaydiumCpmmBucketV2** | Raydium 풀 참조, LP 토큰 잔액, 소각된 LP 수, LP 정책을 포함해 졸업 후 상태를 저장하는 Genesis 계정 |
