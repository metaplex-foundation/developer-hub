---
title: Launch Pool
metaTitle: Launch Pool | Metaplex CLI
description: Metaplex CLI를 사용하여 Launch Pool bucket을 생성하고, 입금, 출금, 전환, token 청구를 수행합니다.
keywords:
  - launch pool
  - genesis launch pool
  - token distribution
  - proportional distribution
  - mplx genesis deposit
  - mplx genesis refund
  - soft cap
  - oversubscription
about:
  - launch pool bucket
  - proportional token distribution
  - deposit and claim lifecycle
  - end behaviors
  - soft caps
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Add an unlocked bucket to receive the raised quote tokens
  - Add a launch pool bucket with allocation, time windows, and end behaviors totalling 10000 bps using bucket add-launch-pool
  - Optionally configure a minimum threshold with failure reallocation, penalties, vesting, and allowlists
  - Wrap SOL and deposit quote tokens during the deposit window
  - Transition collected funds to destination buckets after deposits close
  - Claim base tokens proportional to your deposit after the claim period opens
  - Refund excess deposits with the refund command if the pool exceeded its soft cap
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: Launch Pool에서 token은 어떻게 배분되나요?
    a: token은 비례 배분됩니다. 풀의 총 quote token 중 10%를 입금했다면, bucket의 base token 할당량의 10%를 받습니다.
  - q: 입금 후 출금할 수 있나요?
    a: 네, 하지만 입금 기간 동안만 가능합니다. 입금 기간이 종료되면 더 이상 출금할 수 없습니다.
  - q: End behavior란 무엇인가요?
    a: End behavior는 입금 기간이 끝난 후 Launch Pool에서 모인 quote token을 대상 bucket(보통 unlocked bucket)으로 전달합니다. endBehavior 플래그는 필수이며 비율의 합계는 10000 bps여야 합니다. transition 명령어로 실행합니다.
  - q: Claim schedule이란 무엇인가요?
    a: Claim schedule은 token 청구에 베스팅을 추가합니다. token이 한꺼번에 지급되지 않고 시간에 따라 점진적으로 릴리스되며, 선택적으로 클리프 기간을 둘 수 있습니다.
  - q: softCap 플래그는 무엇을 하나요?
    a: softCap 플래그는 Launch Pool이 보유하는 quote token의 상한을 정합니다. 상한을 넘는 입금도 받아들여지고 출시는 성공하지만, 초과분은 refund 명령어로 비례 환불됩니다. token 할당량에는 영향이 없습니다.
  - q: softCap과 minimumQuoteTokenThreshold의 차이는 무엇인가요?
    a: softCap은 상한이며 출시를 실패시키지 않습니다. minimumQuoteTokenThreshold는 하한으로, 입금액이 이에 못 미치면 출시가 실패하고 입금자는 전액을 환불받을 수 있습니다. minimumQuoteTokenThreshold에는 합계 10000 bps의 failureReallocation 플래그가 필요합니다. 둘은 함께 사용할 수 있으며, softCap은 minimumQuoteTokenThreshold 이상이어야 합니다.
  - q: failureReallocation 플래그는 무엇을 하나요?
    a: failureReallocation은 조달액이 minimumQuoteTokenThreshold에 못 미칠 때 Launch Pool의 base token을 받을 bucket을 지정합니다. minimumQuoteTokenThreshold를 사용하면 필수이며, 비율의 합계가 10000 bps가 아니면 Genesis 프로그램이 출시의 finalize를 거부합니다.
  - q: refund 명령어는 언제 사용할 수 있나요?
    a: 입금 기간이 종료된 후, 출시가 최소 quote token 임계값에 못 미쳤거나 소프트 캡을 초과한 경우에만 사용할 수 있습니다. 그 외의 경우 명령어는 풀이 환불 대상이 아니라고 알립니다.
---

{% callout title="수행할 작업" %}
CLI에서 전체 Launch Pool 생명주기를 실행합니다:
- 할당량과 시간 창으로 Launch Pool bucket 추가
- 선택적 페널티, 베스팅, allowlist 구성
- 입금, 출금, 전환, token 청구
{% /callout %}

## 요약 {% #summary %}

Launch Pool은 정해진 기간 동안 입금을 받아 token을 비례 배분합니다. 이 페이지는 bucket 생성부터 token 청구까지 전체 Launch Pool 생명주기를 다룹니다.

- **배분**: 비례 배분 — 입금 비율이 token 비율을 결정
- **명령어**: `bucket add-launch-pool`, `bucket set-behaviors`, `deposit`, `withdraw`, `transition`, `claim`, `refund`
- **필수 배분 설정**: `--endBehavior`는 조달한 quote token의 100%(10000 bps)를 다른 bucket으로 보내야 하며, 그렇지 않으면 Genesis 프로그램이 finalize를 거부합니다
- **선택 기능**: 소프트 캡, 최소 임계값(`--failureReallocation` 필요), 입금/출금 페널티, 보너스 스케줄, 청구 베스팅, allowlist
- **Quote token**: 기본값은 Wrapped SOL — 입금 전에 SOL을 래핑하세요

{% callout type="note" %}
이 페이지는 Launch Pool bucket만 다룹니다. Presale 및 unlocked bucket, Genesis 계정 생성, finalize는 각 CLI 페이지에서 설명합니다.
{% /callout %}

**바로가기:** [Bucket 추가](#add-launch-pool-bucket) · [소프트 캡](#soft-cap-and-minimum-threshold) · [입금](#deposit) · [출금](#withdraw) · [전환](#transition) · [청구](#claim) · [환불](#refund) · [전체 생명주기](#full-lifecycle-example) · [일반적인 오류](#common-errors) · [FAQ](#faq)

## Launch Pool Bucket 추가 {% #add-launch-pool-bucket %}

`mplx genesis bucket add-launch-pool` 명령어는 Genesis 계정에 Launch Pool bucket을 추가하고, 조달한 quote token을 배분하는 [end behavior](/smart-contracts/genesis/end-behaviors)를 함께 설정합니다.

```bash {% title="Add a launch pool bucket" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

{% callout type="warning" %}
`--endBehavior`는 필수이며 비율의 합계가 정확히 `10000` bps여야 합니다. Launch Pool이 조달한 quote token의 100%보다 적거나 많게 배분하는 출시는 Genesis 프로그램이 finalize를 거부합니다(`IncompleteQuoteRouting`, 오류 277).

대상은 보통 [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket)입니다. CLI는 무언가를 보내기 전에 각 대상을 읽어 확인합니다:

- 이미 존재하는 계정은 이 Genesis 계정의 bucket이어야 합니다. `--endBehavior`는 unlocked bucket 또는 Raydium bucket, `--failureReallocation`은 unlocked bucket이어야 합니다. 그렇지 않으면 명령어가 실패합니다.
- 아직 존재하지 않는 대상은 경고만 출력하므로, 나중에 해당 bucket을 추가할 수 있습니다. 그 bucket이 생길 때까지 finalize는 실패합니다.

Launch Pool은 생성되었지만 behavior 설정이 실패하면, 명령어는 재시도할 [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 명령어가 포함된 경고를 출력합니다.
{% /callout %}

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--allocation <string>` | `-a` | base unit 단위의 base token 할당량 | 예 |
| `--depositStart <string>` | | 입금 시작 Unix 타임스탬프 | 예 |
| `--depositEnd <string>` | | 입금 종료 Unix 타임스탬프 | 예 |
| `--claimStart <string>` | | 청구 시작 Unix 타임스탬프 | 예 |
| `--claimEnd <string>` | | 청구 종료 Unix 타임스탬프 | 예 |
| `--bucketIndex <integer>` | `-b` | bucket 인덱스 (기본값: 0) | 아니요 |
| `--endBehavior <string>` | | 조달한 quote token을 보낼 곳. 형식: `<destinationBucketAddress>:<percentageBps>` (`10000` = 100%). 각 값은 1에서 10000 사이의 정수. 여러 번 지정 가능하며 합계는 `10000` | 예 |
| `--minimumDeposit <string>` | | 트랜잭션당 최소 입금액 (base unit) | 아니요 |
| `--depositLimit <string>` | | 사용자당 최대 입금액 (base unit) | 아니요 |
| `--minimumQuoteTokenThreshold <string>` | | 하한: bucket이 성공하는 데 필요한 최소 quote token 총액. `--failureReallocation` 필요 | 아니요 |
| `--failureReallocation <string>` | | 조달에 실패하면 base token을 보낼 곳. 형식: `<destinationBucketAddress>:<percentageBps>`. 각 값은 1에서 10000 사이의 정수. 여러 번 지정 가능하며 합계는 `10000` | `--minimumQuoteTokenThreshold` 사용 시 |
| `--softCap <string>` | | 상한: bucket이 보유하는 최대 quote token 총액. 이를 넘는 입금은 비례 환불 | 아니요 |
| `--depositPenalty <json>` | | 페널티 스케줄 JSON | 아니요 |
| `--withdrawPenalty <json>` | | 출금 페널티 스케줄 JSON (depositPenalty와 같은 형식) | 아니요 |
| `--bonusSchedule <json>` | | 보너스 스케줄 JSON | 아니요 |
| `--claimSchedule <json>` | | 청구 베스팅 스케줄 JSON | 아니요 |
| `--allowlist <json>` | | allowlist 구성 JSON | 아니요 |

### JSON 옵션 형식

**페널티 스케줄** (입금 또는 출금):
```json {% title="Penalty schedule format" %}
{"slopeBps":0,"interceptBps":200,"maxBps":200,"startTime":0,"endTime":0}
```

**보너스 스케줄**:
```json {% title="Bonus schedule format" %}
{"slopeBps":0,"interceptBps":0,"maxBps":0,"startTime":0,"endTime":0}
```

**청구 베스팅 스케줄**:
```json {% title="Claim schedule format" %}
{"startTime":0,"endTime":0,"period":0,"cliffTime":0,"cliffAmountBps":0}
```

**Allowlist**:
```json {% title="Allowlist format" %}
{"merkleTreeHeight":10,"merkleRoot":"<hex>","endTime":0,"quoteCap":0}
```

### 예제

1. 모든 조달액을 하나의 unlocked bucket으로 보내는 기본 Launch Pool:
```bash {% title="Basic launch pool" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

2. 분할 end behavior와 최소 입금액 지정:
```bash {% title="With split end behaviors" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<TREASURY_BUCKET_ADDRESS>:8000" \
  --endBehavior "<TEAM_BUCKET_ADDRESS>:2000" \
  --minimumDeposit 100000000
```

3. 청구 베스팅 지정:
```bash {% title="With claim vesting" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000" \
  --claimSchedule '{"startTime":1704153601,"endTime":1735689600,"period":86400,"cliffTime":1704240000,"cliffAmountBps":1000}'
```

4. 하한과 상한 지정:
```bash {% title="With minimum threshold and soft cap" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000" \
  --minimumQuoteTokenThreshold 10000000000 \
  --failureReallocation "<UNLOCKED_BUCKET_ADDRESS>:10000" \
  --softCap 100000000000
```

## 소프트 캡과 최소 임계값 {% #soft-cap-and-minimum-threshold %}

`--softCap` 플래그는 Launch Pool이 보유하는 quote token의 상한을 정하고, `--minimumQuoteTokenThreshold`는 성공하기 위해 조달해야 하는 최소 금액을 정합니다. 둘 다 선택 사항이고, quote token의 최소 단위(Wrapped SOL은 lamports)로 표시하며, 함께 사용할 수 있습니다. 임계값을 지정하면 `--failureReallocation`도 필요합니다.

| 플래그 | 역할 | 기준을 벗어난 경우 |
|--------|------|--------------------|
| `--minimumQuoteTokenThreshold` | 하한 | 출시가 실패하며, 모든 입금자가 전액 환불을 받을 수 있음 |
| `--softCap` | 상한 | 출시는 성공하며, 상한을 넘는 초과분은 비례 환불됨 |

{% callout type="warning" %}
`--minimumQuoteTokenThreshold`에는 합계가 정확히 `10000` bps인 `--failureReallocation <destinationBucketAddress>:<percentageBps>` 값이 하나 이상 필요합니다. 이 값은 조달에 실패할 때 Launch Pool의 base token을 받을 bucket(보통 unlocked bucket)을 지정합니다. 이 값이 없으면 Genesis 프로그램이 출시의 finalize를 거부하므로(`MissingFailureReallocationBehavior`, 오류 278, 또는 `IncompleteFailureReallocation`, 오류 280), CLI는 트랜잭션을 보내기 전에 명령어를 거부합니다. 동작 방식은 [failure handling](/smart-contracts/genesis/end-behaviors#failure-handling-with-transmit-failure)을 참조하세요.
{% /callout %}

소프트 캡은 상한에 도달해도 입금을 거부하지 않습니다. 전체 기간 동안 입금을 계속 받고, base token 할당량 전부가 비례 배분되며, 초과한 quote token만 반환됩니다. 따라서 입금이 아무리 초과해도 실효 가격은 `softCap / allocation`을 넘지 않습니다.

{% callout type="note" %}
`--softCap`은 0보다 커야 하고 `--minimumQuoteTokenThreshold` 이상이어야 합니다. CLI는 트랜잭션을 보내기 전에 두 가지를 모두 확인하므로, 설정이 잘못되면 프로그램의 `InvalidSoftCap` 또는 `SoftCapBelowThreshold`가 아니라 즉시 실패합니다.
{% /callout %}

비례 환불 계산과 소프트 캡이 Raydium graduation 가격에 미치는 영향 등 프로토콜 동작은 [Launch Pool Soft Cap](/smart-contracts/genesis/launch-pool#launch-pool-soft-cap)을 참조하세요.

## 입금 {% #deposit %}

`mplx genesis deposit` 명령어는 입금 기간 동안 Launch Pool bucket에 quote token을 입금합니다. SOL을 quote token으로 사용한다면 먼저 래핑하세요.

```bash {% title="Deposit into launch pool" %}
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--amount <string>` | `-a` | base unit 단위의 quote token 금액 (예: lamports) | 예 |
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket의 인덱스 (기본값: 0) | 아니요 |

### 예제

1. SOL을 래핑하고 10 SOL 입금:
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## 출금 {% #withdraw %}

`mplx genesis withdraw` 명령어는 Launch Pool bucket에서 quote token을 출금합니다. 입금 기간에만 사용할 수 있습니다.

```bash {% title="Withdraw from launch pool" %}
mplx genesis withdraw <GENESIS_ADDRESS> --amount 5000000000 --bucketIndex 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--amount <string>` | `-a` | 출금할 quote token 금액 (base unit) | 예 |
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket의 인덱스 (기본값: 0) | 아니요 |

## 전환 {% #transition %}

`mplx genesis transition` 명령어는 입금 기간이 끝난 후 end behavior를 실행하여, 모인 quote token을 대상 bucket으로 이동합니다.

```bash {% title="Transition end behaviors" %}
mplx genesis transition <GENESIS_ADDRESS> --bucketIndex 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket의 인덱스 | 예 |

### 참고

- 입금 기간이 끝난 후에 호출해야 합니다
- `--endBehavior`로 설정한 end behavior를 실행합니다. 모든 Launch Pool에 설정되어 있습니다
- 조달액이 `--minimumQuoteTokenThreshold`에 못 미친 경우, 같은 명령어가 bucket의 base token을 `--failureReallocation` 대상으로 이동합니다

## 청구 {% #claim %}

`mplx genesis claim` 명령어는 Launch Pool bucket에서 base token을 청구합니다. 사용자는 입금액에 비례하여 token을 받습니다.

```bash {% title="Claim from launch pool" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket의 인덱스 (기본값: 0) | 아니요 |
| `--recipient <string>` | | 청구한 token의 수령 주소 (기본값: 서명자) | 아니요 |

### 예제

1. 자신의 지갑으로 청구:
```bash {% title="Claim to self" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. 다른 지갑으로 청구:
```bash {% title="Claim to another wallet" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## 환불 {% #refund %}

`mplx genesis refund` 명령어는 입금 기간이 종료된 후 입금자에게 quote token을 반환합니다. 금액 플래그는 없으며, 환불 가능 금액은 프로그램이 계산합니다.

```bash {% title="Refund a launch pool deposit" %}
mplx genesis refund <GENESIS_ADDRESS> --bucketIndex 0
```

환불은 두 가지 경우에만 가능하며, 명령어는 어느 경우가 적용되었는지 알려 줍니다:

| 경우 | 환불 | token에 미치는 영향 |
|------|------|---------------------|
| `--minimumQuoteTokenThreshold`에 못 미침 | 입금액 전액 | 청구할 수 있는 token이 없었음 |
| `--softCap`을 초과함 | 상한을 넘는 초과분만 | token 할당량은 영향 없음 |

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket의 인덱스 (기본값: 0) | 아니요 |
| `--recipient <string>` | | 환불받는 입금자 (기본값: 서명자) | 아니요 |

### 참고

- 지불자만 서명하면 되므로, `--recipient`를 사용해 다른 지갑을 대신하여 환불을 실행할 수 있습니다.
- 환불에는 수수료나 페널티가 없습니다.
- 초과분 환불은 `mplx genesis claim` 전후 어느 때든 실행할 수 있습니다. 순서는 상관없습니다.
- 각 입금은 한 번만 환불받을 수 있습니다.
- 풀이 하한을 충족하고 상한을 넘지 않았다면, 명령어는 트랜잭션을 보내지 않고 환불 대상이 아니라고 알립니다.

## 전체 생명주기 예제 {% #full-lifecycle-example %}

```bash {% title="Complete launch pool lifecycle" %}
# 1. Create the Genesis account
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9

# (copy GENESIS_ADDRESS from output)
GENESIS=<GENESIS_ADDRESS>

# 2. Timestamps
NOW=$(date +%s)
DEPOSIT_END=$((NOW + 86400))
CLAIM_START=$((DEPOSIT_END + 1))
CLAIM_END=$((NOW + 31536000))

# 3. Add an unlocked bucket to receive SOL
mplx genesis bucket add-unlocked $GENESIS \
  --recipient $(solana address) \
  --claimStart $CLAIM_START \
  --allocation 0

# (copy the Bucket Address from output)
UNLOCKED=<UNLOCKED_BUCKET_ADDRESS>

# 4. Add a launch pool bucket that routes 100% of its proceeds to the unlocked bucket.
#    Finalize needs the whole supply allocated, so this bucket takes all of it.
mplx genesis bucket add-launch-pool $GENESIS \
  --allocation 1000000000000000 \
  --depositStart $NOW \
  --depositEnd $DEPOSIT_END \
  --claimStart $CLAIM_START \
  --claimEnd $CLAIM_END \
  --endBehavior "$UNLOCKED:10000"

# 5. Finalize
mplx genesis finalize $GENESIS

# 6. Wrap SOL and deposit
mplx toolbox sol wrap 10
mplx genesis deposit $GENESIS --amount 10000000000 --bucketIndex 0

# 7. After deposit period, transition
mplx genesis transition $GENESIS --bucketIndex 0

# 8. Claim tokens
mplx genesis claim $GENESIS --bucketIndex 0

# 9. Revoke mint authority
mplx genesis revoke $GENESIS --revokeMint
```

## 일반적인 오류 {% #common-errors %}

| 오류 | 원인 | 해결 방법 |
|------|------|-----------|
| Deposit period not active | 현재 시각이 `depositStart`–`depositEnd` 범위 밖 | `genesis bucket fetch`로 타임스탬프를 확인하세요 |
| Claim period not active | `claimStart` 전에 청구 | 청구 시작 타임스탬프 이후까지 기다리세요 |
| Withdrawal period ended | 입금 기간이 종료된 후 출금 시도 | 출금은 입금 기간에만 가능합니다 |
| No wrapped SOL | 래핑하지 않은 네이티브 SOL을 입금 | 먼저 `mplx toolbox sol wrap <amount>`를 실행하세요 |
| Below minimum deposit | 입금액이 `minimumDeposit`보다 적음 | 최소 금액 이상으로 입금액을 늘리세요 |
| Exceeds deposit limit | 사용자의 총 입금액이 `depositLimit`을 초과 | 입금액을 줄이세요. 사용자별 한도에 도달했습니다 |
| `Total supply must be fully allocated before finalize` | bucket 할당량의 합이 `totalSupply`보다 적음 | 남은 공급량을 bucket에 할당한 다음 다시 finalize하세요 |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | 주소가 다른 종류의 계정 | unlocked bucket의 `Bucket Address`를 사용하세요 |
| `--endBehavior destination <ADDRESS> belongs to Genesis account ...` | 대상 bucket이 다른 출시에 속함 | 이 Genesis 계정의 bucket을 사용하세요 |
| Missing required flag `endBehavior` | `--endBehavior` 없이 `bucket add-launch-pool`을 실행 | `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"`을 추가하세요 |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | `--endBehavior` 값의 합이 10000이 아님 | 합계가 정확히 10000이 되도록 비율을 조정하세요 |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | `--endBehavior` 또는 `--failureReallocation` 값이 0이거나, 10000을 초과하거나, 정수가 아님 | 각 대상에 1에서 10000 사이의 정수를 사용하세요 |
| `--minimumQuoteTokenThreshold needs at least one --failureReallocation ...` | `--failureReallocation` 없이 임계값을 설정 | `--failureReallocation "<UNLOCKED_BUCKET_ADDRESS>:10000"`을 추가하세요 |
| `--failureReallocation percentages must total exactly 10000 bps (got N)` | `--failureReallocation` 값의 합이 10000이 아님 | 합계가 정확히 10000이 되도록 비율을 조정하세요 |
| End behavior not configured | end behavior가 없는 bucket(`--endBehavior`가 필수가 되기 전에 생성)에서 `transition`을 실행 | transition은 end behavior가 있는 bucket만 실행합니다 |
| Deposit period not ended | 입금 마감 전에 `transition`을 실행 | `depositEnd` 타임스탬프 이후까지 기다리세요 |
| `"softCap" must be greater than zero` | `--softCap 0`을 전달 | 상한 없이 출시하려면 플래그를 아예 생략하세요 |
| `"softCap" must be greater than or equal to "minimumQuoteTokenThreshold"` | 상한이 하한보다 낮음 | `--softCap`을 높이거나 `--minimumQuoteTokenThreshold`를 낮추세요 |
| Launch pool is not refundable | 하한을 충족하고 상한을 넘지 않은 풀에서 `refund`를 실행 | 환불은 임계값 미달 또는 소프트 캡 초과 시에만 가능합니다 |
| Deposit already refunded | 같은 입금자에게 `refund`를 두 번 실행 | 각 입금은 한 번만 환불받을 수 있습니다 |
| No deposit found | 입금한 적 없는 지갑으로 `refund` 또는 `claim`을 실행 | `--recipient`에 전달한 주소를 확인하세요 |

## FAQ {% #faq %}

**Launch Pool에서 token은 어떻게 배분되나요?**
token은 비례 배분됩니다. 풀의 총 quote token 중 10%를 입금했다면, bucket의 base token 할당량의 10%를 받습니다.

**입금 후 출금할 수 있나요?**
네, 하지만 입금 기간 동안만 가능합니다. 입금 기간이 종료되면 더 이상 출금할 수 없습니다.

**End behavior란 무엇인가요?**
End behavior는 입금 기간이 끝난 후 Launch Pool에서 모인 quote token을 대상 bucket(보통 unlocked bucket)으로 전달합니다. `--endBehavior`는 필수이며 비율의 합계는 10000 bps여야 합니다. 실행하려면 `genesis transition`을 호출해야 합니다.

**Claim schedule이란 무엇인가요?**
Claim schedule은 token 청구에 베스팅을 추가합니다. 모든 token을 한 번에 받는 대신, 설정한 `period`, `cliffTime`, `cliffAmountBps`에 따라 점진적으로 릴리스됩니다.

**minimumQuoteTokenThreshold에 못 미치면 어떻게 되나요?**
총 입금액이 임계값에 도달하지 못하면 bucket은 성공하지 못하며, 입금자는 `mplx genesis refund`로 입금액 전액을 돌려받습니다. `mplx genesis transition`을 실행하면 bucket의 base token이 `--failureReallocation` 대상으로 이동합니다.

**softCap 플래그는 무엇을 하나요?**
`--softCap`은 Launch Pool이 보유하는 quote token의 상한을 정합니다. 상한을 넘는 입금도 받아들여지고 출시는 성공하지만, 초과분은 `mplx genesis refund`로 비례 환불됩니다. token 할당량에는 영향이 없습니다.

**softCap과 minimumQuoteTokenThreshold의 차이는 무엇인가요?**
`--softCap`은 상한이며 출시를 실패시키지 않습니다. `--minimumQuoteTokenThreshold`는 하한으로, 입금액이 이에 못 미치면 출시가 실패하고 입금자는 전액을 환불받을 수 있습니다. `--minimumQuoteTokenThreshold`에는 합계 10000 bps의 `--failureReallocation` 값이 필요합니다. 둘은 함께 사용할 수 있으며, `--softCap`은 `--minimumQuoteTokenThreshold` 이상이어야 합니다.

**failureReallocation 플래그는 무엇을 하나요?**
`--failureReallocation`은 조달액이 `--minimumQuoteTokenThreshold`에 못 미칠 때 Launch Pool의 base token을 받을 bucket을 지정합니다. `--minimumQuoteTokenThreshold`를 사용하면 필수이며, 비율의 합계가 10000 bps가 아니면 Genesis 프로그램이 출시의 finalize를 거부합니다.

**refund 명령어는 언제 사용할 수 있나요?**
입금 기간이 종료된 후, 출시가 최소 quote token 임계값에 못 미쳤거나 소프트 캡을 초과한 경우에만 사용할 수 있습니다. 그 외의 경우 명령어는 풀이 환불 대상이 아니라고 알립니다.

**end behavior를 여러 대상에 나눌 수 있나요?**
네. 서로 다른 대상 주소와 비율(베이시스 포인트)로 `--endBehavior`를 여러 번 지정하세요. 비율의 합계는 정확히 10000이어야 합니다.

## 용어집 {% #glossary %}

| 용어 | 정의 |
|------|------|
| **Launch Pool** | 입금 비율에 따라 token을 비례 배분하는 bucket 유형 |
| **End Behavior** | 입금 마감 후 모인 quote token을 대상 bucket으로 전달하는 규칙 |
| **Transition** | end behavior를 실행하는 명령어. 입금 기간 후에 명시적으로 호출해야 합니다 |
| **Claim Schedule** | 시간에 따른 점진적인 token 릴리스를 제어하는 베스팅 구성 |
| **Deposit Penalty** | 입금에 부과하는 수수료. 베이시스 포인트와 선택적인 시간 기반 기울기로 구성합니다 |
| **Withdraw Penalty** | 입금 기간 중 출금에 부과하는 수수료 |
| **Bonus Schedule** | 이른 입금이나 특정 시점의 입금에 주는 추가 token 할당 |
| **Allowlist** | 입금할 수 있는 사람을 제한하는 머클 트리 기반 접근 제어 |
| **Soft Cap** | Launch Pool이 보유하는 quote token의 상한. 초과분은 비례 환불됩니다 |
| **Minimum Quote Token Threshold** | 이에 못 미치면 Launch Pool이 실패하고 전액 환불이 열리는 하한 |
| **Failure Reallocation** | 실패한 Launch Pool의 base token을 대상 bucket으로 보내는 규칙. 최소 임계값을 사용하면 필수입니다 |
| **Oversubscription** | 총 입금액이 설정한 소프트 캡을 초과한 상태 |
| **Refund** | 입금액의 반환. 하한 미달이면 전액, 상한 초과면 초과분만 반환합니다 |
| **Basis Points (bps)** | 1퍼센트의 1/100 — 10000 bps = 100%, 100 bps = 1% |
