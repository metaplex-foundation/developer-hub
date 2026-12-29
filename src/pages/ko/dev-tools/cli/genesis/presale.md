---
title: Presale
metaTitle: Presale | Metaplex CLI
description: Metaplex CLI를 사용하여 Presale bucket을 생성하고, 입금하고, Genesis Presale에서 token을 청구합니다.
keywords:
  - genesis presale
  - fixed-price token sale
  - presale bucket
  - mplx genesis presale
  - token presale CLI
about:
  - presale bucket
  - fixed-price token distribution
  - presale deposit and claim
  - Genesis CLI
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Add an unlocked bucket to receive the raised quote tokens
  - Add a presale bucket with allocation, quoteCap, time windows, and end behaviors totalling 10000 bps using bucket add-presale
  - Finalize the Genesis account to activate the launch
  - Wrap SOL and deposit quote tokens during the deposit window
  - Claim base tokens at the fixed price after the claim period opens
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: Presale 가격은 어떻게 결정되나요?
    a: 가격은 quoteCap을 할당량(allocation)으로 나눈 값입니다. 예를 들어 quoteCap이 100 SOL이고 할당량이 1,000,000 token이면 token당 0.0001 SOL입니다.
  - q: Presale이 다 채워지지 않으면 어떻게 되나요?
    a: 입금한 사용자는 고정 가격으로 token을 받습니다. 판매되지 않은 token은 bucket에 남습니다.
  - q: Presale에 입금 한도를 설정할 수 있나요?
    a: 네. 트랜잭션당 최소 금액은 minimumDeposit, 사용자당 최대 금액은 depositLimit을 사용합니다.
  - q: Presale에서 받는 token 수량은 어떻게 계산하나요?
    a: 받는 token = (입금액 / quoteCap) * allocation입니다. 상한 100 SOL, 할당량 100만 token인 Presale에 1 SOL을 입금하면 10,000 token을 받습니다.
  - q: bucket add-presale에는 왜 endBehavior가 필수인가요?
    a: Presale bucket이 조달한 quote token을 정확히 10000 bps만큼 다른 bucket으로 배분하지 않는 출시는 Genesis 프로그램이 finalize를 거부합니다(IncompleteQuoteRouting, 오류 277). 따라서 CLI는 endBehavior를 필수로 요구하고, 트랜잭션을 보내기 전에 합계를 확인합니다.
---

{% callout title="수행할 작업" %}
CLI에서 전체 Presale 생명주기를 실행합니다:
- 고정 가격 token 할당으로 Presale bucket 추가
- 판매 기간 동안 quote token 입금
- 미리 정해진 가격으로 base token 청구
{% /callout %}

## 요약 {% #summary %}

Presale은 `quoteCap / allocation`으로 정해지는 고정 가격에 token을 판매합니다. 이 페이지는 bucket 생성부터 token 청구까지 전체 Presale 생명주기를 다룹니다.

- **배분**: 고정 가격 — `quoteCap / allocation`이 token당 가격을 결정
- **명령어**: `bucket add-presale`, `bucket set-behaviors`, `presale deposit`, `presale claim`
- **필수 배분 설정**: `--endBehavior`는 조달한 quote token의 100%(10000 bps)를 다른 bucket으로 보내야 하며, 그렇지 않으면 Genesis 프로그램이 finalize를 거부합니다
- **가격 예시**: quote cap 100 SOL / 1,000,000 token = token당 0.0001 SOL
- **Quote token**: 기본값은 Wrapped SOL — 입금 전에 SOL을 래핑하세요

{% callout type="note" %}
이 페이지는 Presale bucket만 다룹니다. Launch Pool 및 unlocked bucket, Genesis 계정 생성, finalize는 각 CLI 페이지에서 설명합니다.
{% /callout %}

**바로가기:** [Bucket 추가](#add-presale-bucket) · [입금](#deposit) · [청구](#claim) · [전체 생명주기](#full-lifecycle-example) · [일반적인 오류](#common-errors) · [FAQ](#faq)

## Presale Bucket 추가 {% #add-presale-bucket %}

`mplx genesis bucket add-presale` 명령어는 Genesis 계정에 Presale bucket을 추가하고, 조달한 quote token을 배분하는 [end behavior](/smart-contracts/genesis/end-behaviors)를 함께 설정합니다.

```bash {% title="Add a presale bucket" %}
mplx genesis bucket add-presale <GENESIS_ADDRESS> \
  --allocation 1000000000000000 \
  --quoteCap 100000000000 \
  --bucketIndex 0 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

{% callout type="warning" %}
`--endBehavior`는 필수이며 비율의 합계가 정확히 `10000` bps여야 합니다. Presale이 조달한 quote token의 100%보다 적거나 많게 배분하는 출시는 Genesis 프로그램이 finalize를 거부합니다(`IncompleteQuoteRouting`, 오류 277).

대상은 보통 [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket)입니다. CLI는 무언가를 보내기 전에 각 대상을 읽어 확인합니다:

- 이미 존재하는 계정은 이 Genesis 계정의 bucket이어야 합니다. `--endBehavior`는 unlocked bucket 또는 Raydium bucket이어야 합니다. 그렇지 않으면 명령어가 실패합니다.
- 아직 존재하지 않는 대상은 경고만 출력하므로, 나중에 해당 bucket을 추가할 수 있습니다. 그 bucket이 생길 때까지 finalize는 실패합니다.

Presale은 생성되었지만 behavior 설정이 실패하면, 명령어는 재시도할 [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 명령어가 포함된 경고를 출력합니다.
{% /callout %}

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--allocation <string>` | `-a` | base unit 단위의 base token 할당량 | 예 |
| `--quoteCap <string>` | | 받을 수 있는 quote token 총액. 가격을 결정 | 예 |
| `--bucketIndex <integer>` | `-b` | bucket 인덱스 | 예 |
| `--depositStart <string>` | | 입금 시작 Unix 타임스탬프 | 예 |
| `--depositEnd <string>` | | 입금 종료 Unix 타임스탬프 | 예 |
| `--claimStart <string>` | | 청구 시작 Unix 타임스탬프 | 예 |
| `--endBehavior <string>` | | 조달한 quote token을 보낼 곳. 형식: `<destinationBucketAddress>:<percentageBps>` (`10000` = 100%). 각 값은 1에서 10000 사이의 정수. 여러 번 지정 가능하며 합계는 `10000` | 예 |
| `--claimEnd <string>` | | 청구 종료 Unix 타임스탬프 (기본값은 먼 미래) | 아니요 |
| `--minimumDeposit <string>` | | 트랜잭션당 최소 입금액 (quote token base unit) | 아니요 |
| `--depositLimit <string>` | | 사용자당 최대 입금액 (quote token base unit) | 아니요 |

### 예제

1. 모든 조달액을 하나의 unlocked bucket으로 보내기:
```bash {% title="Single destination" %}
mplx genesis bucket add-presale <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --quoteCap 1000000000 \
  --bucketIndex 0 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

2. 조달액을 두 bucket에 80/20으로 분할:
```bash {% title="Split destinations" %}
mplx genesis bucket add-presale <GENESIS_ADDRESS> \
  --allocation 1000000000000000 \
  --quoteCap 5000000000 \
  --bucketIndex 0 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<TREASURY_BUCKET_ADDRESS>:8000" \
  --endBehavior "<TEAM_BUCKET_ADDRESS>:2000"
```

### Presale의 end behavior {% #end-behaviors-on-a-presale %}

`--endBehavior`는 조달한 quote token을 보낼 곳을 기록하지만, `mplx genesis transition`은 Presale의 자금을 옮기지 않습니다. 이 명령어는 Launch Pool bucket만 처리합니다. 입금 기간이 종료된 후 [Triggering End Behaviors](/smart-contracts/genesis/presale#triggering-end-behaviors)에 나온 대로 Genesis SDK의 `triggerBehaviorsV2`를 실행하세요. 그때까지 quote token은 Presale bucket에 남아 있습니다.

### 가격 산정

가격은 다음과 같이 계산합니다:
```text {% title="Price formula" %}
price per token = quoteCap / allocation
```

**예**: quote cap 100 SOL (`100000000000` lamports) / 1,000,000 token (`1000000000000000` base unit) = token당 0.0001 SOL

## 입금 {% #deposit %}

`mplx genesis presale deposit` 명령어는 입금 기간 동안 Presale bucket에 quote token을 입금합니다.

```bash {% title="Deposit into presale" %}
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--amount <string>` | `-a` | base unit 단위의 quote token 금액 (예: lamports) | 예 |
| `--bucketIndex <integer>` | `-b` | Presale bucket의 인덱스 (기본값: 0) | 아니요 |

### 예제

1. SOL을 래핑하고 10 SOL 입금:
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## 청구 {% #claim %}

`mplx genesis presale claim` 명령어는 청구 기간이 시작된 후 Presale bucket에서 base token을 청구합니다.

token 할당량은 다음과 같이 계산합니다:
```text {% title="Claim formula" %}
userTokens = (userDeposit / quoteCap) * allocation
```

```bash {% title="Claim from presale" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--bucketIndex <integer>` | `-b` | Presale bucket의 인덱스 (기본값: 0) | 아니요 |
| `--recipient <string>` | | 청구한 token의 수령 주소 (기본값: 서명자) | 아니요 |

### 예제

1. 자신의 지갑으로 청구:
```bash {% title="Claim to self" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. 다른 지갑으로 청구:
```bash {% title="Claim to another wallet" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## 전체 생명주기 예제 {% #full-lifecycle-example %}

```bash {% title="Complete presale lifecycle" %}
# 1. Create the token
mplx genesis create \
  --name "Example Token" \
  --symbol "EXM" \
  --totalSupply 1000000000000000 \
  --decimals 9

GENESIS=<GENESIS_ADDRESS>

# 2. Timestamps
NOW=$(date +%s)
DEPOSIT_END=$((NOW + 86400))
CLAIM_START=$((DEPOSIT_END + 1))
CLAIM_END=$((NOW + 31536000))

# 3. Add unlocked bucket for team to receive SOL
mplx genesis bucket add-unlocked $GENESIS \
  --recipient $(solana address) \
  --claimStart $CLAIM_START \
  --allocation 0

# (copy the Bucket Address from output)
UNLOCKED=<UNLOCKED_BUCKET_ADDRESS>

# 4. Add presale bucket: 1M tokens at 100 SOL cap, 100% of proceeds to the unlocked bucket
mplx genesis bucket add-presale $GENESIS \
  --allocation 1000000000000000 \
  --quoteCap 100000000000 \
  --bucketIndex 0 \
  --depositStart $NOW \
  --depositEnd $DEPOSIT_END \
  --claimStart $CLAIM_START \
  --claimEnd $CLAIM_END \
  --endBehavior "$UNLOCKED:10000"

# 5. Finalize
mplx genesis finalize $GENESIS

# 6. Verify
mplx genesis fetch $GENESIS
mplx genesis bucket fetch $GENESIS --bucketIndex 0 --type presale

# 7. Wrap SOL and deposit
mplx toolbox sol wrap 1
mplx genesis presale deposit $GENESIS --amount 1000000000 --bucketIndex 0

# 8. After deposit period, claim
mplx genesis presale claim $GENESIS --bucketIndex 0
```

## 일반적인 오류 {% #common-errors %}

| 오류 | 원인 | 해결 방법 |
|------|------|-----------|
| Deposit period not active | 현재 시각이 `depositStart`–`depositEnd` 범위 밖 | `genesis bucket fetch --type presale`로 타임스탬프를 확인하세요 |
| Claim period not active | `claimStart` 전에 청구 | 청구 시작 타임스탬프 이후까지 기다리세요 |
| Presale full | 총 입금액이 `quoteCap`에 도달 | Presale이 마감되어 더 이상 입금을 받지 않습니다 |
| No wrapped SOL | 래핑하지 않은 네이티브 SOL을 입금 | 먼저 `mplx toolbox sol wrap <amount>`를 실행하세요 |
| Below minimum deposit | 입금액이 `minimumDeposit`보다 적음 | 최소 금액 이상으로 입금액을 늘리세요 |
| Exceeds deposit limit | 사용자의 총 입금액이 `depositLimit`을 초과 | 입금액을 줄이세요. 사용자별 한도에 도달했습니다 |
| `Total supply must be fully allocated before finalize` | bucket 할당량의 합이 `totalSupply`보다 적음 | 남은 공급량을 bucket에 할당한 다음 다시 finalize하세요 |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | 주소가 다른 종류의 계정 | unlocked bucket의 `Bucket Address`를 사용하세요 |
| Missing required flag `endBehavior` | `--endBehavior` 없이 `bucket add-presale`을 실행 | `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"`을 추가하세요 |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | `--endBehavior` 값의 합이 10000이 아님 | 합계가 정확히 10000이 되도록 비율을 조정하세요 |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | `--endBehavior` 값이 0이거나, 10000을 초과하거나, 정수가 아님 | 각 대상에 1에서 10000 사이의 정수를 사용하세요 |
| Nothing to claim | 이 Presale bucket에 입금한 내역이 없음 | `--bucketIndex`가 올바른지, 입금 기간에 입금했는지 확인하세요 |

## FAQ {% #faq %}

**Presale 가격은 어떻게 결정되나요?**
가격은 `quoteCap / allocation`으로 계산합니다. 예를 들어 quote cap이 100 SOL이고 할당량이 1,000,000 token이면 token당 0.0001 SOL입니다.

**Presale이 다 채워지지 않으면 어떻게 되나요?**
입금한 사용자는 고정 가격으로 token을 받습니다. 판매되지 않은 token은 bucket에 남습니다.

**Presale에 입금 한도를 설정할 수 있나요?**
네. 트랜잭션당 최소 금액은 `--minimumDeposit`, 사용자당 최대 금액은 `--depositLimit`을 사용합니다.

**Presale에서 받는 token 수량은 어떻게 계산하나요?**
받는 token = `(입금액 / quoteCap) * allocation`입니다. 상한 100 SOL, 할당량 100만 token인 Presale에 1 SOL을 입금하면 10,000 token을 받습니다.

**Presale과 Launch Pool의 차이는 무엇인가요?**
Presale은 `quoteCap / allocation`으로 정해지는 고정 가격을 가집니다. Launch Pool은 가격이 변동하며, 각 사용자가 총 입금액에서 차지하는 비율에 따라 token이 비례 배분됩니다.

**bucket add-presale에는 왜 endBehavior가 필수인가요?**
Presale bucket이 조달한 quote token을 정확히 10000 bps만큼 다른 bucket으로 배분하지 않는 출시는 Genesis 프로그램이 finalize를 거부합니다(`IncompleteQuoteRouting`, 오류 277). 따라서 CLI는 `--endBehavior`를 필수로 요구하고, 트랜잭션을 보내기 전에 합계를 확인합니다.

## 용어집 {% #glossary %}

| 용어 | 정의 |
|------|------|
| **Presale** | `quoteCap / allocation`으로 정해지는 고정 가격에 token을 판매하는 bucket 유형 |
| **Quote Cap** | Presale이 받을 수 있는 최대 quote token 총액. allocation과 함께 token 가격을 결정합니다 |
| **Allocation** | 이 Presale bucket에서 판매하는 base token 수량 (base unit) |
| **Deposit Limit** | 한 사용자가 입금할 수 있는 최대 quote token 금액 |
| **Minimum Deposit** | 입금 트랜잭션당 최소 quote token 금액 |
| **End Behavior** | Presale이 조달한 quote token의 일정 비율을 대상 bucket으로 전달하는 규칙. 비율의 합계는 10000 bps여야 합니다 |
| **Fixed Price** | `quoteCap / allocation`으로 계산하는 token당 가격. 수요에 따라 변하지 않습니다 |
