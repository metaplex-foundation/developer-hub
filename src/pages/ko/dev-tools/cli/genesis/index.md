---
title: 개요
metaTitle: Genesis 개요 | Metaplex CLI
description: Metaplex CLI (mplx)를 사용해 token을 출시하는 Genesis CLI 명령어 개요입니다.
keywords:
  - Genesis CLI
  - token launch CLI
  - mplx genesis
  - Solana token launch
  - Metaplex CLI
about:
  - Genesis token launches
  - Metaplex CLI
  - token distribution
  - launch pools
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
faqs:
  - q: mplx genesis 명령어란 무엇인가요?
    a: mplx genesis 명령어 그룹을 사용하면 터미널에서 계정 생성, bucket 구성, 입금, 청구, 권한 취소까지 전체 Genesis token 출시를 실행할 수 있습니다.
  - q: Genesis에는 어떤 bucket 유형이 있나요?
    a: Genesis에는 네 가지 bucket 유형이 있습니다. Launch Pool(입금액에 따른 비례 배분), Presale(고정 가격 token 판매), unlocked(직접 청구할 수 있는 팀/트레저리 할당), bonding curve(즉시 거래가 가능한 상수곱 AMM)입니다.
  - q: 입금하기 전에 SOL을 래핑해야 하나요?
    a: 네. SOL을 quote token으로 사용하는 경우 bucket에 입금하기 전에 mplx toolbox sol wrap으로 먼저 래핑하세요.
  - q: finalize를 되돌릴 수 있나요?
    a: 아니요. finalize는 되돌릴 수 없습니다. finalize한 후에는 bucket을 더 추가할 수 없고 구성이 잠깁니다.
  - q: token 수량은 어떻게 지정하나요?
    a: 모든 수량은 base unit 단위입니다. decimals가 9이면 1,000,000 token = 1000000000000000 base unit입니다. 입금액은 quote token의 base unit(SOL은 lamports)을 사용합니다.
---

{% callout title="다루는 내용" %}
Genesis token 출시를 위한 전체 CLI 레퍼런스:
- **API 방식**: Genesis API를 통해 명령어 하나로 출시 생성 및 등록
- **수동 방식**: Genesis 계정 생성, bucket 구성, 입금, 청구, 권한 취소
{% /callout %}

## 요약 {% #summary %}

`mplx genesis` 명령어를 사용하면 터미널에서 계정 생성, bucket 구성, 입금, 청구, 권한 취소까지 전체 Genesis token 출시를 실행할 수 있습니다.

- **도구**: `genesis` 명령어 그룹이 있는 Metaplex CLI (`mplx`)
- **Bucket 유형**: Launch Pool (비례 배분), Presale (고정 가격), unlocked (트레저리), bonding curve (상수곱 AMM)
- **Quote token (수동 방식)**: 기본값은 Wrapped SOL, 모든 SPL token mint 주소 지원
- **Quote token (API 방식)**: 현재 SOL 또는 USDC만 지원
- **되돌릴 수 없는 작업**: `finalize`와 `revoke`는 취소할 수 없습니다
- **finalize 요건**: bucket 할당량의 합이 `totalSupply`와 같아야 하고, 모든 Launch Pool과 Presale은 `--endBehavior`로 조달한 quote token의 100%를 배분해야 하며, `--minimumQuoteTokenThreshold`가 있는 Launch Pool은 합계 100%의 `--failureReallocation`이 필요합니다

**바로가기:** [사전 요구 사항](#prerequisites) · [전체 흐름](#general-flow) · [명령어 레퍼런스](#command-reference) · [일반적인 오류](#common-errors) · [FAQ](#faq) · [용어집](#glossary)

## 사전 요구 사항 {% #prerequisites %}

- Metaplex CLI가 설치되어 있고 `PATH`에 있을 것
- Solana 키페어 파일 (예: `~/.config/solana/id.json`)
- 트랜잭션 수수료용 SOL
- `mplx config rpc add`로 구성했거나 `-r`로 전달하는 RPC 엔드포인트

설정 확인:

```bash {% title="Check CLI" %}
mplx genesis --help
```

## 전체 흐름 {% #general-flow %}

Genesis CLI로 token을 출시하는 방법은 두 가지입니다:

### API 방식 (권장)

`genesis launch create`를 사용하면 Genesis API 호출, 트랜잭션 생성 및 서명, Metaplex 플랫폼 등록까지 한 번의 명령어로 처리합니다. 출시 유형은 **launchpool**(기본값, 48시간 입금 기간)과 **bonding-curve**(즉시 거래) 두 가지입니다. API로 생성한 출시는 [metaplex.com](https://www.metaplex.com)과 호환되며, 공개 출시 페이지와 함께 플랫폼에 표시됩니다.

```bash {% title="Launchpool (default)" %}
mplx genesis launch create \
  --name "My Token" --symbol "MTK" \
  --image "https://gateway.irys.xyz/abc123" \
  --tokenAllocation 500000000 \
  --depositStartTime 2025-03-01T00:00:00Z \
  --raiseGoal 250 --raydiumLiquidityBps 5000 \
  --fundsRecipient <WALLET_ADDRESS>
```

```bash {% title="Bonding curve (instant)" %}
mplx genesis launch create --launchType bonding-curve \
  --name "My Token" --symbol "MTK" \
  --image "https://gateway.irys.xyz/abc123"
```

자세한 내용은 [Launch (API)](/dev-tools/cli/genesis/launch)를 참조하세요.

### 수동 방식

모든 단계를 직접 제어하려면:

1. **생성** — `genesis create`로 Genesis 계정과 token mint를 설정합니다.
2. **Bucket 추가** — token 배분 방식을 정하는 bucket을 하나 이상 추가합니다. 비례 배분은 `bucket add-launch-pool`, 고정 가격 판매는 `bucket add-presale`, 팀/트레저리 할당은 `bucket add-unlocked`를 사용합니다. Launch Pool 및 Presale bucket에는 조달한 quote token을 다른 bucket(보통 unlocked bucket)으로 보내는, 합계 `10000` bps의 `--endBehavior` 값이 필요합니다.
3. **Finalize** — `genesis finalize`로 구성을 잠급니다. bucket 할당량의 합이 `totalSupply`와 같아야 합니다. 이 단계 이후에는 bucket을 더 추가할 수 없습니다.
4. **입금** — 사용자는 입금 기간 동안 `genesis deposit` 또는 `genesis presale deposit`으로 quote token(예: Wrapped SOL)을 bucket에 입금합니다.
5. **출금** (선택) — 사용자는 입금 기간 동안 `genesis withdraw`로 Launch Pool에서 출금할 수 있습니다.
6. **전환** — 입금이 마감된 후 각 Launch Pool에 `genesis transition`을 호출합니다. 조달한 quote token을 `--endBehavior` bucket으로 전달하거나, 조달이 임계값에 못 미친 경우에는 base token을 `--failureReallocation` bucket으로 이동합니다. Presale bucket은 처리하지 않습니다([Presale](/dev-tools/cli/genesis/presale#end-behaviors-on-a-presale) 참조).
7. **청구** — 청구 기간이 열리면 사용자는 `genesis claim` 또는 `genesis presale claim`으로 base token을 청구합니다. 트레저리 지갑은 `genesis claim-unlocked`를 사용합니다.
8. **권한 취소** (선택) — `genesis revoke`는 token의 mint 권한 및/또는 freeze 권한을 영구적으로 취소합니다.

수동 방식을 사용했고 공개 출시 페이지가 필요하면, `genesis launch register`로 Genesis 계정을 Metaplex 플랫폼에 등록하세요.

`genesis fetch`와 `genesis bucket fetch`로 언제든지 출시 상태를 확인할 수 있습니다.

## 명령어 레퍼런스 {% #command-reference %}

| 명령어 | 설명 |
|--------|------|
| `genesis launch create` | Genesis API로 출시 생성 및 등록 (올인원) |
| `genesis launch register` | 기존 Genesis 계정을 Metaplex 플랫폼에 등록 |
| `genesis create` | 새 Genesis 계정과 token 생성 |
| `genesis finalize` | 구성을 잠그고 출시 활성화 |
| `genesis fetch` | Genesis 계정 정보 조회 |
| `genesis revoke` | mint/freeze 권한 취소 |
| `genesis bucket add-launch-pool` | Launch Pool bucket 추가 |
| `genesis bucket add-presale` | Presale bucket 추가 |
| `genesis bucket add-unlocked` | unlocked(트레저리) bucket 추가 |
| [`genesis bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) | Launch Pool 또는 Presale bucket의 end behavior 설정 |
| `genesis bucket fetch` | 유형별 bucket 정보 조회 |
| `genesis bucket index` | Genesis 계정의 bucket 목록 조회 및 인덱싱 |
| [`genesis swap`](/dev-tools/cli/genesis/bonding-curve#swap-buy-and-sell) | bonding curve에서 token 매수 또는 매도 |
| `genesis deposit` | Launch Pool에 입금 |
| `genesis withdraw` | Launch Pool에서 출금 |
| `genesis transition` | 입금 기간 후 end behavior 실행 |
| `genesis claim` | Launch Pool에서 token 청구 |
| `genesis claim-unlocked` | unlocked bucket에서 청구 |
| `genesis presale deposit` | Presale bucket에 입금 |
| `genesis presale claim` | Presale bucket에서 token 청구 |

## 참고 {% #notes %}

- `totalSupply`와 `allocation`은 base unit 단위입니다. decimals가 9이면 `1000000000000000` = 1,000,000 token입니다
- 입금 및 출금 금액은 quote token의 base unit 단위입니다 (SOL은 lamports, 1 SOL = 1,000,000,000 lamports)
- SOL을 quote token으로 사용하는 경우 `mplx toolbox sol wrap <amount>`로 먼저 래핑하세요
- finalize는 되돌릴 수 없습니다. `genesis finalize`를 실행하기 전에 모든 bucket 구성을 다시 확인하세요
- quote 배분의 합계가 `10000` bps가 아닌 Launch Pool이나 Presale이 있거나, 최소 quote token 임계값이 있는 bucket의 failure reallocation 합계가 `10000` bps가 아니면 `genesis finalize`가 실패합니다. bucket 명령어는 트랜잭션을 보내기 전에 두 가지를 모두 확인합니다
- `genesis create`, `genesis bucket`의 추가 및 설정 명령어, `genesis finalize`는 트랜잭션이 확정(confirm)되지 않으면 실패로 보고합니다
- 단계가 실패하면 CLI가 출력하는 재시도 명령어에 `--config`, `--keypair`, `--payer`, `--rpc` 플래그가 그대로 포함됩니다. API 키가 들어 있을 수 있는 RPC URL은 `<YOUR_RPC_URL>`로 출력되므로, 명령어를 실행하기 전에 바꿔 넣으세요. localhost와 Solana 공개 엔드포인트는 그대로 출력됩니다
- 모든 명령어의 전체 플래그 설명은 `mplx genesis <command> --help`를 실행하세요
- 개념, 생명주기 상세, SDK 가이드는 [Genesis 문서](/smart-contracts/genesis)를 참조하세요

## 일반적인 오류 {% #common-errors %}

| 오류 | 원인 | 해결 방법 |
|------|------|-----------|
| Account not found | Genesis 주소가 잘못되었거나 네트워크가 다름 | 주소를 확인하고 `mplx config rpc list`로 RPC 엔드포인트를 확인하세요 |
| Genesis already finalized | `finalize` 후에 bucket을 추가하려 함 | finalize는 되돌릴 수 없습니다. 구성이 잘못되었다면 새 Genesis 계정을 만드세요 |
| Allocation exceeds total supply | bucket 할당량의 합이 `totalSupply`를 초과함 | 합계가 `totalSupply` 이하가 되도록 할당량을 줄이세요 |
| Deposit period not active | 입금 기간 밖에서 입금함 | `genesis bucket fetch`로 타임스탬프를 확인하세요. 입금은 `depositStart`와 `depositEnd` 사이에만 가능합니다 |
| Claim period not active | 청구 기간이 열리기 전에 청구함 | `claimStart` 타임스탬프 이후까지 기다리세요 |
| Insufficient funds | 지갑에 SOL 또는 quote token이 부족함 | 지갑을 충전하고 필요하면 `mplx toolbox sol wrap`으로 SOL을 래핑하세요 |
| No wrapped SOL | 래핑하지 않은 SOL을 입금함 | 먼저 SOL을 래핑하세요: `mplx toolbox sol wrap <amount>` |
| `Total supply must be fully allocated before finalize` | bucket 할당량의 합이 `totalSupply`보다 적음 | 할당량의 합이 `totalSupply`와 같아질 때까지 bucket을 추가하세요 |
| `InvalidBehaviorDestination` (오류 269) | behavior가 존재하지 않거나 받을 수 없는 bucket을 가리킴 | bucket을 추가하거나 `bucket set-behaviors`로 behavior가 다른 bucket을 가리키게 하세요 |
| `MissingCancelReallocationBehavior` (오류 279) | 취소 가능한 claim schedule bucket에 cancel reallocation이 없음. CLI로는 생성하거나 설정할 수 없음 | [Genesis SDK](/smart-contracts/genesis/sdk/javascript)의 `setClaimScheduleBucketV2Behaviors`로 설정하세요 |
| `IncompleteQuoteRouting` (오류 277) | `genesis finalize`가 `--endBehavior` 비율의 합계가 정확히 10000 bps가 아닌 Launch Pool 또는 Presale을 발견함 | finalize하기 전에 bucket 조달액의 100%를 배분하세요 (아래 참조) |
| `MissingFailureReallocationBehavior` (오류 278) | `genesis finalize`가 `--minimumQuoteTokenThreshold`는 있고 `--failureReallocation`은 없는 bucket을 발견함 | finalize하기 전에 합계 10000 bps의 failure reallocation을 추가하세요 (아래 참조) |
| `IncompleteFailureReallocation` (오류 280) | `genesis finalize`가 `--failureReallocation` 비율의 합계가 정확히 10000 bps가 아닌 임계값 bucket을 발견함 | finalize하기 전에 failure reallocation 합계를 정확히 10000 bps로 맞추세요 (아래 참조) |

### finalize 전에 불완전한 end behavior 수정하기 {% #fixing-incomplete-end-behaviors-before-finalize %}

[`genesis bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors)로 Launch Pool 또는 Presale bucket의 end behavior를 설정하거나 교체한 다음 `genesis finalize`를 다시 실행하세요. 오류 269, 277, 278, 280이 발생해도 Genesis 계정은 finalize되지 않은 상태이므로 behavior를 수정할 수 있습니다. CLI는 원래 오류 위에 오류 이름과 힌트를 출력합니다. 예:

```text {% title="genesis finalize error 277" %}
IncompleteQuoteRouting: a launch pool or presale bucket's end behaviors (--endBehavior) do not total exactly 10000 bps. The Genesis account is not finalized, so the behaviors can still be fixed with "mplx genesis bucket set-behaviors <GENESIS> --bucket <BUCKET> ..." before finalizing again.
```

behavior 트랜잭션이 실패했거나, 대상 bucket을 추가하지 않았거나, 이전 버전의 CLI나 다른 클라이언트로 bucket을 만든 경우에 이 작업이 필요합니다. 규칙은 [End Behaviors](/smart-contracts/genesis/end-behaviors)를 참조하세요.

## FAQ {% #faq %}

**mplx genesis 명령어란 무엇인가요?**
`mplx genesis` 명령어 그룹을 사용하면 터미널에서 계정 생성, bucket 구성, 입금, 청구, 권한 취소까지 전체 Genesis token 출시를 실행할 수 있습니다.

**Genesis에는 어떤 bucket 유형이 있나요?**
Genesis에는 네 가지 bucket 유형이 있습니다: **Launch Pool**(입금액에 따른 비례 배분), **Presale**(고정 가격 token 판매), **unlocked**(직접 청구할 수 있는 팀/트레저리 할당), **bonding curve**(즉시 거래가 가능한 상수곱 AMM).

**입금하기 전에 SOL을 래핑해야 하나요?**
네. SOL을 quote token으로 사용하는 경우 bucket에 입금하기 전에 `mplx toolbox sol wrap <amount>`로 먼저 래핑하세요.

**finalize를 되돌릴 수 있나요?**
아니요. finalize는 되돌릴 수 없습니다. finalize한 후에는 bucket을 더 추가할 수 없고 구성이 잠깁니다. `genesis finalize`를 실행하기 전에 모든 것을 다시 확인하세요.

**token 수량은 어떻게 지정하나요?**
모든 수량은 base unit 단위입니다. decimals가 9이면 1,000,000 token = `1000000000000000` base unit입니다. 입금액은 quote token의 base unit을 사용합니다 (SOL은 lamports, 1 SOL = 1,000,000,000 lamports).

**같은 유형의 bucket을 여러 개 만들 수 있나요?**
네. `--bucketIndex` 플래그로 같은 유형의 bucket마다 다른 인덱스를 지정하세요.

## 용어집 {% #glossary %}

| 용어 | 정의 |
|------|------|
| **Genesis Account** | 전체 token 출시를 관리하는 PDA. 구성, bucket 참조, mint 권한을 보유합니다 |
| **Bucket** | token의 일부를 어떻게 할당하고 배분할지 정의하는 Genesis 출시 내의 배분 채널 |
| **Launch Pool** | 정해진 기간 동안 입금을 받아 입금자에게 token을 비례 배분하는 bucket 유형 |
| **Presale** | `quoteCap / allocation`으로 정해지는 고정 가격에 token을 판매하는 bucket 유형 |
| **Unlocked Bucket** | 팀/트레저리용 bucket 유형. 지정된 수령인이 token이나 전달된 quote token을 직접 청구할 수 있습니다 |
| **Quote Token** | base token을 받기 위해 사용자가 입금하는 token (보통 Wrapped SOL) |
| **Base Token** | 출시되어 입금자에게 배분되는 token |
| **Base Units** | token의 가장 작은 단위. decimals가 9이면 1 token = 1,000,000,000 base unit |
| **End Behavior** | Launch Pool 또는 Presale이 조달한 quote token(조달에 실패하면 base token)을 대상 bucket으로 전달하는 규칙 |
| **Failure Reallocation** | 조달에 실패하면 임계값 bucket의 base token을 대상 bucket으로 보내는 규칙. 합계가 10000 bps여야 합니다 |
| **Finalize** | Genesis 구성을 잠그고 출시를 활성화하는, 되돌릴 수 없는 작업 |
| **Claim Schedule** | 청구 기간이 열린 후 token이 시간에 따라 릴리스되는 방식을 정하는 베스팅 규칙 |
| **Allocation** | 특정 bucket에 할당된 base token 수량. base unit으로 지정합니다 |
