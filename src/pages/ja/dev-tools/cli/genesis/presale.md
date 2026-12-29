---
title: Presale
metaTitle: Presale | Metaplex CLI
description: Metaplex CLI を使用して Presale bucket の作成、入金、Genesis の Presale からのトークン請求を行います。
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
  - q: Presale の価格はどのように決まりますか？
    a: 価格は quoteCap を割り当て（allocation）で割って計算します。たとえば quoteCap が 100 SOL で割り当てが 1,000,000 トークンの場合、1 トークンあたり 0.0001 SOL です。
  - q: Presale が満額に達しなかった場合はどうなりますか？
    a: 入金したユーザーは固定価格でトークンを受け取ります。売れ残ったトークンは bucket に残ります。
  - q: Presale に入金の制限を設定できますか？
    a: はい。1 回の取引の最小額には minimumDeposit、ユーザーごとの最大額には depositLimit を使います。
  - q: Presale で受け取るトークンの量はどう計算しますか？
    a: 受け取るトークン = (入金額 / quoteCap) * allocation です。上限 100 SOL、割り当て 100 万トークンの Presale に 1 SOL を入金すると、10,000 トークンを受け取ります。
  - q: bucket add-presale で endBehavior が必須なのはなぜですか？
    a: Presale の bucket が調達した quote token のちょうど 10000 bps を他の bucket に振り分けていないローンチは、Genesis プログラムが finalize を拒否します（IncompleteQuoteRouting、エラー 277）。そのため CLI は endBehavior を必須とし、トランザクションを送る前に合計を確認します。
---

{% callout title="このページで行うこと" %}
CLI から Presale の完全なライフサイクルを実行：
- 固定価格のトークン割り当てで Presale bucket を追加
- 販売期間中に quote token を入金
- 事前に決まった価格で base token を請求
{% /callout %}

## 概要 {% #summary %}

Presale は `quoteCap / allocation` で決まる固定価格でトークンを販売します。このページでは、bucket の作成からトークンの請求までの完全な Presale ライフサイクルを説明します。

- **配布方法**: 固定価格 — `quoteCap / allocation` が 1 トークンの価格を決定
- **コマンド**: `bucket add-presale`、`bucket set-behaviors`、`presale deposit`、`presale claim`
- **必須の振り分け**: `--endBehavior` は調達した quote token の 100%（10000 bps）を他の bucket に送る必要があります。そうでないと Genesis プログラムは finalize を拒否します
- **価格の例**: quote cap 100 SOL / 1,000,000 トークン = 1 トークンあたり 0.0001 SOL
- **Quote token**: デフォルトは Wrapped SOL — 入金前に SOL をラップしてください

{% callout type="note" %}
このページは Presale bucket のみを扱います。Launch Pool bucket と unlocked bucket、Genesis アカウントの作成、finalize はそれぞれの CLI ページで説明します。
{% /callout %}

**移動:** [Bucket の追加](#add-presale-bucket) · [入金](#deposit) · [請求](#claim) · [完全なライフサイクル](#full-lifecycle-example) · [一般的なエラー](#common-errors) · [FAQ](#faq)

## Presale bucket の追加 {% #add-presale-bucket %}

`mplx genesis bucket add-presale` コマンドは、Genesis アカウントに Presale bucket を追加し、あわせて調達した quote token を振り分ける [end behavior](/smart-contracts/genesis/end-behaviors) を設定します。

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
`--endBehavior` は必須で、割合の合計はちょうど `10000` bps である必要があります。調達した quote token の振り分けが 100% より少ない、または多い Presale を含むローンチは、Genesis プログラムが finalize を拒否します（`IncompleteQuoteRouting`、エラー 277）。

送り先は通常 [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket) です。CLI は何かを送信する前に各送り先を読み取ります：

- 既存のアカウントは、この Genesis アカウントの bucket である必要があります。`--endBehavior` には unlocked bucket か Raydium bucket です。それ以外の場合、コマンドは失敗します。
- まだ存在しない送り先は警告が表示されるだけなので、後からその bucket を追加できます。存在するまで finalize は失敗します。

Presale が作成されたものの behavior の設定に失敗した場合、コマンドは再実行用の [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) コマンドを含む警告を表示します。
{% /callout %}

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--allocation <string>` | `-a` | base units での base token 割り当て | はい |
| `--quoteCap <string>` | | 受け付ける quote token の合計。価格を決定する | はい |
| `--bucketIndex <integer>` | `-b` | bucket インデックス | はい |
| `--depositStart <string>` | | 入金開始の Unix タイムスタンプ | はい |
| `--depositEnd <string>` | | 入金終了の Unix タイムスタンプ | はい |
| `--claimStart <string>` | | 請求開始の Unix タイムスタンプ | はい |
| `--endBehavior <string>` | | 調達した quote token の送り先。形式: `<destinationBucketAddress>:<percentageBps>`（`10000` = 100%）。各値は 1 から 10000 の整数。複数回指定でき、合計は `10000` | はい |
| `--claimEnd <string>` | | 請求終了の Unix タイムスタンプ（デフォルトは遠い将来） | いいえ |
| `--minimumDeposit <string>` | | トランザクションあたりの最小入金額（quote token の base units） | いいえ |
| `--depositLimit <string>` | | ユーザーあたりの最大入金額（quote token の base units） | いいえ |

### 例

1. すべての調達額を 1 つの unlocked bucket に送る：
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

2. 調達額を 2 つの bucket に 80/20 で分割：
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

### Presale の end behavior {% #end-behaviors-on-a-presale %}

`--endBehavior` は調達した quote token の送り先を記録しますが、`mplx genesis transition` は Presale の分を移しません。このコマンドは Launch Pool の bucket のみを扱います。入金ウィンドウが閉じた後、[Triggering End Behaviors](/smart-contracts/genesis/presale#triggering-end-behaviors) のとおりに Genesis SDK の `triggerBehaviorsV2` を実行してください。それまで quote token は Presale の bucket に残ります。

### 価格の計算

価格は次のように計算します：
```text {% title="Price formula" %}
price per token = quoteCap / allocation
```

**例**: quote cap 100 SOL（`100000000000` lamports） / 1,000,000 トークン（`1000000000000000` base units） = 1 トークンあたり 0.0001 SOL

## 入金 {% #deposit %}

`mplx genesis presale deposit` コマンドは、入金期間中に quote token を Presale bucket に入金します。

```bash {% title="Deposit into presale" %}
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--amount <string>` | `-a` | base units での quote token の量（例: lamports） | はい |
| `--bucketIndex <integer>` | `-b` | Presale bucket のインデックス（デフォルト: 0） | いいえ |

### 例

1. SOL をラップして 10 SOL を入金：
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis presale deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## 請求 {% #claim %}

`mplx genesis presale claim` コマンドは、請求期間の開始後に Presale bucket から base token を請求します。

トークンの割り当ては次のように計算します：
```text {% title="Claim formula" %}
userTokens = (userDeposit / quoteCap) * allocation
```

```bash {% title="Claim from presale" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--bucketIndex <integer>` | `-b` | Presale bucket のインデックス（デフォルト: 0） | いいえ |
| `--recipient <string>` | | 請求したトークンの受取アドレス（デフォルト: 署名者） | いいえ |

### 例

1. 自分のウォレットに請求：
```bash {% title="Claim to self" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. 別のウォレットに請求：
```bash {% title="Claim to another wallet" %}
mplx genesis presale claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## 完全なライフサイクルの例 {% #full-lifecycle-example %}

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

## 一般的なエラー {% #common-errors %}

| エラー | 原因 | 対処 |
|-------|------|------|
| Deposit period not active | 現在時刻が `depositStart`〜`depositEnd` の範囲外 | `genesis bucket fetch --type presale` でタイムスタンプを確認する |
| Claim period not active | `claimStart` より前の請求 | 請求開始のタイムスタンプ以降まで待つ |
| Presale full | 入金合計が `quoteCap` に達した | Presale は満額。これ以上の入金は受け付けない |
| No wrapped SOL | ラップしていないネイティブ SOL を入金している | 先に `mplx toolbox sol wrap <amount>` を実行する |
| Below minimum deposit | 入金額が `minimumDeposit` 未満 | 最小額以上に入金額を増やす |
| Exceeds deposit limit | ユーザーの入金合計が `depositLimit` を超える | 入金額を減らす。ユーザーごとの上限に達している |
| `Total supply must be fully allocated before finalize` | bucket の割り当ての合計が `totalSupply` 未満 | 残りの供給量を bucket に割り当ててから、もう一度 finalize する |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | アドレスが別の種類のアカウント | unlocked bucket の `Bucket Address` を使う |
| Missing required flag `endBehavior` | `--endBehavior` なしで `bucket add-presale` を実行した | `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"` を追加する |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | `--endBehavior` の値の合計が 10000 と一致しない | 合計がちょうど 10000 になるように割合を調整する |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | `--endBehavior` の値が 0、10000 超、または整数でない | 各送り先に 1 から 10000 の整数を指定する |
| Nothing to claim | この Presale bucket への入金がない | `--bucketIndex` が正しいこと、期間中に入金したことを確認する |

## FAQ {% #faq %}

**Presale の価格はどのように決まりますか？**
価格は `quoteCap / allocation` で計算します。たとえば quote cap が 100 SOL で割り当てが 1,000,000 トークンの場合、1 トークンあたり 0.0001 SOL です。

**Presale が満額に達しなかった場合はどうなりますか？**
入金したユーザーは固定価格でトークンを受け取ります。売れ残ったトークンは bucket に残ります。

**Presale に入金の制限を設定できますか？**
はい。1 回の取引の最小額には `--minimumDeposit`、ユーザーごとの最大額には `--depositLimit` を使います。

**Presale で受け取るトークンの量はどう計算しますか？**
受け取るトークン = `(入金額 / quoteCap) * allocation` です。上限 100 SOL、割り当て 100 万トークンの Presale に 1 SOL を入金すると、10,000 トークンを受け取ります。

**Presale と Launch Pool の違いは何ですか？**
Presale の価格は `quoteCap / allocation` で固定されます。Launch Pool の価格は変動し、各ユーザーの入金合計に対する割合に応じてトークンが比例配分されます。

**bucket add-presale で endBehavior が必須なのはなぜですか？**
Presale の bucket が調達した quote token のちょうど 10000 bps を他の bucket に振り分けていないローンチは、Genesis プログラムが finalize を拒否します（`IncompleteQuoteRouting`、エラー 277）。そのため CLI は `--endBehavior` を必須とし、トランザクションを送る前に合計を確認します。

## 用語集 {% #glossary %}

| 用語 | 定義 |
|------|------|
| **Presale** | `quoteCap / allocation` で決まる固定価格でトークンを販売する bucket タイプ |
| **Quote Cap** | Presale が受け付ける quote token の最大合計額。allocation とともにトークン価格を決定する |
| **Allocation** | この Presale bucket の base token の量（base units） |
| **Deposit Limit** | 1 人のユーザーが入金できる quote token の最大額 |
| **Minimum Deposit** | 1 回の入金取引の quote token の最小額 |
| **End Behavior** | Presale が調達した quote token の一定割合を送り先の bucket に転送するルール。割合の合計は 10000 bps が必要 |
| **Fixed Price** | `quoteCap / allocation` で計算する 1 トークンの価格。需要によって変わらない |
