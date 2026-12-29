---
title: Genesis 계정 생성
metaTitle: Genesis 계정 생성 | Metaplex CLI
description: Metaplex CLI를 사용하여 새 Genesis 계정과 token mint를 생성합니다.
keywords:
  - genesis create
  - create token launch
  - mplx genesis create
  - token mint CLI
  - Solana token creation
about:
  - Genesis account creation
  - token mint setup
  - Metaplex CLI
proficiencyLevel: Intermediate
created: '03-04-2026'
updated: '12-29-2026'
programmingLanguage:
  - Bash
howToSteps:
  - Run mplx genesis create with name, symbol, totalSupply, and decimals
  - Optionally provide a metadata URI and custom quote mint
  - Save the Genesis Account address from the output for subsequent commands
howToTools:
  - Metaplex CLI (mplx)
  - Solana CLI
faqs:
  - q: mplx genesis create는 무엇을 하나요?
    a: Solana에 새 Genesis 계정 PDA와 token mint를 생성합니다. 모든 Genesis token 출시의 첫 번째 단계입니다.
  - q: base unit 단위의 totalSupply는 어떻게 계산하나요?
    a: 원하는 token 수에 10의 decimals 제곱을 곱합니다. decimals가 9이고 100만 token이면 totalSupply = 1000000 * 10^9 = 1000000000000000입니다.
---

{% callout title="수행할 작업" %}
모든 token 출시의 첫 번째 단계인 Genesis 계정과 token mint를 생성합니다:
- 전체 출시를 관리하는 Genesis PDA 초기화
- 새 token mint 생성 (또는 기존 mint 연결)
- token 이름, 심볼, decimals, 공급량 구성
{% /callout %}

## 요약 {% #summary %}

`mplx genesis create` 명령어는 새 Genesis 계정과 token mint를 생성합니다. 모든 token 출시의 첫 번째 단계입니다.

- **생성 대상**: Genesis 계정 PDA와 token mint
- **필수 플래그**: `--name`, `--symbol`, `--totalSupply`
- **기본 decimals**: 9 (1 token = 1,000,000,000 base unit)

{% callout type="note" %}
이 페이지는 Genesis 계정 생성만 다룹니다. bucket 구성, 입금, 청구는 각 CLI 페이지에서 설명합니다.
{% /callout %}

**바로가기:** [기본 사용법](#basic-usage) · [옵션](#options) · [예제](#examples) · [출력](#output) · [일반적인 오류](#common-errors) · [FAQ](#faq)

## 기본 사용법 {% #basic-usage %}

```bash {% title="Create a Genesis account" %}
mplx genesis create --name "My Token" --symbol "MTK" --totalSupply 1000000000000000 --decimals 9
```

또는 대화형 마법사를 사용하여 안내에 따라 설정할 수 있습니다:

```bash {% title="Wizard mode" %}
mplx genesis create --wizard
```

{% callout type="note" %}
"Register on the Metaplex platform?"에 **No**라고 답하면 마법사가 직접 온체인에 출시를 생성하며, 다음 규칙이 적용됩니다:

- Launch Pool 또는 Presale bucket이 있는데 unlocked bucket이 없으면 **Done**을 받아들이지 않습니다.
- 그다음 **Route Sale Proceeds** 단계를 실행합니다. 각 Launch Pool 및 Presale bucket에 대해 조달한 quote token의 100%를 받을 unlocked bucket을 묻습니다. 최소 quote token 임계값이 있는 Launch Pool의 경우, 조달에 실패하면 base token의 100%를 받을 unlocked bucket도 묻습니다.
- bucket의 behavior 설정이 실패하면 마법사는 해당 bucket의 [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) 명령어를 출력하고 finalize를 건너뜁니다.
- Launch Pool은 생성되었지만 선택 설정(최소 입금액, 입금 한도, 임계값 또는 소프트 캡)이 실패하면, 마법사는 누락된 설정을 나열하고 finalize 프롬프트의 기본값을 No로 합니다. CLI는 기존 bucket에 이 설정을 추가할 수 없습니다.
- finalize하려면 bucket 할당량의 합이 총 공급량과 같아야 합니다.

조달액을 여러 bucket에 나누려면 [`bucket add-launch-pool`](/dev-tools/cli/genesis/launch-pool), [`bucket add-presale`](/dev-tools/cli/genesis/presale) 또는 `bucket set-behaviors`에서 반복 가능한 `--endBehavior` 및 `--failureReallocation` 플래그를 사용하세요.
{% /callout %}

## 옵션 {% #options %}

| 플래그 | 단축 | 설명 | 필수 |
|--------|------|------|------|
| `--name <string>` | `-n` | token 이름 | 예 |
| `--symbol <string>` | `-s` | token 심볼 | 예 |
| `--totalSupply <string>` | | base unit 단위의 총 공급량 | 예 |
| `--uri <string>` | `-u` | token 메타데이터 JSON의 URI | 아니요 |
| `--decimals <integer>` | `-d` | 소수점 자릿수 (기본값: 9) | 아니요 |
| `--quoteMint <string>` | | quote token mint 주소 (기본값: Wrapped SOL) | 아니요 |
| `--fundingMode <new-mint\|transfer>` | | 새 mint를 만들거나 기존 mint를 사용 (기본값: `new-mint`) | 아니요 |
| `--baseMint <string>` | | base token mint 주소 (`fundingMode`가 `transfer`일 때 필수) | 조건부 |
| `--wizard` | | 대화형 안내 설정 마법사 | 아니요 |
| `--genesisIndex <integer>` | | 같은 mint에서 여러 번 출시할 때의 Genesis 인덱스 (기본값: 0) | 아니요 |
| `--apiUrl <string>` | | Genesis API 기본 URL (기본값: `https://api.metaplex.com`) | 아니요 |

## 예제 {% #examples %}

1. decimals 9, 총 공급량 100만 개의 token 생성:
```bash {% title="Basic creation" %}
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9
```

2. 메타데이터 URI를 지정하여 token 생성:
```bash {% title="With metadata URI" %}
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9 \
  --uri "https://example.com/metadata.json"
```

3. 기존 token mint 사용:
```bash {% title="Existing mint" %}
mplx genesis create \
  --name "Existing Token" \
  --symbol "EXT" \
  --totalSupply 1000000000000000 \
  --fundingMode transfer \
  --baseMint <EXISTING_MINT_ADDRESS>
```

## 출력 {% #output %}

```text {% title="Expected output" %}
--------------------------------
  Genesis Account: <genesis_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

`Genesis Account` 주소를 저장하세요. 이후의 모든 명령어에서 사용합니다.

## 일반적인 오류 {% #common-errors %}

| 오류 | 원인 | 해결 방법 |
|------|------|-----------|
| Missing required flag | `--name`, `--symbol` 또는 `--totalSupply`가 지정되지 않음 | 필수 플래그 세 개를 모두 추가하거나 `--wizard`로 안내에 따라 설정하세요 |
| Invalid totalSupply | 숫자가 아니거나 0인 값 | base unit 단위의 양의 정수를 지정하세요 |
| baseMint required | `--baseMint` 없이 `--fundingMode transfer` 사용 | transfer 모드를 사용할 때는 `--baseMint <address>`를 추가하세요 |
| Insufficient SOL | 트랜잭션 수수료를 낼 SOL이 부족함 | 수수료용 SOL을 지갑에 충전하세요 |

## 참고 {% #notes %}

- `totalSupply`는 base unit 단위입니다. decimals가 9이면 `1000000000000000` = 1,000,000 token입니다
- 기본 quote token은 Wrapped SOL입니다. 다른 SPL token을 지정하려면 `--quoteMint`를 사용하세요
- `--fundingMode transfer`를 사용할 때는 기존 token mint 주소를 `--baseMint`로 함께 지정해야 합니다
- 같은 token mint에서 여러 Genesis 출시를 만들어야 하면 `--genesisIndex`를 사용하세요

## FAQ {% #faq %}

**mplx genesis create는 무엇을 하나요?**
Solana에 새 Genesis 계정 PDA와 token mint를 생성합니다. 모든 Genesis token 출시의 첫 번째 단계이며, 이후의 모든 명령어는 이 단계의 Genesis 주소를 참조합니다.

**base unit 단위의 totalSupply는 어떻게 계산하나요?**
원하는 token 수에 10의 decimals 제곱을 곱합니다. decimals가 9이고 100만 token이면 `1,000,000 × 10^9 = 1,000,000,000,000,000`입니다.

**새 mint를 만들지 않고 기존 token mint를 사용할 수 있나요?**
네. `--fundingMode transfer`를 설정하고 `--baseMint`로 기존 mint 주소를 지정하세요. 기존 mint의 권한은 Genesis 계정으로 이전할 수 있어야 합니다.

**genesisIndex는 무엇에 쓰나요?**
같은 token mint에서 여러 Genesis 출시를 할 수 있게 합니다. 각 출시에는 고유한 인덱스가 필요합니다. 기본값은 0입니다.

## 용어집 {% #glossary %}

| 용어 | 정의 |
|------|------|
| **Genesis Account** | token 출시를 관리하는 PDA. 이 명령어로 생성됩니다 |
| **Base Units** | 가장 작은 단위. decimals가 9이면 1 token = 1,000,000,000 base unit |
| **Quote Mint** | 입금 시 결제 수단으로 받는 token (기본값: Wrapped SOL) |
| **Genesis Index** | 같은 token mint에서 여러 번 출시할 수 있게 하는 숫자 인덱스 |
