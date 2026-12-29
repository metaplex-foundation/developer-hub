---
title: 概要
metaTitle: Genesis 概要 | Metaplex CLI
description: Metaplex CLI（mplx）でトークンをローンチするための Genesis CLI コマンドの概要。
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
  - q: mplx genesis コマンドとは何ですか？
    a: mplx genesis コマンドグループを使うと、Genesis のトークンローンチ全体をターミナルから実行できます。アカウントの作成、bucket の設定、入金、請求、権限の取り消しを行います。
  - q: Genesis にはどんな bucket タイプがありますか？
    a: Genesis には 4 つの bucket タイプがあります。Launch Pool（入金額に応じた比例配分）、Presale（固定価格のトークン販売）、unlocked（チームやトレジャリー向けの直接請求できる割り当て）、Bonding Curve（即時に取引できる定数積 AMM）です。
  - q: 入金前に SOL をラップする必要がありますか？
    a: はい。quote token に SOL を使う場合は、bucket に入金する前に mplx toolbox sol wrap でラップしてください。
  - q: finalize は取り消せますか？
    a: いいえ。finalize は元に戻せません。finalize 後は bucket を追加できず、設定はロックされます。
  - q: トークンの量はどう指定しますか？
    a: すべての量は base units です。decimals が 9 の場合、1,000,000 トークン = 1000000000000000 base units です。入金額は quote token の base units（SOL の場合は lamports）です。
---

{% callout title="このページの内容" %}
Genesis トークンローンチの CLI リファレンス：
- **API フロー**: Genesis API を使い、1 つのコマンドでローンチの作成と登録を行う
- **手動フロー**: Genesis アカウントの作成、bucket の設定、入金、請求、権限の取り消し
{% /callout %}

## 概要 {% #summary %}

`mplx genesis` コマンドを使うと、Genesis のトークンローンチ全体をターミナルから実行できます。アカウントの作成、bucket の設定、入金、請求、権限の取り消しを行います。

- **ツール**: `genesis` コマンドグループを持つ Metaplex CLI（`mplx`）
- **bucket タイプ**: Launch Pool（比例配分）、Presale（固定価格）、unlocked（トレジャリー）、Bonding Curve（定数積 AMM）
- **quote token（手動フロー）**: デフォルトは Wrapped SOL。任意の SPL token の mint アドレスを指定可能
- **quote token（API フロー）**: 現在は SOL または USDC のみ
- **元に戻せない操作**: `finalize` と `revoke`
- **finalize の条件**: bucket の割り当ての合計が `totalSupply` と一致し、すべての Launch Pool と Presale が調達した quote token の 100% を `--endBehavior` で振り分け、`--minimumQuoteTokenThreshold` を持つ Launch Pool には合計 100% の `--failureReallocation` があること

**移動:** [前提条件](#prerequisites) · [全体の流れ](#general-flow) · [コマンド一覧](#command-reference) · [一般的なエラー](#common-errors) · [FAQ](#faq) · [用語集](#glossary)

## 前提条件 {% #prerequisites %}

- Metaplex CLI がインストールされ、`PATH` に含まれていること
- Solana のキーペアファイル（例: `~/.config/solana/id.json`）
- トランザクション手数料の SOL
- `mplx config rpc add` で設定するか `-r` で指定する RPC エンドポイント

セットアップを確認します：

```bash {% title="Check CLI" %}
mplx genesis --help
```

## 全体の流れ {% #general-flow %}

Genesis CLI でトークンをローンチする方法は 2 つあります：

### API フロー（推奨）

`genesis launch create` は Genesis API を呼び出し、トランザクションの構築と署名、Metaplex プラットフォームへのローンチ登録を 1 つのコマンドで行います。ローンチタイプは **launchpool**（デフォルト、入金期間 48 時間）と **bonding-curve**（即時取引）の 2 つです。API で作成したローンチは [metaplex.com](https://www.metaplex.com) と互換性があり、公開ローンチページ付きでプラットフォームに表示されます。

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

詳しくは [Launch (API)](/dev-tools/cli/genesis/launch) を参照してください。

### 手動フロー

各ステップを完全に制御する場合：

1. **作成** — `genesis create` が Genesis アカウントとトークン mint を用意します。
2. **bucket の追加** — トークンの配布方法を定義する bucket を 1 つ以上追加します。比例配分には `bucket add-launch-pool`、固定価格の販売には `bucket add-presale`、チームやトレジャリーの割り当てには `bucket add-unlocked` を使います。Launch Pool と Presale の bucket には、調達した quote token を別の bucket（通常は unlocked bucket）に振り分ける、合計 `10000` bps の `--endBehavior` が必要です。
3. **finalize** — `genesis finalize` が設定をロックします。bucket の割り当ての合計は `totalSupply` と一致している必要があります。このステップ以降は bucket を追加できません。
4. **入金** — ユーザーは入金期間中に `genesis deposit` または `genesis presale deposit` で quote token（ラップした SOL など）を bucket に入金します。
5. **出金**（任意） — Launch Pool の入金期間中は `genesis withdraw` で出金できます。
6. **トランジション** — 入金締め切り後、Launch Pool ごとに `genesis transition` を実行します。調達した quote token は `--endBehavior` の bucket に送られ、しきい値に達しなかった場合は base token が `--failureReallocation` の bucket に移されます。Presale の bucket は扱いません（[Presale](/dev-tools/cli/genesis/presale#end-behaviors-on-a-presale) を参照）。
7. **請求** — 請求期間が始まると、ユーザーは `genesis claim` または `genesis presale claim` で base token を請求します。トレジャリーのウォレットは `genesis claim-unlocked` を使います。
8. **取り消し**（任意） — `genesis revoke` は mint 権限や freeze 権限を恒久的に取り消します。

手動フローで作成し、公開ローンチページが必要な場合は、`genesis launch register` で Genesis アカウントを Metaplex プラットフォームに登録します。

ローンチの状態は `genesis fetch` と `genesis bucket fetch` でいつでも確認できます。

## コマンド一覧 {% #command-reference %}

| コマンド | 説明 |
|---------|------|
| `genesis launch create` | Genesis API でローンチを作成して登録（一括） |
| `genesis launch register` | 既存の Genesis アカウントを Metaplex プラットフォームに登録 |
| `genesis create` | 新しい Genesis アカウントとトークンを作成 |
| `genesis finalize` | 設定をロックしてローンチを有効化 |
| `genesis fetch` | Genesis アカウントの詳細を取得 |
| `genesis revoke` | mint / freeze 権限を取り消す |
| `genesis bucket add-launch-pool` | Launch Pool の bucket を追加 |
| `genesis bucket add-presale` | Presale の bucket を追加 |
| `genesis bucket add-unlocked` | unlocked（トレジャリー）bucket を追加 |
| [`genesis bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) | Launch Pool または Presale の bucket の end behavior を設定 |
| `genesis bucket fetch` | タイプを指定して bucket の詳細を取得 |
| `genesis bucket index` | Genesis アカウントの bucket を一覧・インデックス化 |
| [`genesis swap`](/dev-tools/cli/genesis/bonding-curve#swap-buy-and-sell) | Bonding Curve でトークンを売買 |
| `genesis deposit` | Launch Pool に入金 |
| `genesis withdraw` | Launch Pool から出金 |
| `genesis transition` | 入金期間後に end behavior を実行 |
| `genesis claim` | Launch Pool からトークンを請求 |
| `genesis claim-unlocked` | unlocked bucket から請求 |
| `genesis presale deposit` | Presale の bucket に入金 |
| `genesis presale claim` | Presale の bucket からトークンを請求 |

## 注意事項 {% #notes %}

- `totalSupply` と `allocation` は base units です。decimals が 9 の場合、`1000000000000000` = 1,000,000 トークン
- 入金額と出金額は quote token の base units です（SOL の場合は lamports、1 SOL = 1,000,000,000 lamports）
- quote token に SOL を使う場合は、先に `mplx toolbox sol wrap <amount>` でラップします
- finalize は元に戻せません。`genesis finalize` を実行する前にすべての bucket の設定を確認してください
- `genesis finalize` は、quote token の振り分けの合計が `10000` bps でない Launch Pool や Presale、および最小 quote token しきい値があるのに失敗時の再配分の合計が `10000` bps でない bucket があると失敗します。bucket コマンドはトランザクションを送る前に両方を確認します
- `genesis create`、`genesis bucket` の追加・設定コマンド、`genesis finalize` は、トランザクションが確認されなかった場合に失敗を報告します
- ステップが失敗したときに CLI が表示する再実行コマンドには、指定した `--config`、`--keypair`、`--payer`、`--rpc` フラグが含まれます。API キーが含まれる可能性のある RPC URL は `<YOUR_RPC_URL>` と表示されるため、実行前に置き換えてください。localhost と Solana の公開エンドポイントはそのまま表示されます
- すべてのフラグの説明は `mplx genesis <command> --help` で確認できます
- 概念、ライフサイクルの詳細、SDK ガイドは [Genesis ドキュメント](/smart-contracts/genesis)を参照してください

## 一般的なエラー {% #common-errors %}

| エラー | 原因 | 対処 |
|-------|------|------|
| Account not found | Genesis アドレスまたはネットワークが違う | アドレスを確認し、`mplx config rpc list` で RPC エンドポイントを確認する |
| Genesis already finalized | `finalize` 後に bucket を追加しようとした | finalize は元に戻せない。設定が誤っている場合は新しい Genesis アカウントを作成する |
| Allocation exceeds total supply | bucket の割り当ての合計が `totalSupply` を超えている | 合計が `totalSupply` 以下になるように割り当てを減らす |
| Deposit period not active | 入金期間外の入金 | `genesis bucket fetch` でタイムスタンプを確認する。入金は `depositStart` から `depositEnd` の間のみ |
| Claim period not active | 請求期間の開始前の請求 | `claimStart` のタイムスタンプ以降まで待つ |
| Insufficient funds | ウォレットの SOL または quote token が不足 | ウォレットに入金し、必要に応じて `mplx toolbox sol wrap` で SOL をラップする |
| No wrapped SOL | ラップしていない SOL を入金している | 先に SOL をラップする: `mplx toolbox sol wrap <amount>` |
| `Total supply must be fully allocated before finalize` | bucket の割り当ての合計が `totalSupply` 未満 | 割り当ての合計が `totalSupply` になるまで bucket を追加する |
| `InvalidBehaviorDestination`（エラー 269） | behavior が、存在しない bucket か受け取れない bucket を指している | bucket を追加するか、`bucket set-behaviors` で別の bucket を指定する |
| `MissingCancelReallocationBehavior`（エラー 279） | キャンセル可能な claim schedule の bucket にキャンセル時の再配分がない。CLI ではこれを作成も設定もできない | [Genesis SDK](/smart-contracts/genesis/sdk/javascript) の `setClaimScheduleBucketV2Behaviors` で設定する |
| `IncompleteQuoteRouting`（エラー 277） | `genesis finalize` が、`--endBehavior` の割合の合計が 10000 bps ちょうどでない Launch Pool または Presale を検出した | finalize の前に bucket の調達額の 100% を振り分ける（下記参照） |
| `MissingFailureReallocationBehavior`（エラー 278） | `genesis finalize` が、`--minimumQuoteTokenThreshold` があるのに `--failureReallocation` がない bucket を検出した | finalize の前に合計 10000 bps の失敗時の再配分を追加する（下記参照） |
| `IncompleteFailureReallocation`（エラー 280） | `genesis finalize` が、`--failureReallocation` の割合の合計が 10000 bps ちょうどでないしきい値付き bucket を検出した | finalize の前に失敗時の再配分の合計を 10000 bps にする（下記参照） |

### finalize 前の不完全な end behavior の修正 {% #fixing-incomplete-end-behaviors-before-finalize %}

[`genesis bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) で Launch Pool または Presale の bucket の end behavior を設定または置き換えてから、`genesis finalize` を再実行します。エラー 269、277、278、280 の場合、Genesis アカウントは finalize されないままなので、behavior を修正できます。CLI は元のエラーの前にエラー名とヒントを表示します。例：

```text {% title="genesis finalize error 277" %}
IncompleteQuoteRouting: a launch pool or presale bucket's end behaviors (--endBehavior) do not total exactly 10000 bps. The Genesis account is not finalized, so the behaviors can still be fixed with "mplx genesis bucket set-behaviors <GENESIS> --bucket <BUCKET> ..." before finalizing again.
```

これが必要になるのは、behavior のトランザクションが失敗した場合、送り先の bucket が追加されていない場合、または bucket を古い CLI や別のクライアントで作成した場合です。ルールは [End Behaviors](/smart-contracts/genesis/end-behaviors) を参照してください。

## FAQ {% #faq %}

**mplx genesis コマンドとは何ですか？**
`mplx genesis` コマンドグループを使うと、Genesis のトークンローンチ全体をターミナルから実行できます。アカウントの作成、bucket の設定、入金、請求、権限の取り消しを行います。

**Genesis にはどんな bucket タイプがありますか？**
4 つの bucket タイプがあります。**Launch Pool**（入金額に応じた比例配分）、**Presale**（固定価格のトークン販売）、**unlocked**（チームやトレジャリー向けの直接請求できる割り当て）、**Bonding Curve**（即時に取引できる定数積 AMM）です。

**入金前に SOL をラップする必要がありますか？**
はい。quote token に SOL を使う場合は、bucket に入金する前に `mplx toolbox sol wrap <amount>` でラップしてください。

**finalize は取り消せますか？**
いいえ。finalize は元に戻せません。finalize 後は bucket を追加できず、設定はロックされます。`genesis finalize` を実行する前にすべてを確認してください。

**トークンの量はどう指定しますか？**
すべての量は base units です。decimals が 9 の場合、1,000,000 トークン = `1000000000000000` base units です。入金額は quote token の base units（SOL の場合は lamports、1 SOL = 1,000,000,000 lamports）です。

**同じタイプの bucket を複数持てますか？**
はい。同じタイプの bucket ごとに、`--bucketIndex` フラグで異なるインデックスを指定します。

## 用語集 {% #glossary %}

| 用語 | 定義 |
|------|------|
| **Genesis Account** | トークンローンチ全体を管理する PDA。設定、bucket の参照、mint 権限を保持する |
| **Bucket** | Genesis ローンチ内の配布チャネル。トークンの一部の割り当てと配布方法を定義する |
| **Launch Pool** | 期間中に入金を集め、入金者にトークンを比例配分する bucket タイプ |
| **Presale** | `quoteCap / allocation` で決まる固定価格でトークンを販売する bucket タイプ |
| **Unlocked Bucket** | チームやトレジャリー向けの bucket タイプ。指定した受取人がトークンや転送された quote token を直接請求できる |
| **Quote Token** | base token と引き換えにユーザーが入金するトークン（通常はラップした SOL） |
| **Base Token** | ローンチして入金者に配布するトークン |
| **Base Units** | トークンの最小単位。decimals が 9 の場合、1 トークン = 1,000,000,000 base units |
| **End Behavior** | Launch Pool や Presale で、調達した quote token（調達が失敗した場合は base token）を送り先の bucket に転送するルール |
| **Failure Reallocation** | 調達が失敗した場合に、しきい値付き bucket の base token を送り先の bucket に送るルール。合計 10000 bps が必要 |
| **Finalize** | Genesis の設定をロックし、ローンチを有効化する元に戻せない操作 |
| **Claim Schedule** | 請求期間の開始後にトークンを段階的にリリースするベスティングのルール |
| **Allocation** | 特定の bucket に割り当てる base token の量（base units） |
