---
title: Genesis - Solanaトークンローンチパッド＆ローンチプラットフォーム
metaTitle: Genesis | Solanaトークンローンチパッド | Presale＆フェアローンチプラットフォーム | Metaplex
description: GenesisはPresale、フェアローンチ、トークン生成イベント（TGE）に対応したSolanaトークンローンチパッドです。オンチェーンでのSPLトークン作成、クラウドセール、トークン配布プラットフォームを提供します。
created: '01-15-2025'
updated: '12-22-2026'
keywords:
  - token launchpad
  - TGE
  - fair launch
  - token offering
  - presale
  - Solana token
  - SPL token
about:
  - Token launches
  - Genesis protocol
  - Fair distribution
proficiencyLevel: Beginner
faqs:
  - q: Genesis とは何ですか？
    a: Genesis は Solana 上のトークン生成イベント（TGE）のための Metaplex スマートコントラクトです。Presale、Launch Pool、オークションのためのオンチェーンインフラを提供します。
  - q: Genesis はどのようなローンチメカニズムに対応していますか？
    a: Genesis は3つのメカニズムに対応しています。Presale（固定価格）、Launch Pool（価格発見を伴う比例配分）、Uniform Price Auction（入札ベースのクリアリング価格）です。
  - q: Genesis の利用にかかる費用はいくらですか？
    a: Genesis は、ボンディングカーブでのスワップとグラデュエーション後の Raydium CPMM 取引にプロトコル手数料を課し、クリエイターが Launch Pool または Presale の調達資金を引き出す際にも手数料を課します。Launch Pool と Presale の CPMM 手数料は、ローンチでクリエイター報酬を有効にしているかどうかによっても変わります。現在の内訳についてはプロトコル手数料セクションをご覧ください。
  - q: ローンチ後にトークン権限を取り消すことはできますか？
    a: はい。Genesis はミント権限とフリーズ権限を取り消す命令を提供しており、追加のトークンが発行されないことを保有者に示すことができます。
  - q: Launch Pool と Presale の違いは何ですか？
    a: Presale は事前に固定価格が設定されます。Launch Pool は預入総額に基づいて価格が自然に決定されます。預入額が多いほど、トークンあたりの暗示価格が高くなります。
  - q: Genesis はどのようなローンチタイプに対応していますか？
    a: Genesis は複数のローンチタイプに対応しています。Launch Pool（比例配分と価格発見を伴うフェアローンチ）と Presale（固定価格トークンセール）です。
---

**Genesis** は、Solana トークンローンチパッドであり、**トークン生成イベント（TGE）**のためのスマートコントラクトです。トークンセール、プレセール、フェアローンチ、クラウドセールを、SPL トークンの作成、トークン配布、資金収集のためのオンチェーン調整機能で実行できます。 {% .lead %}

{% callout title="あなたに合ったパスを選択" %}
- **ノーコードでローンチしたい方は？** [Metaplex トークンローンチパッド](https://www.metaplex.com)を使えば、コード不要でトークンをローンチできます
- **独自のローンチパッドを構築したい方は？** Genesis SDK を使って、カスタムトークンローンチプラットフォームの構築や、独自のウェブサイトでのトークンセールの開催が可能です
- **Genesis が初めての方は？** [はじめに](/ja/smart-contracts/genesis/getting-started)から全体の流れを理解しましょう
- **構築する準備ができた方は？** [Launch Pool](/ja/smart-contracts/genesis/launch-pool) または [Presale](/ja/smart-contracts/genesis/presale) へ進みましょう
{% /callout %}

## Genesis とは？

Genesis は、Solana 上で SPL トークンをローンチするための分散型トークンローンチプラットフォームです。トークンセール、トークンプレセール、フェアローンチなど、Genesis は以下を処理します：

- **トークン作成** - メタデータ（名前、シンボル、画像）付き
- **資金収集** - 参加者からの入金（SOL の預入）
- **配布** - 選択したメカニズムに基づく分配
- **時間調整** - 預入期間と請求期間のウィンドウ管理

Genesis は、あなた（ローンチ主催者）と参加者の間に位置するトークンローンチパッドスマートコントラクトであり、公平で透明性のある自動化されたトークン配布を保証します。従来の集中型トークン販売プラットフォームに代わる、モダンなオンチェーンソリューションです。

## ローンチメカニズム

Genesis は組み合わせ可能な3つのメカニズムに対応しています：

| メカニズム | 価格 | 配布方法 | 最適な用途 |
|-----------|------|---------|-----------|
| **[Launch Pool](/ja/smart-contracts/genesis/launch-pool)** | 終了時に決定 | 預入額に比例 | フェアローンチ、コミュニティトークン、クラウドセール |
| **[Presale](/ja/smart-contracts/genesis/presale)** | 事前に固定 | 先着順 | トークンセール、既知のバリュエーション |
| **[Uniform Price Auction](/ja/smart-contracts/genesis/uniform-price-auction)** | クリアリング価格 | 最高入札者が獲得 | 大規模調達、機関参加者の関心 |

### どれを使うべきですか？

**Launch Pool** - 自然な価格発見と公平なトークン配布を求める場合。クラウドセールと同様に、預入した全員がシェアに応じてトークンを受け取ります。先行者に奪われることはありません。

**Presale** - バリュエーションが確定しており、予測可能な価格設定を求める場合。固定価格を設定し、上限に達するまで参加者が購入できます。Genesis における「Presale」とは、初回取引の直前にトークンが販売されることを意味します。購入者はトークンを直接受け取り、将来トークンを受け取る権利ではありません。

**Auction** - 大口参加者による競争入札を求める場合。構造化オークションアプローチで、機関参加者の関心がある確立されたプロジェクトに最適です。

## 主要コンセプト

### ローンチタイプ

すべてのGenesisローンチには、それを分類する**タイプ**があります：

| タイプ | 説明 | 最適な用途 |
|------|-------------|----------|
| **Launch Pool** (`launchpool`) | 預入期間を通じて比例配分と価格発見を行う | フェアローンチ、コミュニティトークン、クラウドセール |
| **Presale** (`presale`) | 事前に決定されたレートでの固定価格トークンセール | トークンセール、既知のバリュエーション |

ローンチタイプは、作成後にバックエンドクランクによって[Genesis Account](#genesis-account)にオンチェーンで記録されます。トレーダーやアグリゲーターは、[JavaScript SDK](/ja/smart-contracts/genesis/sdk/javascript#genesis-account)（`fetchGenesisAccountV2`）または[Metaplex API](/ja/api)（REST応答の`type`フィールド）を通じてプログラム的にタイプを照会できます。

### Genesis Account

ローンチの中心的なコーディネーターです。Genesis Account を初期化すると、以下が行われます：

- メタデータ付きの SPL token を作成
- 総供給量をエスクローにミント
- 配布用 bucket を追加するための基盤を提供

ベーストークンには、従来の SPL Token のミントのほか、Genesis プログラムのリリース 0.42.0 以降では Token-2022 のミントも使用できます。Token-2022 は Solana の新しいトークンプログラムで、拡張（extensions）と呼ばれるオプション機能を追加できます。Genesis が受け付ける拡張は `MetadataPointer` と `TokenMetadata` だけです。ルールは[Token-2022 ベースミント](/ja/smart-contracts/genesis/sdk/javascript#token-2022-base-mints)を参照してください。

### Bucket

トークンと資金の流れを定義するモジュラーコンポーネントです：

| タイプ | 目的 | 例 |
|-------|------|-----|
| **Inflow** | ユーザーから SOL を収集 | Launch Pool、Presale |
| **Outflow** | チーム/トレジャリーへの資金受取 | Unlocked Bucket |

### 時間条件

すべての bucket にはアクションを制御する時間ウィンドウがあります：

- **預入ウィンドウ** - ユーザーが SOL を預入できる期間
- **請求ウィンドウ** - ユーザーがトークンを請求できる期間

## プロトコル手数料 {% #protocol-fees %}

Genesis の手数料は、ローンチタイプと、ローンチが Raydium CPMMプールへグラデュエーションしたかどうかによって異なります。Launch Pool と Presale の CPMM 手数料は、ローンチでクリエイター報酬を有効にしているかどうかによっても変わります。ボンディングカーブの CPMMプールには、クリエイター報酬が常に含まれます。

{% protocol-fees program="genesis" showTitle=false /%}

2026年9月29日時点の手数料です。これらの数値は[プロトコル手数料](/protocol-fees)ページと同じソースから取得しています。

## プログラム情報

| ネットワーク | プログラム ID |
|-------------|--------------|
| Mainnet | `GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B` |
| Devnet | `GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B` |

## セキュリティ

ローンチ完了後、トークン権限を取り消して追加のトークンが発行されないことを示しましょう：

- **ミント権限** - 取り消すことで新規トークンの発行を防止
- **フリーズ権限** - 取り消すことでトークンの凍結を防止

権限管理の詳細については[はじめに](/ja/smart-contracts/genesis/getting-started)をご覧ください。

## FAQ

### Genesis とは何ですか？
Genesis は Solana 上のトークン生成イベント（TGE）のための Metaplex スマートコントラクトです。トークンの作成と配布を調整する Presale、Launch Pool、オークションのためのオンチェーンインフラを提供します。

### Genesis はどのようなローンチメカニズムに対応していますか？
Genesis は3つのメカニズムに対応しています：**Launch Pool**（価格発見を伴う比例配分）、**Presale**（固定価格）、**Uniform Price Auction**（入札ベースのクリアリング価格）。

### Genesis の利用にかかる費用はいくらですか？
Genesis は、ボンディングカーブでのスワップとグラデュエーション後の Raydium CPMM 取引にプロトコル手数料を課し、クリエイターが Launch Pool または Presale の調達資金を引き出す際にも手数料を課します。Launch Pool と Presale の CPMM 手数料は、ローンチでクリエイター報酬を有効にしているかどうかによっても変わります。現在の内訳については[プロトコル手数料](#protocol-fees)をご覧ください。

### ローンチ後にトークン権限を取り消すことはできますか？
はい。Genesis は `revokeV2` 命令を提供しており、ミントおよびフリーズ権限を恒久的に取り消すことができます。

### Launch Pool と Presale の違いは何ですか？
**Presale** は事前に固定価格が設定されます。**Launch Pool** は価格が自然に決定されます。預入額が多いほどトークンあたりの暗示価格が高くなり、全参加者への比例配分が行われます。

### 複数のローンチメカニズムを組み合わせることはできますか？
はい。Genesis は bucket システムを採用しており、複数の Inflow bucket を追加し、トレジャリーやベスティング用の Outflow bucket を設定できます。

## 用語集

| 用語 | 定義 |
|------|------|
| **Genesis Account** | トークンを作成し、すべての bucket を管理する中心的なコーディネーター |
| **Bucket** | トークン/SOL の流れを定義するモジュラーコンポーネント |
| **Inflow Bucket** | ユーザーから SOL を収集する bucket |
| **Outflow Bucket** | エンドビヘイビアを通じて資金を受け取る bucket |
| **Launch Pool** | 終了時に価格が決定される預入ベースの配布方式 |
| **Presale** | 事前に決定された価格での固定価格販売 |
| **Quote Token** | ユーザーが預入するトークン（通常は wSOL） |
| **ローンチタイプ** | ローンチの基盤メカニズム：`launchpool` または `presale`。作成後にバックエンドクランクによってオンチェーンで設定 |
| **Base Token** | ローンチされ配布されるトークン |

## 次のステップ

1. **[はじめに](/ja/smart-contracts/genesis/getting-started)** - Genesis の全体フローを理解する
2. **[JavaScript SDK](/ja/smart-contracts/genesis/sdk/javascript)** - インストールとセットアップ
3. **[Launch Pool](/ja/smart-contracts/genesis/launch-pool)** - 比例配分ローンチを構築する
4. **[Presale](/ja/smart-contracts/genesis/presale)** - 固定価格販売を構築する
