---
title: 관리
metaTitle: 관리 | Metaplex CLI
description: Metaplex CLI를 사용하여 Genesis 계정을 finalize하고 조회하며, unlocked bucket을 관리하고, 판매 bucket의 behavior를 설정하고, 권한을 취소합니다.
keywords:
  - genesis finalize
  - genesis fetch
  - genesis revoke
  - unlocked bucket
  - genesis bucket set-behaviors
  - mint authority
about:
  - Genesis account management
  - unlocked buckets
  - finalization
  - authority revocation
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Add unlocked buckets for team or treasury allocations using bucket add-unlocked
  - Fix launch pool or presale end behaviors if needed using bucket set-behaviors
  - Finalize the Genesis configuration to lock it and activate the launch
  - Fetch Genesis account and bucket details to verify state
  - Claim tokens or forwarded SOL from unlocked buckets
  - Revoke mint and freeze authorities after the launch
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: finalize는 무엇을 하나요?
    a: finalize는 Genesis 구성을 영구적으로 잠급니다. finalize한 후에는 bucket을 더 추가할 수 없고 출시가 활성화됩니다.
  - q: finalize를 되돌릴 수 있나요?
    a: 아니요. finalize는 되돌릴 수 없습니다. genesis finalize를 실행하기 전에 모든 bucket 구성을 다시 확인하세요.
  - q: unlocked bucket은 어디에 사용하나요?
    a: unlocked bucket은 지정된 수령인이 token이나 end behavior를 통해 전달된 SOL을 청구할 수 있게 합니다. 보통 팀이나 트레저리 할당에 사용합니다.
  - q: mint 권한을 취소한다는 것은 무슨 뜻인가요?
    a: mint 권한을 취소하면 새 token을 더 이상 발행할 수 없게 되어 총 공급량이 영구적으로 고정됩니다.
---

{% callout title="다루는 내용" %}
Genesis 계정 관리 명령어:
- unlocked(트레저리) bucket 추가
- Launch Pool 및 Presale bucket의 end behavior 설정
- 구성 finalize
- 계정 및 bucket 상태 조회
- unlocked bucket에서 청구
- mint/freeze 권한 취소
{% /callout %}

## 요약 {% #summary %}

이 명령어들은 Genesis 계정을 관리합니다. unlocked bucket 추가, 구성 finalize, 상태 조회, unlocked bucket에서의 청구, bucket 정보 조회, 권한 취소를 처리합니다.

- **Unlocked bucket**: 지정된 수령인이 token이나 전달된 quote token을 직접 청구
- **Behavior 설정**: finalize하기 전에 Launch Pool이나 Presale이 token을 보내는 곳을 수정
- **Finalize**: 출시를 활성화하는, 되돌릴 수 없는 잠금
- **조회**: Genesis 계정과 개별 bucket 상태 확인
- **권한 취소**: mint 권한 및/또는 freeze 권한을 영구적으로 제거

{% callout type="note" %}
이 페이지는 계정 관리를 다룹니다. Launch Pool과 Presale 구성, 입금, 출금은 각 CLI 페이지에서 설명합니다.
{% /callout %}

**바로가기:** [Unlocked Bucket](#add-unlocked-bucket) · [Behavior 설정](#set-bucket-behaviors) · [Finalize](#finalize) · [조회](#fetch) · [Bucket 조회](#fetch-bucket) · [Unlocked 청구](#claim-unlocked) · [권한 취소](#revoke) · [일반적인 오류](#common-errors) · [FAQ](#faq)

## Unlocked Bucket 추가 {% #add-unlocked-bucket %}

`mplx genesis bucket add-unlocked` 명령어는 unlocked bucket을 추가합니다. unlocked bucket은 지정된 수령인이 token이나 end behavior를 통해 전달된 SOL을 청구할 수 있게 합니다.

```bash {% title="Add an unlocked bucket" %}
mplx genesis bucket add-unlocked <GENESIS_ADDRESS> \
  --recipient <RECIPIENT_WALLET_ADDRESS> \
  --claimStart 1704153601 \
  --allocation 0
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--recipient <string>` | | 이 bucket에서 청구할 수 있는 지갑 주소 | 예 |
| `--claimStart <string>` | | 청구 시작 Unix 타임스탬프 | 예 |
| `--claimEnd <string>` | | 청구 종료 Unix 타임스탬프 (기본값은 먼 미래) | 아니요 |
| `--allocation <string>` | `-a` | base unit 단위의 base token 할당량 (기본값: 0) | 아니요 |
| `--bucketIndex <integer>` | `-b` | bucket 인덱스 | 아니요 |

### 참고

- `--allocation 0`은 이 bucket이 base token을 보유하지 않고, end behavior를 통해 quote token만 받는다는 뜻입니다
- 보통 팀/트레저리가 모인 SOL을 청구할 수 있도록 Launch Pool과 Presale의 end behavior(`--endBehavior`) 대상으로 사용하며, Launch Pool의 `--failureReallocation` 대상으로도 사용합니다

## Bucket behavior 설정 {% #set-bucket-behaviors %}

`mplx genesis bucket set-behaviors` 명령어는 기존 Launch Pool 또는 Presale bucket의 end behavior를 설정합니다. finalize하기 전에, 설정되지 않았거나 잘못된 bucket을 가리키는 behavior를 수정할 때 사용하세요. bucket의 모든 behavior를 교체하므로, 유지하려는 대상을 모두 전달해야 합니다.

```bash {% title="Set bucket behaviors" %}
mplx genesis bucket set-behaviors <GENESIS_ADDRESS> \
  --bucket <SALE_BUCKET_ADDRESS> \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

### 옵션

| 플래그 | 설명 | 필수 |
|--------|------|------|
| `--bucket <string>` | Launch Pool 또는 Presale bucket의 주소 | 예 |
| `--endBehavior <string>` | 조달한 quote token을 보낼 곳: `<destinationBucketAddress>:<percentageBps>`. 반복 지정 가능. 비율의 합계는 `10000`이어야 함 | 예 |
| `--failureReallocation <string>` | 조달에 실패하면 base token을 보낼 곳. 형식은 같음. 반복 지정 가능. 합계는 `10000`이어야 함 | bucket에 최소 quote token 임계값이 있는 경우 |

### 참고

- 명령어는 bucket 유형과 임계값을 온체인에서 읽습니다.
- 무언가를 보내기 전에 대상을 확인합니다. `--endBehavior`는 이 Genesis 계정의 unlocked bucket 또는 Raydium bucket을, `--failureReallocation`은 unlocked bucket을 받습니다. 아직 존재하지 않는 bucket은 경고만 출력합니다.
- finalize된 Genesis 계정에서는 작동하지 않습니다.

## Finalize {% #finalize %}

`mplx genesis finalize` 명령어는 Genesis 구성을 잠급니다. finalize한 후에는 bucket을 더 추가할 수 없습니다.

```bash {% title="Finalize Genesis" %}
mplx genesis finalize <GENESIS_ADDRESS>
```

추가 플래그는 없습니다. 이 작업은 되돌릴 수 없으므로, 명령어를 실행하기 전에 모든 bucket 구성을 다시 확인하세요.

{% callout type="warning" %}
bucket 할당량의 합이 총 공급량과 같지 않거나, 조달한 quote token을 정확히 `10000` bps 배분하지 않는 Launch Pool 또는 Presale이 있거나(오류 277), 최소 quote token 임계값이 있는 bucket에 합계 `10000` bps의 failure reallocation이 없거나(오류 278 및 280), behavior가 없거나 적합하지 않은 bucket을 가리키면(오류 269) finalize가 실패합니다. 이 경우 Genesis 계정은 finalize되지 않은 상태로 남습니다. [finalize 전에 불완전한 end behavior 수정하기](/dev-tools/cli/genesis#fixing-incomplete-end-behaviors-before-finalize)를 참조하세요.
{% /callout %}

## 조회 {% #fetch %}

`mplx genesis fetch` 명령어는 bucket 수, 총 공급량, finalize 상태, base/quote mint를 포함한 Genesis 계정 정보를 조회합니다.

```bash {% title="Fetch Genesis account" %}
mplx genesis fetch <GENESIS_ADDRESS>
```

추가 플래그는 없습니다.

## Bucket 조회 {% #fetch-bucket %}

`mplx genesis bucket fetch` 명령어는 특정 bucket의 정보를 조회합니다.

```bash {% title="Fetch bucket details (auto-detect type)" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

`--type`을 지정하지 않으면, 명령어는 해당 인덱스에서 알려진 모든 유형을 시도하여 bucket 유형을 자동으로 감지합니다.

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--bucketIndex <integer>` | `-b` | 조회할 bucket의 인덱스 (기본값: 0) | 아니요 |
| `--type <launch-pool\|presale\|unlocked\|bonding-curve>` | `-t` | bucket 유형 (지정하지 않으면 자동 감지) | 아니요 |

### 예제

1. bucket 유형 자동 감지:
```bash {% title="Auto-detect" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

2. 특정 bucket 인덱스 조회:
```bash {% title="Fetch bucket at index 1" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> -b 1
```

3. Presale bucket 조회:
```bash {% title="Fetch presale" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type presale -b 0
```

4. bonding curve bucket 조회:
```bash {% title="Fetch bonding curve" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type bonding-curve
```

5. unlocked bucket 조회:
```bash {% title="Fetch unlocked" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type unlocked -b 1
```

## Unlocked 청구 {% #claim-unlocked %}

`mplx genesis claim-unlocked` 명령어는 unlocked bucket에서 token이나 SOL을 청구합니다. 보통 팀/트레저리 지갑이 end behavior를 통해 전달된 quote token을 청구할 때 사용합니다.

```bash {% title="Claim from unlocked bucket" %}
mplx genesis claim-unlocked <GENESIS_ADDRESS> --bucketIndex 1
```

### 옵션

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--bucketIndex <integer>` | `-b` | unlocked bucket의 인덱스 (기본값: 0) | 아니요 |
| `--recipient <string>` | | 청구한 token의 수령 주소 (기본값: 서명자) | 아니요 |

## 권한 취소 {% #revoke %}

`mplx genesis revoke` 명령어는 token의 mint 권한 및/또는 freeze 권한을 취소합니다. 플래그를 하나 이상 지정해야 합니다.

```bash {% title="Revoke mint authority" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

### 옵션

| 플래그 | 설명 |
|--------|------|
| `--revokeMint` | mint 권한 취소 (더 이상 token을 발행할 수 없음) |
| `--revokeFreeze` | freeze 권한 취소 (token을 동결할 수 없음) |

### 예제

1. mint 권한만 취소:
```bash {% title="Revoke mint" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

2. 두 권한 모두 취소:
```bash {% title="Revoke both" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint --revokeFreeze
```

### 참고

- mint 권한을 취소하면 새 token을 더 이상 발행할 수 없습니다
- 이 작업들은 되돌릴 수 없습니다

## 일반적인 오류 {% #common-errors %}

| 오류 | 원인 | 해결 방법 |
|------|------|-----------|
| Genesis already finalized | `finalize` 후에 bucket을 추가하려 함 | finalize는 되돌릴 수 없습니다. 새 Genesis 계정을 만드세요 |
| `is not a launch pool or presale bucket` | `set-behaviors`에 다른 bucket 유형을 지정함 | Launch Pool 또는 Presale bucket의 주소를 전달하세요 |
| `Behaviors cannot be changed on a finalized Genesis account` | finalize 후에 `set-behaviors`를 실행함 | behavior는 잠겨 있습니다. 잘못되었다면 새 Genesis 계정을 만드세요 |
| Genesis not finalized | finalize 전에 입금하거나 청구하려 함 | 먼저 `genesis finalize`를 실행하세요 |
| Not the designated recipient | 잘못된 지갑으로 unlocked bucket에서 청구함 | bucket을 만들 때 `--recipient`로 지정한 지갑을 사용하세요 |
| No flags specified | `--revokeMint`나 `--revokeFreeze` 없이 `revoke`를 실행함 | `--revokeMint` 및/또는 `--revokeFreeze` 중 하나 이상을 지정하세요 |
| Authority already revoked | 이미 취소된 권한을 다시 취소함 | 조치가 필요 없습니다. 권한은 이미 영구적으로 제거되었습니다 |
| Claim period not active | `claimStart` 전에 unlocked bucket에서 청구함 | 청구 시작 타임스탬프 이후까지 기다리세요 |
| Invalid bucket type | `bucket fetch`에서 잘못된 `--type` 플래그를 사용함 | `launch-pool`, `presale`, `unlocked`, `bonding-curve` 중 하나를 사용하거나, `--type`을 생략하여 자동 감지하세요 |

## FAQ {% #faq %}

**finalize는 무엇을 하나요?**
finalize는 Genesis 구성을 영구적으로 잠급니다. finalize한 후에는 bucket을 더 추가할 수 없고 출시가 활성화됩니다. 구성한 입금 기간이 열리면 입금을 시작할 수 있습니다.

**finalize를 되돌릴 수 있나요?**
아니요. finalize는 되돌릴 수 없습니다. `genesis finalize`를 실행하기 전에 모든 bucket 구성을 다시 확인하세요.

**unlocked bucket은 어디에 사용하나요?**
unlocked bucket은 지정된 수령인이 token이나 end behavior를 통해 전달된 SOL을 청구할 수 있게 합니다. 흔한 용도는 팀 할당, 트레저리, 마케팅 예산, Launch Pool end behavior로 모인 SOL 수령입니다.

**mint 권한을 취소한다는 것은 무슨 뜻인가요?**
mint 권한을 취소하면 새 token을 더 이상 발행할 수 없게 되어 총 공급량이 영구적으로 고정됩니다. token 보유자에게 신뢰를 주는 신호입니다.

**freeze 권한도 취소해야 하나요?**
freeze 권한을 취소하면 사용자 지갑의 token을 절대 동결할 수 없게 됩니다. 취소 여부는 프로젝트 요구 사항에 따라 다릅니다. 대부분의 공정 출시는 두 권한을 모두 취소합니다.

**아무것도 변경하지 않고 출시 상태를 확인할 수 있나요?**
네. `genesis fetch`와 `genesis bucket fetch`로 Genesis 계정과 개별 bucket의 전체 상태를 언제든지 확인할 수 있습니다.

## 용어집 {% #glossary %}

| 용어 | 정의 |
|------|------|
| **Unlocked Bucket** | 팀/트레저리용 bucket 유형. 지정된 수령인이 token이나 전달된 quote token을 직접 청구할 수 있습니다 |
| **Finalize** | Genesis 구성을 잠그고 출시를 활성화하는, 되돌릴 수 없는 작업 |
| **Mint Authority** | 새 token을 발행할 권리. 취소하면 공급량이 영구적으로 고정됩니다 |
| **Freeze Authority** | 사용자 지갑의 token을 동결할 권리. 취소하면 이후 어떤 동결도 할 수 없습니다 |
| **Recipient** | unlocked bucket에서 청구하도록 지정된 지갑 주소 |
| **Bucket Index** | Genesis 계정 내에서 같은 유형의 bucket을 구분하는 숫자 식별자 |
