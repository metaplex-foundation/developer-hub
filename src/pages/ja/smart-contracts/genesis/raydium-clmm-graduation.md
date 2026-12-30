---
title: Raydium CLMMグラデュエーション
metaTitle: GenesisのローンチをRaydium CLMMにグラデュエーションする | Metaplex
description: Genesis JavaScript SDKを使い、GenesisのローンチにRaydium CLMMバケットを追加して集中流動性ポジションを定義し、Raydium CLMMプールへグラデュエーションさせてポジションを開く方法を解説します。
created: '12-14-2026'
updated: '12-30-2026'
keywords:
  - Raydium CLMM graduation
  - RaydiumClmmBucketV2
  - graduateToRaydiumClmmV2
  - openRaydiumClmmPositionV2
  - addRaydiumClmmBucketV2
  - concentrated liquidity
  - pool seed index
  - Genesis liquidity pool
about:
  - Raydium CLMM graduation
  - Genesis liquidity
  - Concentrated liquidity positions
proficiencyLevel: Advanced
programmingLanguage:
  - JavaScript
  - TypeScript
howToSteps:
  - Raydium CLMMのAmmConfig、空いているプールシードインデックス、ポジションプランを選ぶ
  - ファイナライズ前に RaydiumClmmBucketV2 を追加し、販売の SendQuoteTokenPercentage と SendStartPrice の終了動作をそのバケットに向ける
  - 販売の終了後に checkClmmLaunchReadiness を実行し、buildClmmGraduationPlan が返すトランザクションを送信する
  - グラデュエーション後のクランクを実行し、未使用のベーストークンをロールオーバーして、デプロイされなかったトークンをスイープする
howToTools:
  - Node.js
  - Umi framework
  - Genesis SDK
faqs:
  - q: GenesisにおけるRaydium CPMMグラデュエーションとRaydium CLMMグラデュエーションの違いは何ですか？
    a: CPMMグラデュエーションはコンスタントプロダクトプールを作成し、LPトークンをロック、バーン、または請求のポリシーのもとでGenesisに保有します。CLMMグラデュエーションは集中流動性プールを作成して最大8つの価格レンジのポジションを開き、そのポジションNFTはpositionNftOwnerウォレットに送られます。GenesisはCLMMの流動性をロックしません。
  - q: CLMMグラデュエーション後、流動性はロックされますか？
    a: いいえ。開かれた各ポジションはRaydiumのポジションNFTとしてバケットのpositionNftOwnerに送られ、そのウォレットはRaydiumを通じて流動性を引き出し、取引手数料を回収できます。流動性をロックする必要がある場合は、LPロックスケジュールまたはburnLpを設定したCPMMバケットを使用してください。
  - q: Raydium CLMMグラデュエーションにはどのくらいのコストがかかりますか？
    a: プールの作成にかかるのはアカウントのレントのみで、SPL Tokenのミントの場合は約0.064 SOLです。Raydiumのプール作成手数料はかかりません。各ポジションには、レントとポジションNFTのToken Metadata手数料として最大約0.166 SOLがかかります。deferPoolCreationCostがtrueでない限り、addRaydiumClmmBucketV2の支払者がプール作成コストを事前に負担し、buildClmmGraduationPlanは各ポジションのオープン時に不足分を補うpayerを渡します。
  - q: 他の誰かが自分のプールシードインデックスでプールを作成した場合はどうなりますか？
    a: バケットが空いているインデックスを指すまで、グラデュエーションは失敗します。checkClmmLaunchReadinessが衝突を報告し、findAvailableClmmPoolSeedIndexが空いているインデックスを見つけ、repointToSeedIndexを指定したbuildClmmGraduationPlanが同じトランザクションでバケットを修正してグラデュエーションします。修正にはGenesis authorityまたはバケットのバックエンド署名者が署名できます。
  - q: Metaplex APIを通じてローンチをRaydium CLMMにグラデュエーションできますか？
    a: create-launchエンドポイントはRaydiumClmmLPのファンドフローを受け付けますが、アカウントでCLMMローンチが有効になっていない限り403を返します。このページで説明するGenesisプログラムとJavaScript SDKのインストラクションには、そのような制限はありません。
---

Raydium CLMMバケットは、[Genesis](/ja/smart-contracts/genesis)の販売収益の一部をRaydiumの集中流動性（CLMM）プールに変換し、ローンチ価格の周辺に事前設定された最大8つの流動性ポジションを開きます。 {% .lead %}

{% callout title="構築するもの" %}
このガイドでは、ローンチ価格の周辺に3つの流動性バンドを持つ `RaydiumClmmBucketV2` をローンチに追加し、販売後にRaydium CLMMプールへグラデュエーションさせ、すべてのポジションを開き、残ったトークンをスイープします。
{% /callout %}

## 概要 {% #summary %}

`RaydiumClmmBucketV2` は販売バケットからクォートトークンと開始価格を受け取り、`graduateToRaydiumClmmV2` がその価格でRaydium CLMMプールを作成し、`openRaydiumClmmPositionV2` がペアになったトークンをバケットに事前設定された価格レンジにデプロイします。

- ポジションは販売前に、ローンチ価格を基準とした価格レンジとして定義され、それぞれがグラデュエーションしたベーストークンとクォートトークンの一定の割合を受け取ります
- グラデュエーションと各ポジションのオープンはパーミッションレスなクランクで、SDKの `buildClmmGraduationPlan` がそれらすべてを構築します
- ポジションNFTはバケットの `positionNftOwner` ウォレットに送られるため、流動性はGenesisによってロックされません
- デプロイ済みのGenesisプログラムと `@metaplex-foundation/genesis@0.44.0` におけるGenesis V2のRaydium CLMMバケットが対象です。コンスタントプロダクトプールについては[Raydium CPMMグラデュエーション](/ja/smart-contracts/genesis/raydium-cpmm-graduation)を参照してください

**ジャンプ先:** [CPMMとCLMMの比較](#raydium-clmm-compared-with-raydium-cpmm) · [ライフサイクル](#raydium-clmm-graduation-lifecycle) · [ポジション](#clmm-position-plans) · [バケットの追加](#adding-a-raydium-clmm-bucket) · [シードインデックス](#raydium-clmm-pool-seed-index) · [グラデュエーション](#graduating-and-opening-clmm-positions) · [修正](#amending-a-clmm-bucket-after-finalization) · [エラー](#common-raydium-clmm-errors) · [リファレンス](#quick-reference)

## Raydium CLMMとRaydium CPMMの比較 {% #raydium-clmm-compared-with-raydium-cpmm %}

Raydium CLMMグラデュエーションはプールの流動性を選択した価格レンジに集中させるのに対し、[Raydium CPMMグラデュエーション](/ja/smart-contracts/genesis/raydium-cpmm-graduation)は流動性をすべての価格に分散させ、LPトークンをGenesisに保有します。

| | Raydium CPMMバケット | Raydium CLMMバケット |
|---|---|---|
| バケット | `RaydiumCpmmBucketV2` | `RaydiumClmmBucketV2` |
| Raydiumプログラム | CP-Swap | CLMM（集中流動性） |
| 流動性の形状 | 価格レンジ全体 | 1〜8個のポジション。それぞれがローンチ価格の周辺の価格レンジ |
| Genesisが受け取るもの | LPトークン。バケット署名者PDAが保有 | なし。ポジションNFTは `positionNftOwner` に送られる |
| 流動性のロック | `lpLockSchedule` または `burnLp` | なし。NFTの所有者が流動性を管理する |
| 取引手数料 | Genesisの手数料インストラクションで回収 | ポジションに蓄積され、NFTの所有者がRaydiumで回収する |
| プールアドレス | Genesisが導出するPDA。先取りされない | `poolSeedIndex` を含むRaydiumのPDA。別のプールに先取りされる可能性がある |
| グラデュエーションに必要なトランザクション | 1 | 1〜3（グラデュエーション、次にポジションのオープン）。ルックアップテーブルを使ったv0 |
| `Graduate` 時刻が発火するタイミング | プール作成時 | 最後のポジションが開かれたとき |
| プール作成コスト | レント + 0.15 SOLのRaydium手数料 | レントのみ（約0.064 SOL）。加えてポジションごとに最大約0.166 SOLのレント |

資金供給はどちらも同じで、販売バケットの `SendQuoteTokenPercentage` と `SendStartPrice` の[終了動作](/ja/smart-contracts/genesis/end-behaviors)がクォートトークンとローンチ価格を届けます。

## Raydium CLMMグラデュエーションのライフサイクル {% #raydium-clmm-graduation-lifecycle %}

Raydium CLMMのローンチは、バケットの追加からプールのデプロイまで5つのステップで進み、最初のステップ以外はすべて誰でもクランクできます。

| ステップ | インストラクション | 実行者 | 結果 |
|------|-------------|-----|--------|
| 1. バケットの追加 | `addRaydiumClmmBucketV2` | Genesis authority。`finalizeV2` の前 | バケット、AmmConfig、プールシードインデックス、ポジションプランが保存され、プール作成のレントが事前に支払われる |
| 2. バケットへの資金供給 | 販売バケットでの `triggerBehaviorsV2` | 誰でも。入金期間の終了後 | クォートトークンと開始価格が届く |
| 3. グラデュエーション | `graduateToRaydiumClmmV2` | 誰でも（設定されている場合はバックエンド署名者も）。開始条件が満たされた後 | ローンチ価格でRaydium CLMMプールが作成される |
| 4. ポジションのオープン | `openRaydiumClmmPositionV2` を、ポジションごとに1回、順番に | 誰でも（設定されている場合はバックエンド署名者も） | 流動性がデプロイされ、ポジションNFTが `positionNftOwner` にミントされる。最後のオープンで `Graduate` 時刻が記録される |
| 5. フォローアップ | CLMMバケットでの `triggerBehaviorsV2` と `sweepRaydiumClmmBucketSignerV2`、依存するバケットでの `triggerConditionsV2` | 誰でも | 未使用のベーストークンがロールオーバーされ、デプロイされなかったトークンが `positionNftOwner` にスイープされ、グラデュエーションを基準とする請求が開始される |

{% callout type="warning" %}
プールでの取引は、グラデュエーションでプールが作成された時点で始まります。まだ開かれていないポジションは、価格が動いた状態で取引される可能性があります。`buildClmmGraduationPlan` が行うように、グラデュエーションを最初の2つのオープンと一緒に送信し、残りはその直後に着地させてください。8ポジションのローンチは3つのトランザクションに収まり、1つのJitoバンドルとして送信できます。
{% /callout %}

## CLMMのポジションプラン {% #clmm-position-plans %}

ポジションプランは、バケットの追加時に設定する1〜8個の価格レンジのリストで、各レンジがグラデュエーションしたベーストークンとクォートトークンの一定の割合を受け取ります。

- **レンジは相対値です。** ローンチ価格は販売が終わるまでわからないため、各ポジションはグラデュエーションティックからの下限と上限のティックオフセットを保存します。オープン時に、境界はプールのティック間隔に合わせて広げられます。
- **片側性が強制されます。** ローンチ価格より完全に上にあるレンジはベーストークンのみを保有し、完全に下にあるレンジはクォートトークンのみを保有し、ローンチ価格をまたぐレンジは両方を保有します。
- **割合の合計が一致する必要があります。** ベースの割合とクォートの割合は、それぞれちょうど10,000ベーシスポイントに合計され、資金が供給される側はそれぞれ100ベーシスポイント以上である必要があります。
- **資金の大部分がデプロイされる必要があります。** プログラムはプランをシミュレーションし、資金の価値の10%を超える量がデプロイされずに残るプランを拒否します（`ExcessivePlanResidue`）。
- **ポジションは順番に開かれ**、最後のポジションはそれまでのポジションが残した分をすべて受け取るため、ローンチ価格をまたぐ広いレンジを最後のポジションにするのが最適です。

プールは2つのミントをアドレス順に並べるため、価格より上のレンジにどちらのトークンで資金を供給するかが反転し、ティックと割合を手作業で書くと誤りやすくなります。SDKのプラン作成ヘルパーがこれを処理します。

| ヘルパー | 入力 | 使用するタイミング |
|--------|-------|-------------|
| `clmmPositionsFromValueShares` | ローンチ価格を基準としたパーセントのレンジ + レンジごとの資金の価値の割合 | デフォルト。「価値の60%を-50%から+100%の間に置く」 |
| `clmmPositionsFromWeightedBands` | パーセントのレンジ + 相対的な流動性の深さの重み | DEXのレンジUIのように、流動性の深さで考える場合 |
| `clmmPositionsFromPriceBands` | 価格の倍率 + 明示的なベースとクォートの割合 | 正確なトークン配分が必要な場合 |
| `simulateClmmDeployment` | プラン + 調達額のシナリオ | RPCなしでグラデュエーションとすべてのオープンをドライランする |

`clmmPositionsFromValueShares` は、デプロイされる価値が要求された割合にどの程度一致するかを示す `projection` とともにプランを返します。要求を満たせない場合、たとえばローンチ価格より上のレンジに価値の70%を置く場合は例外をスローします。グラデュエーションでは常に同じ価値のベーストークンとクォートトークンをペアにするため、片側に置けるのは最大で価値の半分です。

## Raydium CLMMバケットの追加 {% #adding-a-raydium-clmm-bucket %}

`addRaydiumClmmBucketV2` は `finalizeV2` の前にCLMMバケットを作成し、その割り当て、グラデュエーション開始、AmmConfig、プールシードインデックス、ポジションプラン、終了動作を確定します。

{% code-tabs-imported from="genesis/add_raydium_clmm_bucket_v2" frameworks="umi" filename="addRaydiumClmmBucketV2" /%}

### Raydium CLMMバケットの引数 {% #raydium-clmm-bucket-arguments %}

| 引数 | 必須 | 説明 |
|----------|----------|-------------|
| `ammConfig` | はい | Raydium CLMMのAmmConfigアカウント。プールの手数料ティアとティック間隔を決める。ティック間隔は追加時に読み取られて保存される。Raydiumは `api-v3.raydium.io/main/clmm-config`（devnetでは `api-v3-devnet.raydium.io`）で一覧を公開している |
| `baseTokenAllocation` | はい | グラデュエーションでペアにできるベーストークンの最大量。[CPMMバケット](/ja/smart-contracts/genesis/raydium-cpmm-graduation#raydium-bucket-arguments)と同様に、販売の割り当て × ここに送る収益の割合に合わせる |
| `startCondition` | はい | グラデュエーションを実行できる最も早い時刻。`TimeAbsolute`、`TimeRelative`、または `Always`。[条件](/ja/smart-contracts/genesis/conditions)を参照 |
| `positionNftOwner` | はい | すべてのポジションNFTとスイープされた残りを受け取るウォレット。デプロイされた流動性を管理する |
| `positionCount`、`positions` | はい | ポジションプラン。`buildClmmPositionPlan` の出力を渡す。この関数はプランを8エントリにパディングする |
| `poolSeedIndex` | いいえ | Raydiumプールアドレスのシードインデックス。`1` から `65534`。デフォルトは `1`。`findAvailableClmmPoolSeedIndex` で空いているインデックスを選ぶ |
| `quoteMint` | いいえ | クォートトークンのミント。デフォルトはラップドSOL |
| `bucketIndex` | いいえ | PDAシード `["raydium_clmm_v2", genesisAccount, bucketIndex]` のインデックス。デフォルトは `0` |
| `collectFeeOn` | いいえ | プールが取引手数料を徴収するトークン。`CollectFeeOn.Input`（デフォルト。各スワップの入力トークン）、`Base`、または `Quote` |
| `dynamicFeeConfig` | いいえ | Raydiumの `DynamicFeeConfig` アカウント。渡した場合、プールはRaydiumの動的手数料を有効にして作成される |
| `backendSigner` | いいえ | グラデュエーションと各ポジションのオープンに必要な追加の共同署名者。ファイナライズ後にプールシードインデックスを再設定することもできる |
| `postponableStart` | いいえ | Genesis authorityが `postponeStartRaydiumClmmBucketV2` でグラデュエーションを遅らせられるようにする。ルールは[CPMMの延期](/ja/smart-contracts/genesis/raydium-cpmm-graduation#postponing-graduation)と同じ |
| `deferPoolCreationCost` | いいえ | `false`（デフォルト）はこの支払者からプール作成のレントを事前に支払い、`true` はグラデュエーション時に渡す `payer` に負担させる |
| `endBehaviors` | いいえ | 通常は、未使用のベーストークン用の `BaseTokenRollover` と、販売が失敗した場合の `ReallocateBaseTokensOnFailure`。どちらも[Unlockedバケット](/ja/smart-contracts/genesis/unlocked-bucket)に送る |

{% callout type="note" %}
`addRaydiumClmmBucketV2` と `updateRaydiumClmmBucketV2` では、コンピュートユニットの上限を約400,000に引き上げてください。プログラムはポジションプランを保存する前にシミュレーションします。
{% /callout %}

バケットを追加した後、[販売からのRaydiumバケットへの資金供給](/ja/smart-contracts/genesis/raydium-cpmm-graduation#funding-the-raydium-bucket-from-the-sale)とまったく同じように、販売バケットの `SendQuoteTokenPercentage` と `SendStartPrice` の終了動作をそのバケットに向けます。ローンチ価格はCPMMと同じ方法で設定されます。[Raydiumプールの開始価格](/ja/smart-contracts/genesis/raydium-cpmm-graduation#raydium-pool-starting-price)を参照してください。

`finalizeV2` までは、Genesis authorityは `updateRaydiumClmmBucketV2` でこれらの設定を変更できます。プランは古いティック間隔に対して検証されているため、`ammConfig` を変更する場合は新しいポジションプランが必要です。

## Raydium CLMMのプールシードインデックス {% #raydium-clmm-pool-seed-index %}

プールシードインデックスは、RaydiumがCLMMプールアドレスに組み込む番号で、これにより同じミントペアとAmmConfigに対して複数のプールが存在できます。

Genesisは、パーミッションレスなRaydiumの `CreateCustomizablePoolV2` でプールを作成します。バケットのシードインデックスを知っている人は誰でも、先にそのアドレスでプールを作成でき、その場合グラデュエーションは自身が作成していないプールを採用せずに失敗します。バケットはインデックスを保存しており、グラデュエーションまでは変更できます。

1. バケットの追加時に、`findAvailableClmmPoolSeedIndex` で空いているインデックスを選びます。この関数はランダムなインデックスから探索を始めるため、衝突は起こりにくくなります。
2. グラデュエーションの前に、`checkClmmLaunchReadiness` が `pool-seed-index` チェックで先取りされたインデックスを報告します。
3. `buildClmmGraduationPlan(umi, ctx, { repointToSeedIndex })` で復旧します。この関数は `updateRaydiumClmmBucketV2PostFinalize` をグラデュエーションのトランザクションに含めるため、新しいインデックスはプールが存在するまでオンチェーンで見えません。

lamportsを受け取っただけのアドレスは先取りされたとは見なされず、Raydiumプールが作成されたアドレスのみが該当します。

## グラデュエーションとCLMMポジションのオープン {% #graduating-and-opening-clmm-positions %}

SDKは、バケットのオンチェーンの状態から、グラデュエーションと各ポジションのオープンを順序付きのトランザクションのリストとして構築します。

{% code-tabs-imported from="genesis/graduate_to_raydium_clmm_v2" frameworks="umi" filename="graduateToRaydiumClmmV2" /%}

このサンプルでは4つのSDKヘルパーを使用します。

| ヘルパー | 処理内容 |
|--------|--------------|
| `checkClmmLaunchReadiness` | `error` と `warning` のチェックを返すRPCの事前確認。`amm-config`、`pool-seed-index`、`start-price`、`quote-funding`、`graduation-amounts`、`deployment-simulation`、`base-rollover`、`graduation-rent` |
| `fetchClmmGraduationContext` | バケットを取得し、チェーンの状態からミント、プールのアカウント、バケット署名者のアカウントを導出する |
| `buildClmmGraduationPlan` | `transactions` を返す。グラデュエーション + 最初の2つのオープン、その後はトランザクションごとに最大3つのオープン。それぞれにコンピュートユニットの上限と新しいポジションNFTミントの署名者が付く |
| `buildClmmPostGraduationCrank` | CLMMバケットでの `triggerBehaviorsV2`（ベーストークンのロールオーバー）と `sweepRaydiumClmmBucketSignerV2` |

### グラデュエーションのトランザクションサイズとルックアップテーブル {% #graduation-transaction-size-and-lookup-tables %}

グラデュエーションのトランザクションはレガシートランザクションに収まらないため、[アドレスルックアップテーブル](/ja/dev-tools/umi/toolbox/address-lookup-table)を使ったv0トランザクションとして送信する必要があります。Solanaの64エントリのインストラクショントレースの制限により、1つのトランザクションに収まるのはグラデュエーションと2つのオープンまでで、オープンのみのトランザクションには3つ収まります。SDKは供給された量からグラデュエーションティックを予測するため、すべてのアカウントはグラデュエーションが着地する前に導出できます。

### グラデュエーションとポジションのオープンによるオンチェーンの変化 {% #what-graduation-and-position-opens-change-onchain %}

グラデュエーションとオープンは、2つの段階でCLMMバケットを更新します。

- `graduateToRaydiumClmmV2` は、ペアになるベーストークンを既にクォートトークンを保有しているバケット署名者に移動し、ローンチ価格でプールを作成し、`poolState`、`graduationTick`、`graduatedBaseTokenAmount`、`graduatedQuoteTokenAmount` を記録します。
- 各 `openRaydiumClmmPositionV2` は次のポジションを順番に開き、そのポジションNFTを `positionNftOwner` にミントし、`positionsOpened` をインクリメントします。予算で流動性がゼロになるポジションはスキップされますが、カウントはされます。
- 最後のオープンで `graduateCondition` がトリガーされ、[`TimeRelative` 条件](/ja/smart-contracts/genesis/conditions#opening-claims-at-raydium-graduation)で `BucketTimes.Graduate` を使用できるようになります。その後、依存するバケットで `triggerConditionsV2` を実行してください。

### CLMMバケットのグラデュエーション後のクランク {% #post-graduation-crank-for-clmm-buckets %}

最後のポジションが開かれた後、2つのパーミッションレスなインストラクションで後処理を行います。CLMMバケットでの `triggerBehaviorsV2` はその `BaseTokenRollover` を実行し、グラデュエーションでペアにならなかったベーストークンの割り当てを移動します。`sweepRaydiumClmmBucketSignerV2` は、Raydiumが受け取らなかったトークン（主に端数やティックの位置合わせによる残り）をバケット署名者から `positionNftOwner` ウォレットに送ります。どちらも、すべてのポジションが開かれるまでは `InvalidBucketState` で失敗します。

## ファイナライズ後のCLMMバケットの修正 {% #amending-a-clmm-bucket-after-finalization %}

`updateRaydiumClmmBucketV2PostFinalize` を使うと、Genesis authorityは販売の実行中、グラデュエーションまでの間、プールのデプロイ方法を変更できます。

| フィールド | Genesis authority | バックエンド署名者 |
|-------|-------------------|----------------|
| `poolSeedIndex` | はい | はい |
| `positions`（新しいプラン。追加時と同じ検証） | はい | いいえ（`BackendSignerSeedIndexOnly`） |
| `collectFeeOn` | はい | いいえ |
| `dynamicFeeConfigAction`（`0` 維持、`1` 無効化、`2` 渡したアカウントに設定） | はい | いいえ |

割り当て、開始条件、資金供給、AmmConfig、`positionNftOwner` はファイナライズ後に変更できません。開始条件が満たされると、修正の前にパーミッションレスなグラデュエーションが着地する可能性があります。修正をグラデュエーションとまとめて送信するか、バックエンド署名者を設定して自分のバックエンドのみがグラデュエーションできるようにしてください。

## SDKヘルパーを使わずにCLMMインストラクションを構築する {% #building-clmm-instructions-without-the-sdk-helpers %}

CLMMインストラクションを自分で構築する場合や、`0.43.5` より古いSDKを使用する場合は、アカウントリストに2つの変更が必要です。

- プールはパーミッションレスな `CreateCustomizablePoolV2` で作成されるため、`graduateToRaydiumClmmV2` はRaydiumの `permission` アカウントを受け取らなくなりました。`raydiumSigner` 以降のアカウントは1つずつ前に移動し、`deriveRaydiumClmmPoolAccounts` は `permission` を返さなくなり、`checkClmmLaunchReadiness` には `permission-account` チェックがなくなりました。
- `openRaydiumClmmPositionV2` には、`deriveRaydiumClmmPositionAccounts` が返すプールの `TickArrayBitmapExtension` アカウント（`tickArrayBitmapExtension`）が必要です。誤ったアドレスを渡すと `InvalidTickArrayBitmapExtension` で失敗します。

更新インストラクションは、`collectFeeOn` をオプションの `u8`（`null` は保存済みの値を維持）として、`dynamicFeeConfigAction` を1バイトとしてエンコードします。`dynamicFeeConfig` アカウントはアクションが `2` の場合にのみ渡してください。SDKの `DYNAMIC_FEE_ACTION_*` 定数を使用してください。

## よくあるRaydium CLMMのエラー {% #common-raydium-clmm-errors %}

Raydium CLMMのエラーは、無効なポジションプラン、早すぎるか先取りされたプールアドレスでのグラデュエーション、または誤った署名者による修正を示します。

| エラー | 原因 | 解決策 |
|-------|-------|------------|
| `InvalidPositionShareBps` | 割合の合計が10,000 bpsにならない、レンジに誤ったトークンで資金が供給されている、または資金が供給される側が100 bps未満 | `clmmPositionsFromValueShares` でプランを作成する |
| `ExcessivePlanResidue` | プランが資金の10%を超える量をデプロイせずに残す | 各レンジの資金供給をその形状に合わせる。割合はSDKヘルパーに導出させる |
| `InvalidTickRange`、`InvalidPositionCount` | 下限が上限より小さくない、またはプランのポジション数が0か8を超える | プランを修正する |
| `InvalidPoolSeedIndex` | シードインデックスが `0` | `1` から `65534` のインデックスを使用する |
| `GraduationNotStarted` | `startCondition` が満たされていない | 待つ。`TimeRelative` の開始条件の場合は先に `triggerConditionsV2` を実行する |
| `InvalidAmount` | クォートトークンまたは開始価格がまだない、またはペアになるベーストークン量が `baseTokenAllocation` を超えている | 先に販売バケットで `triggerBehaviorsV2` を実行する。割り当て不足は `finalizeV2` の後には修正できない |
| プール作成時にグラデュエーションが失敗する | シードインデックスに別のプールが存在する | `repointToSeedIndex` で再設定する（[プールシードインデックス](#raydium-clmm-pool-seed-index)を参照） |
| `PoolNotGraduated` | グラデュエーションの前にポジションのオープンが送信された | グラデュエーションを先に、または同じトランザクションで送信する |
| `AllPositionsOpened` | すべてのポジションが既に開かれている | グラデュエーション後のクランクに進む |
| `InvalidBucketState` | すべてのポジションが開かれる前にロールオーバーまたはスイープが送信された | 先に残りのポジションを開く |
| `BucketAlreadyGraduated` | プールの作成後に更新または修正が行われた | デプロイはもう変更できない |
| `BackendSignerSeedIndexOnly` | バックエンド署名者がシードインデックス以外を修正しようとした | Genesis authorityで署名する |
| `MissingBackendSigner` | バケットにバックエンド署名者が設定されているが、署名していない | `buildClmmGraduationPlan` に `backendSigner` を渡す |
| `InvalidTickArrayBitmapExtension` | ポジションのオープンで `tickArrayBitmapExtension` が誤っている、または欠落している | `deriveRaydiumClmmPositionAccounts` で導出するか、SDKをアップグレードする |
| `InvalidCollectFeeOn`、`InvalidDynamicFeeConfig` | 手数料設定が範囲外、または `dynamicFeeConfig` アカウントがアクションと一致しない | `CollectFeeOn` と `DYNAMIC_FEE_ACTION_*` 定数を使用する |

## クイックリファレンス {% #quick-reference %}

| 項目 | 値 |
|------|-------|
| Genesisプログラム | `GNS1S5J5AspKXgpjz6SvKL66kPaKWAhaGRhCqPRxii2B` |
| Raydium CLMM（mainnet） | `CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK` |
| Raydium CLMM（devnet） | `DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH` |
| バケットのPDAシード | `"raydium_clmm_v2"`、Genesisアカウント、`bucketIndex`（`u8`） |
| プールのPDAシード | `"pool"`、AmmConfig、token 0のミント、token 1のミント、`poolSeedIndex`（`u16`、リトルエンディアン）（Raydium CLMMプログラム） |
| バケットあたりのポジション数 | 1〜8 |
| プール作成コスト | SPL Tokenのミントの場合、レント約0.064 SOL（`clmmGraduationRentLamports`）。Raydiumの手数料なし |
| ポジションのオープンコスト | 最大約0.166 SOL（`clmmPositionRentWorstCase`） |
| トランザクション | グラデュエーション + 2つのオープン、その後は各3つのオープン。アドレスルックアップテーブルを使ったv0 |
| JS SDK | `@metaplex-foundation/genesis@0.44.0` |
| 最終検証日 | 2026-12-14 |

## 注意事項 {% #notes %}

- グラデュエーション、ポジションのオープン、ベーストークンのロールオーバー、スイープはパーミッションレスです。バックエンド署名者が設定されている場合は、グラデュエーションと各ポジションのオープンに共同署名する必要がありますが、ロールオーバーとスイープには不要です。キーパーまたはバックエンドから実行してください。自動的には何も実行されません。
- GenesisはCLMMの流動性をロックしません。`positionNftOwner` ウォレットはRaydiumを通じて流動性を引き出し、取引手数料を回収できます。GenesisにはCLMMの手数料回収インストラクションはありません。
- Raydium側のプール作成はパーミッションレスであるため、プールシードインデックスは先取りされる可能性があります。グラデュエーションの前に `checkClmmLaunchReadiness` で確認してください。
- devnetでは、`checkClmmLaunchReadiness`、`fetchClmmGraduationContext`、`findAvailableClmmPoolSeedIndex`、`deriveRaydiumClmmPoolAccounts` に `{ env: 'devnet' }` を渡し、devnetのAmmConfigを使用してください。
- `RaydiumClmmLP` のファンドフローを指定して[Metaplex API](/ja/api/create-launch)で作成したローンチは、アカウントでCLMMが有効になっていない限り `403` を返します。このページで説明するプログラムとSDKによる方法には、そのような制限はありません。
- このページのサンプルは `@metaplex-foundation/genesis@0.44.0` に対して型チェック済みで、サンプルのポジションプランはSDKのプランシミュレーションで検証済みです。JavaScript SDKのリファレンスについては[Genesis JavaScript SDK](/ja/smart-contracts/genesis/sdk/javascript)を参照してください。Metaplex Foundationが管理しています。
- プログラムは CLMM グラデュエーションで Token-2022 のベースミントを受け付けます。ポジション NFT は従来の SPL Token プログラムのままです。SDK 0.44.0 のヘルパー `fetchClmmGraduationContext`、`buildClmmGraduationPlan`、`buildClmmPostGraduationCrank` は従来の SPL Token のアカウントを導出するため、Token-2022 のベースミントでは動作しません。インストラクションを自分で構築する場合は、`graduateToRaydiumClmmV2`、`openRaydiumClmmPositionV2`、`triggerBehaviorsV2`、`sweepRaydiumClmmBucketSignerV2` に `baseTokenProgram` を渡し、次のアカウントを Token-2022 プログラムで導出してください。`genesisBaseTokenAccount`（グラデュエーション）、`bucketSignerBaseTokenAccount`（グラデュエーション、ポジションのオープン、スイープ）、`positionNftOwnerBaseTokenAccount`（スイープ）。動作するサンプルはなく、この方法は実行して確認していません。[SDK ヘルパーを使わずに CLMM 命令を組み立てる](#building-clmm-instructions-without-the-sdk-helpers)で説明しているのはアカウントリストの別の 2 つの変更で、Token-2022 は扱っていません。[Token-2022 ベースミント](/smart-contracts/genesis/sdk/javascript#token-2022-base-mints)を参照してください。

## FAQ

### GenesisにおけるRaydium CPMMグラデュエーションとRaydium CLMMグラデュエーションの違いは何ですか？

CPMMグラデュエーションはコンスタントプロダクトプールを作成し、LPトークンをロック、バーン、または請求のポリシーのもとでGenesisに保有します。CLMMグラデュエーションは集中流動性プールを作成して最大8つの価格レンジのポジションを開き、そのポジションNFTは `positionNftOwner` ウォレットに送られます。GenesisはCLMMの流動性をロックしません。

### CLMMグラデュエーション後、流動性はロックされますか？

いいえ。開かれた各ポジションはRaydiumのポジションNFTとしてバケットの `positionNftOwner` に送られ、そのウォレットはRaydiumを通じて流動性を引き出し、取引手数料を回収できます。流動性をロックする必要がある場合は、LPロックスケジュールまたは `burnLp` を設定した[CPMMバケット](/ja/smart-contracts/genesis/raydium-cpmm-graduation)を使用してください。

### Raydium CLMMグラデュエーションにはどのくらいのコストがかかりますか？

プールの作成にかかるのはアカウントのレントのみで、SPL Tokenのミントの場合は約0.064 SOLです。Raydiumのプール作成手数料はかかりません。各ポジションには、レントとポジションNFTのToken Metadata手数料として最大約0.166 SOLがかかります。`deferPoolCreationCost` が `true` でない限り、`addRaydiumClmmBucketV2` の支払者がプール作成コストを事前に負担し、`buildClmmGraduationPlan` は各ポジションのオープン時に不足分を補う `payer` を渡します。

### 他の誰かが自分のプールシードインデックスでプールを作成した場合はどうなりますか？

バケットが空いているインデックスを指すまで、グラデュエーションは失敗します。`checkClmmLaunchReadiness` が衝突を報告し、`findAvailableClmmPoolSeedIndex` が空いているインデックスを見つけ、`repointToSeedIndex` を指定した `buildClmmGraduationPlan` が同じトランザクションでバケットを修正してグラデュエーションします。修正にはGenesis authorityまたはバケットのバックエンド署名者が署名できます。

### Metaplex APIを通じてローンチをRaydium CLMMにグラデュエーションできますか？

[create-launchエンドポイント](/ja/api/create-launch)は `RaydiumClmmLP` のファンドフローを受け付けますが、アカウントでCLMMローンチが有効になっていない限り `403` を返します。このページで説明するGenesisプログラムとJavaScript SDKのインストラクションには、そのような制限はありません。
