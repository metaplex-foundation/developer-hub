---
title: Genesis アカウントの作成
metaTitle: Genesis アカウントの作成 | Metaplex CLI
description: Metaplex CLI を使用して、新しい Genesis アカウントとトークン mint を作成します。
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
  - q: mplx genesis create は何をしますか？
    a: Solana 上に新しい Genesis アカウント PDA とトークン mint を作成します。Genesis のトークンローンチの最初のステップです。
  - q: base units での totalSupply はどう計算しますか？
    a: 希望するトークン数に 10 の decimals 乗を掛けます。decimals が 9 で 100 万トークンの場合、totalSupply = 1000000 * 10^9 = 1000000000000000 です。
---

{% callout title="このページで行うこと" %}
Genesis アカウントとトークン mint を作成します。これはすべてのトークンローンチの最初のステップです：
- ローンチ全体を管理する Genesis PDA を初期化
- 新しいトークン mint を作成（または既存の mint を紐付け）
- トークンの名前、シンボル、decimals、供給量を設定
{% /callout %}

## 概要 {% #summary %}

`mplx genesis create` コマンドは、新しい Genesis アカウントとトークン mint を作成します。これはすべてのトークンローンチの最初のステップです。

- **作成されるもの**: Genesis アカウント PDA とトークン mint
- **必須フラグ**: `--name`、`--symbol`、`--totalSupply`
- **デフォルトの decimals**: 9（1 トークン = 1,000,000,000 base units）

{% callout type="note" %}
このページは Genesis アカウントの作成のみを扱います。bucket の設定、入金、請求はそれぞれの CLI ページで説明します。
{% /callout %}

**移動:** [基本的な使い方](#basic-usage) · [オプション](#options) · [例](#examples) · [出力](#output) · [一般的なエラー](#common-errors) · [FAQ](#faq)

## 基本的な使い方 {% #basic-usage %}

```bash {% title="Create a Genesis account" %}
mplx genesis create --name "My Token" --symbol "MTK" --totalSupply 1000000000000000 --decimals 9
```

対話式のウィザードでガイドに沿って設定することもできます：

```bash {% title="Wizard mode" %}
mplx genesis create --wizard
```

{% callout type="note" %}
「Register on the Metaplex platform?」に **No** と答えると、ウィザードは次のルールに従って、ローンチを自分でオンチェーンに作成します：

- Launch Pool または Presale の bucket があるのに unlocked bucket がない間は、**Done** を受け付けません。
- 続いて **Route Sale Proceeds** ステップを実行します。Launch Pool と Presale の bucket ごとに、調達した quote token の 100% を受け取る unlocked bucket を尋ねます。最小 quote token しきい値を持つ Launch Pool については、調達が失敗した場合に base token の 100% を受け取る unlocked bucket も尋ねます。
- bucket の behavior の設定に失敗すると、ウィザードはその bucket 用の [`bucket set-behaviors`](/dev-tools/cli/genesis/manage#set-bucket-behaviors) コマンドを表示し、finalize をスキップします。
- Launch Pool は作成されたものの、オプション設定（最小入金額、入金上限、しきい値、ソフトキャップ）の適用に失敗した場合、ウィザードは不足している設定を一覧表示し、finalize の確認のデフォルトを No にします。CLI では既存の bucket にこれらを追加できません。
- finalize には、bucket の割り当ての合計が総供給量と一致することも必要です。

調達額を複数の bucket に分けるには、[`bucket add-launch-pool`](/dev-tools/cli/genesis/launch-pool)、[`bucket add-presale`](/dev-tools/cli/genesis/presale)、または `bucket set-behaviors` で、繰り返し指定できる `--endBehavior` と `--failureReallocation` フラグを使います。
{% /callout %}

## オプション {% #options %}

| フラグ | 短縮形 | 説明 | 必須 |
|-------|--------|------|------|
| `--name <string>` | `-n` | トークンの名前 | はい |
| `--symbol <string>` | `-s` | トークンのシンボル | はい |
| `--totalSupply <string>` | | base units での総供給量 | はい |
| `--uri <string>` | `-u` | トークンメタデータ JSON の URI | いいえ |
| `--decimals <integer>` | `-d` | 小数点以下の桁数（デフォルト: 9） | いいえ |
| `--quoteMint <string>` | | quote token の mint アドレス（デフォルト: Wrapped SOL） | いいえ |
| `--fundingMode <new-mint\|transfer>` | | 新しい mint を作成するか、既存の mint を使う（デフォルト: `new-mint`） | いいえ |
| `--baseMint <string>` | | base token の mint アドレス（`fundingMode` が `transfer` の場合は必須） | 条件付き |
| `--wizard` | | 対話式セットアップウィザード | いいえ |
| `--genesisIndex <integer>` | | 同じ mint で複数回ローンチする場合の Genesis インデックス（デフォルト: 0） | いいえ |
| `--apiUrl <string>` | | Genesis API のベース URL（デフォルト: `https://api.metaplex.com`） | いいえ |

## 例 {% #examples %}

1. decimals 9、総供給量 100 万のトークンを作成：
```bash {% title="Basic creation" %}
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9
```

2. メタデータ URI を指定してトークンを作成：
```bash {% title="With metadata URI" %}
mplx genesis create \
  --name "My Token" \
  --symbol "MTK" \
  --totalSupply 1000000000000000 \
  --decimals 9 \
  --uri "https://example.com/metadata.json"
```

3. 既存のトークン mint を使用：
```bash {% title="Existing mint" %}
mplx genesis create \
  --name "Existing Token" \
  --symbol "EXT" \
  --totalSupply 1000000000000000 \
  --fundingMode transfer \
  --baseMint <EXISTING_MINT_ADDRESS>
```

## 出力 {% #output %}

```text {% title="Expected output" %}
--------------------------------
  Genesis Account: <genesis_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

`Genesis Account` のアドレスを保存してください。以降のすべてのコマンドで使用します。

## 一般的なエラー {% #common-errors %}

| エラー | 原因 | 対処 |
|-------|------|------|
| Missing required flag | `--name`、`--symbol`、`--totalSupply` のいずれかがない | 3 つの必須フラグをすべて指定するか、`--wizard` を使う |
| Invalid totalSupply | 数値でない値、または 0 | base units の正の整数を指定する |
| baseMint required | `--baseMint` なしの `--fundingMode transfer` | transfer モードでは `--baseMint <address>` を追加する |
| Insufficient SOL | トランザクション手数料の SOL が不足 | ウォレットに手数料分の SOL を入れる |

## 注意事項 {% #notes %}

- `totalSupply` は base units です。decimals が 9 の場合、`1000000000000000` = 1,000,000 トークン
- デフォルトの quote token は Wrapped SOL です。別の SPL token を指定するには `--quoteMint` を使います
- `--fundingMode transfer` を使う場合は、既存のトークン mint アドレスを `--baseMint` で指定する必要があります
- 同じトークン mint で複数の Genesis ローンチを作る場合は `--genesisIndex` を使います

## FAQ {% #faq %}

**mplx genesis create は何をしますか？**
Solana 上に新しい Genesis アカウント PDA とトークン mint を作成します。これは Genesis のトークンローンチの最初のステップで、以降のすべてのコマンドはこのステップで得られる Genesis アドレスを参照します。

**base units での totalSupply はどう計算しますか？**
希望するトークン数に 10 の decimals 乗を掛けます。decimals が 9 で 100 万トークンの場合：`1,000,000 × 10^9 = 1,000,000,000,000,000`。

**新しく作らずに既存のトークン mint を使えますか？**
はい。`--fundingMode transfer` を指定し、`--baseMint` で既存の mint アドレスを渡します。既存の mint の権限は Genesis アカウントに移譲できる必要があります。

**genesisIndex は何のためのものですか？**
同じトークン mint で複数の Genesis ローンチを行えるようにします。ローンチごとに一意のインデックスが必要です。デフォルトは 0 です。

## 用語集 {% #glossary %}

| 用語 | 定義 |
|------|------|
| **Genesis Account** | トークンローンチを管理する PDA。このコマンドで作成される |
| **Base Units** | 最小単位。decimals が 9 の場合、1 トークン = 1,000,000,000 base units |
| **Quote Mint** | 入金の支払いとして受け付けるトークン（デフォルト: Wrapped SOL） |
| **Genesis Index** | 同じトークン mint で複数のローンチを可能にする数値インデックス |
