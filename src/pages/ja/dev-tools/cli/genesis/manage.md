---
title: 管理
metaTitle: 管理 | Metaplex CLI
description: Metaplex CLI を使用して Genesis アカウントの finalize、取得、unlocked bucket の管理、販売 bucket の behavior 設定、権限の取り消しを行います。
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
  - q: finalize は何をしますか？
    a: finalize は Genesis の設定を恒久的にロックします。finalize 後は bucket を追加できず、ローンチが有効になります。
  - q: finalize は取り消せますか？
    a: いいえ。finalize は元に戻せません。genesis finalize を実行する前にすべての bucket の設定を確認してください。
  - q: unlocked bucket は何に使いますか？
    a: unlocked bucket は、指定した受取人がトークンや end behavior で転送された SOL を請求できるようにします。通常はチームやトレジャリーの割り当てに使います。
  - q: mint 権限の取り消しとは何ですか？
    a: mint 権限を取り消すと、新しいトークンは二度と発行できなくなり、総供給量が恒久的に固定されます。
---

{% callout title="このページの内容" %}
Genesis アカウントの管理コマンド：
- unlocked（トレジャリー）bucket の追加
- Launch Pool と Presale の bucket の end behavior の設定
- 設定の finalize
- アカウントと bucket の状態の取得
- unlocked bucket からの請求
- mint / freeze 権限の取り消し
{% /callout %}

## 概要 {% #summary %}

これらのコマンドは Genesis アカウントの管理を行います。unlocked bucket の追加、設定の finalize、状態の取得、unlocked bucket からの請求、bucket の詳細の取得、権限の取り消しです。

- **unlocked bucket**: 指定した受取人がトークンや転送された quote token を直接請求する
- **behavior の設定**: finalize の前に、Launch Pool や Presale のトークンの送り先を修正する
- **finalize**: ローンチを有効化する元に戻せないロック
- **取得**: Genesis アカウントと個々の bucket の状態を確認する
- **取り消し**: mint 権限や freeze 権限を恒久的に削除する

{% callout type="note" %}
このページはアカウントの管理を扱います。Launch Pool と Presale の設定、入金と出金はそれぞれの CLI ページで説明します。
{% /callout %}

**移動:** [Unlocked Bucket](#add-unlocked-bucket) · [behavior の設定](#set-bucket-behaviors) · [Finalize](#finalize) · [取得](#fetch) · [Bucket の取得](#fetch-bucket) · [Unlocked の請求](#claim-unlocked) · [取り消し](#revoke) · [一般的なエラー](#common-errors) · [FAQ](#faq)

## Unlocked Bucket の追加 {% #add-unlocked-bucket %}

`mplx genesis bucket add-unlocked` コマンドは unlocked bucket を追加します。unlocked bucket により、指定した受取人はトークンや end behavior で転送された SOL を請求できます。

```bash {% title="Add an unlocked bucket" %}
mplx genesis bucket add-unlocked <GENESIS_ADDRESS> \
  --recipient <RECIPIENT_WALLET_ADDRESS> \
  --claimStart 1704153601 \
  --allocation 0
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--recipient <string>` | | この bucket から請求できるウォレットアドレス | はい |
| `--claimStart <string>` | | 請求開始の Unix タイムスタンプ | はい |
| `--claimEnd <string>` | | 請求終了の Unix タイムスタンプ（デフォルトは遠い将来） | いいえ |
| `--allocation <string>` | `-a` | base units での base token 割り当て（デフォルト: 0） | いいえ |
| `--bucketIndex <integer>` | `-b` | bucket インデックス | いいえ |

### 注意事項

- `--allocation 0` の bucket は base token を持たず、end behavior で quote token を受け取るだけです
- 通常は、チームやトレジャリーが調達した SOL を請求できるように Launch Pool と Presale の end behavior（`--endBehavior`）の送り先にし、また Launch Pool の `--failureReallocation` の送り先にします

## Bucket の behavior の設定 {% #set-bucket-behaviors %}

`mplx genesis bucket set-behaviors` コマンドは、既存の Launch Pool または Presale の bucket の end behavior を設定します。finalize の前に、設定されていない behavior や、誤った bucket を指す behavior を修正するために使います。bucket のすべての behavior を置き換えるため、残したい送り先もすべて指定してください。

```bash {% title="Set bucket behaviors" %}
mplx genesis bucket set-behaviors <GENESIS_ADDRESS> \
  --bucket <SALE_BUCKET_ADDRESS> \
  --endBehavior "<UNLOCKED_BUCKET_ADDRESS>:10000"
```

### オプション

| フラグ | 説明 | 必須 |
|-------|------|------|
| `--bucket <string>` | Launch Pool または Presale の bucket のアドレス | はい |
| `--endBehavior <string>` | 調達した quote token の送り先: `<destinationBucketAddress>:<percentageBps>`。繰り返し指定可能。割合の合計は `10000` | はい |
| `--failureReallocation <string>` | 調達が失敗した場合の base token の送り先（同じ形式）。繰り返し指定可能。合計は `10000` | bucket に最小 quote token しきい値がある場合 |

### 注意事項

- コマンドは bucket のタイプとしきい値をチェーンから読み取ります。
- 送り先は何かを送信する前に確認されます。`--endBehavior` にはこの Genesis アカウントの unlocked bucket か Raydium bucket、`--failureReallocation` には unlocked bucket を指定できます。まだ存在しない bucket は警告が表示されるだけです。
- finalize 済みの Genesis アカウントには使えません。

## Finalize {% #finalize %}

`mplx genesis finalize` コマンドは Genesis の設定をロックします。finalize 後は bucket を追加できません。

```bash {% title="Finalize Genesis" %}
mplx genesis finalize <GENESIS_ADDRESS>
```

追加のフラグはありません。この操作は元に戻せないため、実行前にすべての bucket の設定を確認してください。

{% callout type="warning" %}
finalize は、bucket の割り当ての合計が総供給量と一致しない場合、調達した quote token をちょうど `10000` bps 振り分けていない Launch Pool や Presale がある場合（エラー 277）、最小 quote token しきい値を持つ bucket に合計 `10000` bps の失敗時の再配分がない場合（エラー 278 と 280）、または behavior が存在しないか不適切な bucket を指している場合（エラー 269）に失敗します。その場合、Genesis アカウントは finalize されないままです。[finalize 前の不完全な end behavior の修正](/dev-tools/cli/genesis#fixing-incomplete-end-behaviors-before-finalize)を参照してください。
{% /callout %}

## 取得 {% #fetch %}

`mplx genesis fetch` コマンドは、bucket 数、総供給量、finalize の状態、base / quote mint などの Genesis アカウントの詳細を取得します。

```bash {% title="Fetch Genesis account" %}
mplx genesis fetch <GENESIS_ADDRESS>
```

追加のフラグはありません。

## Bucket の取得 {% #fetch-bucket %}

`mplx genesis bucket fetch` コマンドは特定の bucket の詳細を取得します。

```bash {% title="Fetch bucket details (auto-detect type)" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

`--type` を指定しない場合、指定したインデックスですべての既知のタイプを試して bucket のタイプを自動判定します。

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--bucketIndex <integer>` | `-b` | 取得する bucket のインデックス（デフォルト: 0） | いいえ |
| `--type <launch-pool\|presale\|unlocked\|bonding-curve>` | `-t` | bucket タイプ（指定しない場合は自動判定） | いいえ |

### 例

1. bucket タイプを自動判定：
```bash {% title="Auto-detect" %}
mplx genesis bucket fetch <GENESIS_ADDRESS>
```

2. 特定のインデックスの bucket を取得：
```bash {% title="Fetch bucket at index 1" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> -b 1
```

3. Presale の bucket を取得：
```bash {% title="Fetch presale" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type presale -b 0
```

4. Bonding Curve の bucket を取得：
```bash {% title="Fetch bonding curve" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type bonding-curve
```

5. unlocked bucket を取得：
```bash {% title="Fetch unlocked" %}
mplx genesis bucket fetch <GENESIS_ADDRESS> --type unlocked -b 1
```

## Unlocked の請求 {% #claim-unlocked %}

`mplx genesis claim-unlocked` コマンドは unlocked bucket からトークンまたは SOL を請求します。通常はチームやトレジャリーのウォレットが、end behavior で転送された quote token を請求するために使います。

```bash {% title="Claim from unlocked bucket" %}
mplx genesis claim-unlocked <GENESIS_ADDRESS> --bucketIndex 1
```

### オプション

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--bucketIndex <integer>` | `-b` | unlocked bucket のインデックス（デフォルト: 0） | いいえ |
| `--recipient <string>` | | 請求したトークンの受取アドレス（デフォルト: 署名者） | いいえ |

## 取り消し {% #revoke %}

`mplx genesis revoke` コマンドは、トークンの mint 権限や freeze 権限を取り消します。少なくとも 1 つのフラグを指定する必要があります。

```bash {% title="Revoke mint authority" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

### オプション

| フラグ | 説明 |
|-------|------|
| `--revokeMint` | mint 権限を取り消す（これ以上トークンを発行できない） |
| `--revokeFreeze` | freeze 権限を取り消す（トークンを凍結できない） |

### 例

1. mint 権限のみを取り消す：
```bash {% title="Revoke mint" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint
```

2. 両方の権限を取り消す：
```bash {% title="Revoke both" %}
mplx genesis revoke <GENESIS_ADDRESS> --revokeMint --revokeFreeze
```

### 注意事項

- mint 権限を取り消すと、新しいトークンは二度と発行できなくなります
- これらの操作は元に戻せません

## 一般的なエラー {% #common-errors %}

| エラー | 原因 | 対処 |
|-------|------|------|
| Genesis already finalized | `finalize` 後に bucket を追加しようとした | finalize は元に戻せない。新しい Genesis アカウントを作成する |
| `is not a launch pool or presale bucket` | `set-behaviors` に別のタイプの bucket を指定した | Launch Pool または Presale の bucket のアドレスを指定する |
| `Behaviors cannot be changed on a finalized Genesis account` | finalize 後に `set-behaviors` を実行した | behavior はロックされている。誤っている場合は新しい Genesis アカウントを作成する |
| Genesis not finalized | finalize 前に入金または請求しようとした | 先に `genesis finalize` を実行する |
| Not the designated recipient | 別のウォレットで unlocked bucket から請求した | bucket 作成時に `--recipient` で指定したウォレットを使う |
| No flags specified | `--revokeMint` も `--revokeFreeze` もなしで `revoke` を実行した | `--revokeMint` と `--revokeFreeze` の少なくとも一方を指定する |
| Authority already revoked | 取り消し済みの権限を取り消そうとした | 対応不要。権限はすでに恒久的に削除されている |
| Claim period not active | `claimStart` より前に unlocked bucket から請求した | 請求開始のタイムスタンプ以降まで待つ |
| Invalid bucket type | `bucket fetch` の `--type` が誤っている | `launch-pool`、`presale`、`unlocked`、`bonding-curve` のいずれかを使うか、`--type` を省略して自動判定する |

## FAQ {% #faq %}

**finalize は何をしますか？**
finalize は Genesis の設定を恒久的にロックします。finalize 後は bucket を追加できず、ローンチが有効になります。設定した入金期間が始まると入金できるようになります。

**finalize は取り消せますか？**
いいえ。finalize は元に戻せません。`genesis finalize` を実行する前にすべての bucket の設定を確認してください。

**unlocked bucket は何に使いますか？**
unlocked bucket は、指定した受取人がトークンや end behavior で転送された SOL を請求できるようにします。主な用途は、チームの割り当て、トレジャリー、マーケティング予算、Launch Pool の end behavior で調達した SOL の受け取りです。

**mint 権限の取り消しとは何ですか？**
mint 権限を取り消すと、新しいトークンは二度と発行できなくなり、総供給量が恒久的に固定されます。これはトークン保有者への信頼のシグナルです。

**freeze 権限も取り消すべきですか？**
freeze 権限を取り消すと、ユーザーのウォレット内のトークンは凍結できなくなります。取り消すかどうかはプロジェクトの要件によりますが、多くのフェアローンチでは両方を取り消します。

**何も変更せずにローンチの状態を確認できますか？**
はい。`genesis fetch` と `genesis bucket fetch` で、Genesis アカウントと個々の bucket の状態をいつでも確認できます。

## 用語集 {% #glossary %}

| 用語 | 定義 |
|------|------|
| **Unlocked Bucket** | チームやトレジャリー向けの bucket タイプ。指定した受取人がトークンや転送された quote token を直接請求できる |
| **Finalize** | Genesis の設定をロックし、ローンチを有効化する元に戻せない操作 |
| **Mint Authority** | 新しいトークンを発行する権限。取り消すと供給量が恒久的に固定される |
| **Freeze Authority** | ユーザーのウォレット内のトークンを凍結する権限。取り消すと以後の凍結はできない |
| **Recipient** | unlocked bucket から請求できるように指定されたウォレットアドレス |
| **Bucket Index** | Genesis アカウント内で同じタイプの bucket を区別する数値 |
