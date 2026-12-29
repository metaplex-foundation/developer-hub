---
title: Launch Pool
metaTitle: Launch Pool | Metaplex CLI
description: Metaplex CLI を使用して Launch Pool bucket の作成、入金、出金、トランジション、トークンの請求を行います。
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
  - q: Launch Pool ではトークンはどのように配布されますか？
    a: トークンは比例配分されます。プール内の総 quote token の10%を入金した場合、bucket の base token 割り当ての10%を受け取ります。
  - q: 入金後に出金できますか？
    a: はい。ただし入金期間中のみです。入金ウィンドウが閉じた後は出金できません。
  - q: End behavior とは何ですか？
    a: End behavior は、入金期間終了後に Launch Pool から収集された quote token を送り先の bucket（通常は unlocked bucket）に転送します。endBehavior フラグは必須で、割合の合計は 10000 bps である必要があります。実行には transition コマンドを使用します。
  - q: Claim schedule とは何ですか？
    a: Claim schedule はトークン請求にベスティングを追加します。トークンは一度にすべて受け取るのではなく、オプションのクリフ期間を含めて段階的にリリースされます。
  - q: softCap フラグは何をしますか？
    a: softCap フラグは Launch Pool が保持する quote token の上限を設定します。上限を超える入金も受け付けられ、ローンチは成功しますが、超過分は refund コマンドで按分して返金されます。トークンの割り当てには影響しません。
  - q: softCap と minimumQuoteTokenThreshold の違いは何ですか？
    a: softCap は上限で、ローンチが失敗する原因にはなりません。minimumQuoteTokenThreshold は下限で、入金がこれに満たないとローンチは失敗し、入金者は全額返金を受けられます。minimumQuoteTokenThreshold には合計 10000 bps の failureReallocation フラグが必要です。両方を併用でき、softCap は minimumQuoteTokenThreshold 以上である必要があります。
  - q: failureReallocation フラグは何をしますか？
    a: failureReallocation は、調達が minimumQuoteTokenThreshold に届かなかった場合に Launch Pool の base token を受け取る bucket を指定します。minimumQuoteTokenThreshold を使う場合は必須で、割合の合計が 10000 bps でないと Genesis プログラムはローンチの finalize を拒否します。
  - q: refund コマンドはいつ使えますか？
    a: 入金ウィンドウが閉じた後で、かつローンチが最小 quote token しきい値に届かなかったか、ソフトキャップを超えた場合のみです。それ以外の場合、コマンドはプールが返金対象でないと報告します。
---

{% callout title="このページで行うこと" %}
CLI から Launch Pool の完全なライフサイクルを実行：
- 割り当てと時間ウィンドウを指定して Launch Pool bucket を追加
- オプションのペナルティ、ベスティング、allowlist を設定
- 入金、出金、トランジション、トークンの請求
{% /callout %}

## 概要 {% #summary %}

Launch Pool は入金ウィンドウ中に入金を収集し、トークンを比例配分します。このページでは、bucket の作成からトークンの請求までの完全な Launch Pool ライフサイクルを説明します。

- **配布方法**: 比例配分 — 入金シェアがトークンシェアを決定
- **コマンド**: `bucket add-launch-pool`、`bucket set-behaviors`、`deposit`、`withdraw`、`transition`、`claim`、`refund`
- **必須の振り分け**: `--endBehavior` は調達した quote token の 100%（10000 bps）を他の bucket に送る必要があります。そうでないと Genesis プログラムは finalize を拒否します
- **オプション機能**: ソフトキャップ、最小しきい値（`--failureReallocation` が必要）、入金/出金ペナルティ、ボーナススケジュール、請求ベスティング、allowlist
- **Quote token**: デフォルトは Wrapped SOL — 入金前に SOL をラップしてください

{% callout type="note" %}
このページは Launch Pool bucket のみを扱います。Presale bucket と unlocked bucket、Genesis アカウントの作成、finalize はそれぞれの CLI ページで説明します。
{% /callout %}

**移動:** [Bucket の追加](#add-launch-pool-bucket) · [ソフトキャップ](#soft-cap-and-minimum-threshold) · [入金](#deposit) · [出金](#withdraw) · [トランジション](#transition) · [請求](#claim) · [返金](#refund) · [完全なライフサイクル](#full-lifecycle-example) · [一般的なエラー](#common-errors) · [FAQ](#faq)

## Launch Pool bucket の追加 {% #add-launch-pool-bucket %}

`mplx genesis bucket add-launch-pool` コマンドは、Genesis アカウントに Launch Pool bucket を追加し、あわせて調達した quote token を振り分ける [end behavior](/smart-contracts/genesis/end-behaviors) を設定します。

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
`--endBehavior` は必須で、割合の合計はちょうど `10000` bps である必要があります。調達した quote token の振り分けが 100% より少ない、または多い Launch Pool を含むローンチは、Genesis プログラムが finalize を拒否します（`IncompleteQuoteRouting`、エラー 277）。

送り先は通常 [unlocked bucket](/dev-tools/cli/genesis/manage#add-unlocked-bucket) です。CLI は何かを送信する前に各送り先を読み取ります：

- 既存のアカウントは、この Genesis アカウントの bucket である必要があります。`--endBehavior` には unlocked bucket か Raydium bucket、`--failureReallocation` には unlocked bucket です。それ以外の場合、コマンドは失敗します。
- まだ存在しない送り先は警告が表示されるだけなので、後からその bucket を追加できます。存在するまで finalize は失敗します。

Launch Pool が作成されたものの behavior の設定に失敗した場合、コマンドは再実行用の [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) コマンドを含む警告を表示します。
{% /callout %}

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--allocation <string>` | `-a` | base units での base token 割り当て | はい |
| `--depositStart <string>` | | 入金開始の Unix タイムスタンプ | はい |
| `--depositEnd <string>` | | 入金終了の Unix タイムスタンプ | はい |
| `--claimStart <string>` | | 請求開始の Unix タイムスタンプ | はい |
| `--claimEnd <string>` | | 請求終了の Unix タイムスタンプ | はい |
| `--bucketIndex <integer>` | `-b` | bucket インデックス（デフォルト: 0） | いいえ |
| `--endBehavior <string>` | | 調達した quote token の送り先。形式: `<destinationBucketAddress>:<percentageBps>`（`10000` = 100%）。各値は 1 から 10000 の整数。複数回指定でき、合計は `10000` | はい |
| `--minimumDeposit <string>` | | トランザクションあたりの最小入金額（base units） | いいえ |
| `--depositLimit <string>` | | ユーザーあたりの最大入金額（base units） | いいえ |
| `--minimumQuoteTokenThreshold <string>` | | 下限: bucket が成功するために必要な最小 quote token 合計額。`--failureReallocation` が必要 | いいえ |
| `--failureReallocation <string>` | | 調達が失敗した場合の base token の送り先。形式: `<destinationBucketAddress>:<percentageBps>`。各値は 1 から 10000 の整数。複数回指定でき、合計は `10000` | `--minimumQuoteTokenThreshold` 指定時 |
| `--softCap <string>` | | 上限: bucket が保持する quote token の最大合計額。超過分の入金は按分して返金 | いいえ |
| `--depositPenalty <json>` | | ペナルティスケジュール JSON | いいえ |
| `--withdrawPenalty <json>` | | 出金ペナルティスケジュール JSON（depositPenalty と同じ形式） | いいえ |
| `--bonusSchedule <json>` | | ボーナススケジュール JSON | いいえ |
| `--claimSchedule <json>` | | 請求ベスティングスケジュール JSON | いいえ |
| `--allowlist <json>` | | allowlist 設定 JSON | いいえ |

### JSON オプションの形式

**ペナルティスケジュール**（入金または出金）：
```json {% title="Penalty schedule format" %}
{"slopeBps":0,"interceptBps":200,"maxBps":200,"startTime":0,"endTime":0}
```

**ボーナススケジュール**：
```json {% title="Bonus schedule format" %}
{"slopeBps":0,"interceptBps":0,"maxBps":0,"startTime":0,"endTime":0}
```

**請求ベスティングスケジュール**：
```json {% title="Claim schedule format" %}
{"startTime":0,"endTime":0,"period":0,"cliffTime":0,"cliffAmountBps":0}
```

**Allowlist**：
```json {% title="Allowlist format" %}
{"merkleTreeHeight":10,"merkleRoot":"<hex>","endTime":0,"quoteCap":0}
```

### 例

1. すべての調達額を 1 つの unlocked bucket に送る基本的な Launch Pool：
```bash {% title="Basic launch pool" %}
mplx genesis bucket add-launch-pool <GENESIS_ADDRESS> \
  --allocation 500000000000000 \
  --depositStart 1704067200 \
  --depositEnd 1704153600 \
  --claimStart 1704153601 \
  --claimEnd 1735689600 \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

2. end behavior の分割と最小入金額を指定：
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

3. 請求ベスティングを指定：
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

4. 下限と上限を指定：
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

## ソフトキャップと最小しきい値 {% #soft-cap-and-minimum-threshold %}

`--softCap` フラグは Launch Pool が保持する quote token の上限を設定し、`--minimumQuoteTokenThreshold` は成功するために必要な最小調達額を設定します。どちらもオプションで、quote token の最小単位（ラップした SOL の場合は lamports）で指定し、併用できます。しきい値を指定する場合は `--failureReallocation` も必要です。

| フラグ | 役割 | 超えた（満たさない）場合 |
|-------|------|------------------------|
| `--minimumQuoteTokenThreshold` | 下限 | ローンチは失敗し、すべての入金者が全額返金を受けられる |
| `--softCap` | 上限 | ローンチは成功し、上限を超えた分は按分して返金される |

{% callout type="warning" %}
`--minimumQuoteTokenThreshold` には、合計がちょうど `10000` bps となる 1 つ以上の `--failureReallocation <destinationBucketAddress>:<percentageBps>` が必要です。これは調達が失敗した場合に Launch Pool の base token を受け取る bucket（通常は unlocked bucket）を指定します。これがないと Genesis プログラムはローンチの finalize を拒否するため（`MissingFailureReallocationBehavior`、エラー 278、または `IncompleteFailureReallocation`、エラー 280）、CLI はトランザクションを送る前にコマンドを拒否します。仕組みは [failure handling](/smart-contracts/genesis/end-behaviors#failure-handling-with-transmit-failure) を参照してください。
{% /callout %}

ソフトキャップは、上限に達しても入金を拒否しません。ウィンドウ全体を通して入金は受け付けられ、base token の割り当ては全量が比例配分され、超過した quote token のみが返金されます。そのため、入金がどれだけ超過しても、実効価格は `softCap / allocation` が上限になります。

{% callout type="note" %}
`--softCap` は 0 より大きく、`--minimumQuoteTokenThreshold` 以上である必要があります。CLI はトランザクションを送る前に両方を確認するため、設定の誤りはプログラムの `InvalidSoftCap` や `SoftCapBelowThreshold` ではなく、すぐにエラーになります。
{% /callout %}

按分返金の計算や、ソフトキャップが Raydium の graduation 価格に与える影響など、プロトコルの動作については [Launch Pool Soft Cap](/smart-contracts/genesis/launch-pool#launch-pool-soft-cap) を参照してください。

## 入金 {% #deposit %}

`mplx genesis deposit` コマンドは、入金期間中に quote token を Launch Pool bucket に入金します。quote token に SOL を使う場合は、先にラップしてください。

```bash {% title="Deposit into launch pool" %}
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--amount <string>` | `-a` | base units での quote token の量（例: lamports） | はい |
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket のインデックス（デフォルト: 0） | いいえ |

### 例

1. SOL をラップして 10 SOL を入金：
```bash {% title="Wrap and deposit" %}
mplx toolbox sol wrap 10
mplx genesis deposit <GENESIS_ADDRESS> --amount 10000000000 --bucketIndex 0
```

## 出金 {% #withdraw %}

`mplx genesis withdraw` コマンドは Launch Pool bucket から quote token を出金します。入金期間中のみ利用できます。

```bash {% title="Withdraw from launch pool" %}
mplx genesis withdraw <GENESIS_ADDRESS> --amount 5000000000 --bucketIndex 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--amount <string>` | `-a` | 出金する quote token の量（base units） | はい |
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket のインデックス（デフォルト: 0） | いいえ |

## トランジション {% #transition %}

`mplx genesis transition` コマンドは、入金期間の終了後に end behavior を実行し、収集した quote token を送り先の bucket に移します。

```bash {% title="Transition end behaviors" %}
mplx genesis transition <GENESIS_ADDRESS> --bucketIndex 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket のインデックス | はい |

### 注意事項

- 入金期間の終了後に実行する必要があります
- `--endBehavior` で設定した end behavior を実行します。すべての Launch Pool に設定されています
- 調達が `--minimumQuoteTokenThreshold` に届かなかった場合、同じコマンドが bucket の base token を `--failureReallocation` の送り先に移します

## 請求 {% #claim %}

`mplx genesis claim` コマンドは Launch Pool bucket から base token を請求します。ユーザーは入金額に比例したトークンを受け取ります。

```bash {% title="Claim from launch pool" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket のインデックス（デフォルト: 0） | いいえ |
| `--recipient <string>` | | 請求したトークンの受取アドレス（デフォルト: 署名者） | いいえ |

### 例

1. 自分のウォレットに請求：
```bash {% title="Claim to self" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0
```

2. 別のウォレットに請求：
```bash {% title="Claim to another wallet" %}
mplx genesis claim <GENESIS_ADDRESS> --bucketIndex 0 --recipient <WALLET_ADDRESS>
```

## 返金 {% #refund %}

`mplx genesis refund` コマンドは、入金ウィンドウが閉じた後に入金者へ quote token を返します。金額フラグはなく、返金可能額はプログラムが計算します。

```bash {% title="Refund a launch pool deposit" %}
mplx genesis refund <GENESIS_ADDRESS> --bucketIndex 0
```

返金は次の 2 つの場合にのみ可能で、コマンドはどちらが適用されたかを報告します：

| ケース | 返金 | トークンへの影響 |
|-------|------|----------------|
| `--minimumQuoteTokenThreshold` に届かなかった | 入金の全額 | 請求できるトークンはない |
| `--softCap` を超えた | 上限を超えた分のみ | トークンの割り当ては変わらない |

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--bucketIndex <integer>` | `-b` | Launch Pool bucket のインデックス（デフォルト: 0） | いいえ |
| `--recipient <string>` | | 返金を受ける入金者（デフォルト: 署名者） | いいえ |

### 注意事項

- 署名が必要なのは支払者のみなので、`--recipient` を使って別のウォレットに代わって返金を実行できます。
- 返金に手数料やペナルティはかかりません。
- 超過分の返金は `mplx genesis claim` の前後どちらでも実行できます。順序は関係ありません。
- 各入金の返金は一度だけです。
- プールが下限を満たし、上限を超えていない場合、コマンドはトランザクションを送らず、返金対象でないと報告します。

## 完全なライフサイクルの例 {% #full-lifecycle-example %}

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

## 一般的なエラー {% #common-errors %}

| エラー | 原因 | 対処 |
|-------|------|------|
| Deposit period not active | 現在時刻が `depositStart`〜`depositEnd` の範囲外 | `genesis bucket fetch` でタイムスタンプを確認する |
| Claim period not active | `claimStart` より前の請求 | 請求開始のタイムスタンプ以降まで待つ |
| Withdrawal period ended | 入金ウィンドウが閉じた後の出金 | 出金は入金期間中のみ可能 |
| No wrapped SOL | ラップしていないネイティブ SOL を入金している | 先に `mplx toolbox sol wrap <amount>` を実行する |
| Below minimum deposit | 入金額が `minimumDeposit` 未満 | 最小額以上に入金額を増やす |
| Exceeds deposit limit | ユーザーの入金合計が `depositLimit` を超える | 入金額を減らす。ユーザーごとの上限に達している |
| `Total supply must be fully allocated before finalize` | bucket の割り当ての合計が `totalSupply` 未満 | 残りの供給量を bucket に割り当ててから、もう一度 finalize する |
| `--endBehavior destination <ADDRESS> is not an unlocked bucket or Raydium CPMM bucket or Raydium CLMM bucket` | アドレスが別の種類のアカウント | unlocked bucket の `Bucket Address` を使う |
| `--endBehavior destination <ADDRESS> belongs to Genesis account ...` | 送り先の bucket が別のローンチのもの | この Genesis アカウントの bucket を使う |
| Missing required flag `endBehavior` | `--endBehavior` なしで `bucket add-launch-pool` を実行した | `--endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"` を追加する |
| `--endBehavior percentages must total exactly 10000 bps (got N)` | `--endBehavior` の値の合計が 10000 と一致しない | 合計がちょうど 10000 になるように割合を調整する |
| `Invalid percentageBps "N" ... Expected an integer between 1 and 10000` | `--endBehavior` または `--failureReallocation` の値が 0、10000 超、または整数でない | 各送り先に 1 から 10000 の整数を指定する |
| `--minimumQuoteTokenThreshold needs at least one --failureReallocation ...` | `--failureReallocation` なしでしきい値を設定した | `--failureReallocation "<UNLOCKED_BUCKET_ADDRESS>:10000"` を追加する |
| `--failureReallocation percentages must total exactly 10000 bps (got N)` | `--failureReallocation` の値の合計が 10000 と一致しない | 合計がちょうど 10000 になるように割合を調整する |
| End behavior not configured | end behavior のない bucket（`--endBehavior` が必須になる前に作成されたもの）で `transition` を実行した | transition は end behavior を持つ bucket のみを実行する |
| Deposit period not ended | 入金締め切り前に `transition` を実行した | `depositEnd` のタイムスタンプ以降まで待つ |
| `"softCap" must be greater than zero` | `--softCap 0` を指定した | 上限を設けない場合はフラグを省略する |
| `"softCap" must be greater than or equal to "minimumQuoteTokenThreshold"` | 上限が下限より小さい | `--softCap` を上げるか `--minimumQuoteTokenThreshold` を下げる |
| Launch pool is not refundable | 下限を満たし上限を超えていないプールで `refund` を実行した | 返金はしきい値未達かソフトキャップ超過の場合のみ |
| Deposit already refunded | 同じ入金者に `refund` を 2 回実行した | 各入金の返金は一度だけ |
| No deposit found | 入金していないウォレットで `refund` または `claim` を実行した | `--recipient` に渡したアドレスを確認する |

## FAQ {% #faq %}

**Launch Pool ではトークンはどのように配布されますか？**
トークンは比例配分されます。プール内の総 quote token の10%を入金した場合、bucket の base token 割り当ての10%を受け取ります。

**入金後に出金できますか？**
はい。ただし入金期間中のみです。入金ウィンドウが閉じた後は出金できません。

**End behavior とは何ですか？**
End behavior は、入金期間終了後に Launch Pool から収集された quote token を送り先の bucket（通常は unlocked bucket）に転送します。`--endBehavior` は必須で、割合の合計は 10000 bps である必要があります。実行するには `genesis transition` を呼び出します。

**Claim schedule とは何ですか？**
Claim schedule はトークン請求にベスティングを追加します。すべてのトークンを一度に受け取るのではなく、設定した `period`、`cliffTime`、`cliffAmountBps` に基づいて段階的にリリースされます。

**minimumQuoteTokenThreshold に届かなかった場合はどうなりますか？**
入金合計がしきい値に達しない場合、bucket は成功せず、入金者は `mplx genesis refund` で入金の全額を取り戻します。`mplx genesis transition` を実行すると、bucket の base token が `--failureReallocation` の送り先に移ります。

**softCap フラグは何をしますか？**
`--softCap` は Launch Pool が保持する quote token の上限を設定します。上限を超える入金も受け付けられ、ローンチは成功しますが、超過分は `mplx genesis refund` で按分して返金されます。トークンの割り当てには影響しません。

**softCap と minimumQuoteTokenThreshold の違いは何ですか？**
`--softCap` は上限で、ローンチが失敗する原因にはなりません。`--minimumQuoteTokenThreshold` は下限で、入金がこれに満たないとローンチは失敗し、入金者は全額返金を受けられます。`--minimumQuoteTokenThreshold` には合計 10000 bps の `--failureReallocation` が必要です。両方を併用でき、`--softCap` は `--minimumQuoteTokenThreshold` 以上である必要があります。

**failureReallocation フラグは何をしますか？**
`--failureReallocation` は、調達が `--minimumQuoteTokenThreshold` に届かなかった場合に Launch Pool の base token を受け取る bucket を指定します。`--minimumQuoteTokenThreshold` を使う場合は必須で、割合の合計が 10000 bps でないと Genesis プログラムはローンチの finalize を拒否します。

**refund コマンドはいつ使えますか？**
入金ウィンドウが閉じた後で、かつローンチが最小 quote token しきい値に届かなかったか、ソフトキャップを超えた場合のみです。それ以外の場合、コマンドはプールが返金対象でないと報告します。

**end behavior を複数の送り先に分割できますか？**
はい。異なる送り先アドレスと割合（ベーシスポイント）を指定して `--endBehavior` を複数回指定します。割合の合計はちょうど 10000 である必要があります。

## 用語集 {% #glossary %}

| 用語 | 定義 |
|------|------|
| **Launch Pool** | 入金シェアに応じてトークンを比例配分する bucket タイプ |
| **End Behavior** | 入金締め切り後に、収集した quote token を送り先の bucket に転送するルール |
| **Transition** | end behavior を実行するコマンド。入金期間の後に明示的に呼び出す必要がある |
| **Claim Schedule** | トークンの段階的なリリースを制御するベスティング設定 |
| **Deposit Penalty** | 入金にかかる手数料。ベーシスポイントと任意の時間ベースの傾きで設定する |
| **Withdraw Penalty** | 入金期間中の出金にかかる手数料 |
| **Bonus Schedule** | 早期や特定のタイミングの入金に対する追加のトークン割り当て |
| **Allowlist** | 入金できる人を制限する、マークルツリーベースのアクセス制御 |
| **Soft Cap** | Launch Pool が保持する quote token の上限。超過分は按分して返金される |
| **Minimum Quote Token Threshold** | これを下回ると Launch Pool が失敗し、全額返金が可能になる下限 |
| **Failure Reallocation** | 失敗した Launch Pool の base token を送り先の bucket に送るルール。最小しきい値を使う場合は必須 |
| **Oversubscription** | 入金合計が設定したソフトキャップを超えている状態 |
| **Refund** | 入金の返却。下限未達の場合は全額、上限超過の場合は超過分のみ |
| **Basis Points (bps)** | 1 パーセントの 100 分の 1。10000 bps = 100%、100 bps = 1% |
