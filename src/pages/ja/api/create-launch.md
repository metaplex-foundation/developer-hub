---
title: ローンチ作成
metaTitle: Metaplex API - ローンチ作成 | REST API | Metaplex
description: 新しい Genesis トークンローンチのためのオンチェーントランザクションを構築します。署名・送信可能な未署名トランザクションを返します。
method: POST
created: '02-19-2026'
updated: '12-28-2026'
keywords:
  - Genesis API
  - create launch
  - token launch
  - launch transactions
about:
  - API endpoint
  - Launch creation
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

新しい Genesis トークンローンチのためのオンチェーントランザクションを構築します。[ローンチ登録](/ja/api/register)を呼び出す前に、署名して送信する必要がある未署名トランザクションを返します。 {% .lead %}

{% callout type="warning" title="SDK の使用を推奨" %}
ほとんどのインテグレーターには、SDK の [`createAndRegisterLaunch`](/ja/smart-contracts/genesis/sdk/api-client) の使用を推奨します。この関数はトランザクションの作成、署名、送信、ローンチの登録を1回の呼び出しで処理します。このエンドポイントは、SDK を使用せずに直接 HTTP アクセスが必要な場合にのみ使用してください。
{% /callout %}

{% callout type="note" %}
Genesis プログラムの全機能セットは [metaplex.com](https://www.metaplex.com) ではまだサポートされていないため、Create API（または SDK）を使用してプログラムでローンチを構築することを推奨します。API を通じて作成されたメインネットのローンチは、[登録](/ja/api/register)後に metaplex.com に表示されます。
{% /callout %}

## エンドポイント

```
POST /v1/launches/create
```

## リクエストボディ

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `wallet` | `string` | はい | 作成者のウォレット公開鍵。すべてゼロのアドレス（`11111111111111111111111111111111`）は指定できません |
| `launch` | `object` | はい | ローンチの完全な設定（下記参照） |
| `transactionVersion` | `number` | いいえ | `0`（デフォルト）はバージョン0のトランザクションを構築します。`1` は[Solana V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を構築します。V1は最大4,096バイトを格納でき、Address Lookup Tablesは使用できないため、リクエストが返すトランザクション数が少なくなる場合があります。Umi 1.6以降はV1トランザクションの読み取りと署名ができ、`@solana/web3.js` 1.99以降の1.xリリースが必要です。これらの`@solana/web3.js`リリースは単体でも読み取りはできますが署名はできず、それより前のリリースは読み取りもできません。V1を指定する前に、署名するウォレットがV1に対応しているか確認してください。`solana-mainnet`と`solana-devnet`で利用できます。 |

リクエストボディは `includeBackendSigner`、`derivedSignerPublicKey`、`nonce`、`buildAllTxs` も受け付けます。これらは [metaplex.com](https://www.metaplex.com) 自身の署名フローで使用されるものです。API を直接呼び出す場合は指定しないでください。`nonce` がサインイン済みセッションのものである場合、API はそれをそのユーザーに紐付けて記録します。その後、[ローンチ登録](/ja/api/register#launches-created-from-a-signed-in-session)はそのユーザーのセッションからのみ、そのユーザーのウォレットのいずれかを `creatorWallet` として指定した場合にだけローンチを受け付けます。

### ローンチ設定

`launch` オブジェクトはトークンとローンチのセットアップ全体を記述します：

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `name` | `string` | はい | トークン名、1〜32文字 |
| `symbol` | `string` | はい | トークンシンボル、1〜10文字 |
| `image` | `string` | はい | トークン画像 URL（任意のホスト） |
| `description` | `string` | いいえ | トークンの説明、最大250文字 |
| `decimals` | `number` | いいえ | トークンのデシマル、1〜9（デフォルトは6）。新規トークンの `launchpool` は6である必要があり、既存トークンはオンチェーンのミントと一致する必要があります |
| `supply` | `number` | いいえ | トークンの総供給量（デフォルトは1,000,000,000） |
| `network` | `string` | いいえ | `'solana-mainnet'`（デフォルト）または `'solana-devnet'` |
| `quoteMint` | `string` | いいえ | クォートトークンのミントアドレス（デフォルトはラップド SOL） |
| `type` | `string` | はい | ローンチタイプ（[ローンチタイプ](#launch-types)を参照） |
| `finalize` | `boolean` | いいえ | ローンチをファイナライズするかどうか（デフォルトは `true`） |
| `allocations` | `array` | はい | アロケーション設定の配列 |
| `externalLinks` | `object` | いいえ | ウェブサイト、Twitter、Telegram のリンク |
| `publicKey` | `string` | はい | 作成者のウォレット公開鍵（トップレベルの `wallet` フィールドと一致する必要があります） |
| `useExistingToken` | `boolean` | いいえ | 新しいトークンをミントする代わりに既存の SPL トークンをローンチします（[既存トークン](#existing-tokens)を参照） |
| `mintAddress` | `string` | いいえ | 既存トークンのミント。`useExistingToken` が `true` の場合は必須 |
| `isMutable` | `boolean` | いいえ | トークンのメタデータを変更可能なままにするかどうか（デフォルトは `true`） |

新規トークンの場合、アロケーションの供給量の合計は `supply` と正確に一致する必要があります。デフォルトの 1,000,000,000 以外の `supply` を持つ新規トークンは、アカウントでカスタム供給量が有効になっていない限り `403` を返します。

### ローンチタイプ {% #launch-types %}

| `type` | 説明 |
|--------|-------------|
| `launchpool` | 比例配分プール。アロケーション（順序どおり）：`launchpoolV2`、`unlockedV2`、その後に任意の数の `claimScheduleV2` |
| `presale` | 固定価格プレセール。アロケーション（順序どおり）：`presaleV2`、`unlockedV2`、その後に任意の数の `claimScheduleV2`。未販売のトークンと、卒業時に Raydium プールで使われなかったトークンは `unlockedV2` アロケーションに繰り入れられ、そのアロケーションと一緒に請求されます |
| `bondingCurve` | ボンディングカーブによるローンチ。アロケーション：`bondingCurveV2`。供給量 1,000,000,000、デシマル6、SOL クォートに固定されます |

スキーマには `auction` と `custom` も定義されています。`auction` は未実装のプレースホルダーで、`custom` はパブリック API で `400` として拒否されます。

### ローンチプールとプレセールのアロケーション規則 {% #launch-pool-and-presale-allocation-rules %}

`launchpool` または `presale` ローンチのアロケーションは、固定の順序で指定します。先頭が販売、2番目がちょうど1つの `unlockedV2`、その後に最大15個の `claimScheduleV2` ロックが続きます。これらの規則に違反するリクエストは、`allocations` のエラーとともに `400` を返します：

| 規則 | 詳細 |
|------|------|
| 順序 | `allocations[0]` は販売（`launchpoolV2` または `presaleV2`）、`allocations[1]` は `unlockedV2`、それ以降のエントリはすべて `claimScheduleV2` です |
| ロック解除済みアロケーションは1つ | 2つ目の `unlockedV2`、またはロックの後ろに置かれた `unlockedV2` は拒否されます。`supply` が `0` の場合でも必須です |
| ロック解除済みアロケーションの名前 | `unlockedV2` の名前は `Unlocked Tokens` です。`name` を未設定にするとこの名前になります。それ以外の値は拒否されます。以前のペイロードが使っていた `Creator Allocation` も同様です |
| ロック数の上限 | `claimScheduleV2` アロケーションは最大15個で、合計は最大17個です |

`@metaplex-foundation/genesis` 0.43.5 以前で作成した Launch Pool のペイロードは、次の2つの場合に拒否されます。ロックがあるローンチでは、ロック解除済みアロケーションをロックの後ろに置くため。ロック解除済みアロケーションに割り当てる供給量が残らない場合は、そのアロケーションを省くためです。0.41.0 までのリリースで作成したペイロードは、名前が `Creator Allocation` であるためにも拒否されます。0.43.6 以降にアップグレードするか、上記の順序と `Unlocked Tokens` という名前でペイロードを作成してください。

### 失敗したセールはベーストークンを Unlocked Tokens に返却する {% #failed-sales-return-base-tokens-to-unlocked-tokens %}

Launch Pool またはプレセールが卒業の最小値（`minimumQuoteTokenThreshold`）に届かずに終了すると、ベーストークンは `Unlocked Tokens` アロケーションの受取先に返却されます。入金期間が最小値を下回って終了すると、API の終了ジョブは後続のバケットを失敗としてマークし、販売、Raydium 流動性バケット、およびすべての `claimScheduleV2` ロックのベーストークンを `Unlocked Tokens` アロケーションに移し、そのアロケーションの受取先に請求します。Genesis プログラムのリリース 0.42.0 以降は、セールが失敗する前にキャンセルされたロックも、キャンセル前にベスト済みだった分を含めて対象になります。それ以前のリリースでは、失敗処理はすでに終了したロックをスキップし、そのロックに残っているものはロックに残ります。卒業は行われません。入金者は、オンチェーンで `refundLaunchPoolV2` または `refundPresaleV2` を使ってクォートトークンを取り戻します（[ソフトキャップと最小 Quote Token しきい値の併用](/ja/smart-contracts/genesis/launch-pool#soft-cap-and-minimum-quote-token-threshold-together)を参照）。

### アロケーションタイプ {% #allocation-types %}

`allocations` 配列の各アロケーションには `type` フィールド、`name`、`supply`、および同じタイプ名をキーとする設定オブジェクトがあります：

- **`launchpoolV2`** — 比例配分プール
- **`presaleV2`** — 固定価格プレセール
- **`bondingCurveV2`** — ボンディングカーブによる販売
- **`unlockedV2`** — 受取先へのロック解除済みトークン
- **`claimScheduleV2`** — ベスティングスケジュールに従って受取先にリリースされるトークン（クリフは任意）

Raydium の流動性は独立したアロケーションではなく、販売アロケーションのファンドフローとして設定します。`RaydiumLP` フローは Raydium CPMM プールを作成し、`RaydiumClmmLP` フローは Raydium CLMM（集中流動性）ポジションを作成します。CLMM ローンチは、アカウントで有効になっていない限り `403` を返します。

{% callout type="warning" title="Streamflow アロケーションは廃止されました" %}
以前の `lockedV2`（Streamflow）アロケーションタイプは受け付けられなくなりました。ロックおよびベスティングのアロケーションには `claimScheduleV2` を使用してください。
{% /callout %}

### ボンディングカーブの LP バーン {% #bonding-curve-lp-burn %}

`bondingCurve` ローンチは、卒業時にデフォルトで Raydium LP トークンをバーン（焼却）します。`bondingCurveV2` アロケーションの `RaydiumLP` ファンドフローは、任意の `burnLp` ブール値を受け付けます：

| `burnLp` | 卒業時の動作 |
|----------|-------------------------|
| `true`（デフォルト） | LP トークンの全量がバーンされるため、流動性は二度と引き出せません |
| `false` | LP トークンは永久にロックされます。フローの `lpLockSchedule` は開きません |

LP のバーンはクリエイター手数料に影響しません。フローの `creatorFee` は LP トークンからではなく、Raydium のプール作成者手数料から支払われます。`burnLp` が適用されるのはボンディングカーブのローンチのみです。`launchpool` と `presale` の `RaydiumLP` フローはこれを受け付けず、フィールドを破棄します。

`burnLp: false` で作成されたボンディングカーブ、またはバーンがデフォルトになる前に作成されたボンディングカーブは、[ロックされた LP トークン](/ja/smart-contracts/genesis/locked-lp-tokens)の説明のとおり LP を保持します。

### Launch Pool とプレセールのクリエイター報酬 {% #creator-rewards-on-launch-pool-and-presale %}

Launch Pool またはプレセールが卒業する Raydium CPMM プールのクリエイター報酬は、デフォルトでオフです。`creatorFee` のない `RaydiumLP` ファンドフロー、または `creatorFee: { enabled: false }` を指定したフローは、LP 手数料のクリエイター分がない標準の CPMM プールを作成します。`creatorFee: { enabled: true, wallet }` を設定すると、アカウントでクリエイター報酬が有効になっていない限り `403` を返します：

```json
{
  "success": false,
  "error": "Creator rewards on launch pool and presale graduation pools are not enabled for this account. Set creatorFee to { enabled: false }."
}
```

ボンディングカーブのローンチは影響を受けません。`bondingCurveV2.creatorFee` と、その `RaydiumLP` フローの `creatorFee` は常に `{ enabled: true, wallet }` で、両方に同じ `wallet` が入ります。手数料の蓄積については[クリエイター手数料](/ja/smart-contracts/genesis/creator-fees)を参照してください。

### クレームスケジュールの開始条件とクリフ条件 {% #claim-schedule-start-and-cliff-conditions %}

`claimScheduleV2` アロケーションでは、`startCondition` が線形ベスティングの開始時点を、`cliff.condition` が有効なクリフのアンロック時点を決めます。どちらも、固定日時を表す `TimeAbsolute` 条件か、ローンチの卒業後の時点を表す `TimeRelativeToUnknownAddress` 条件を受け付けます。

卒業とは、ローンチが Raydium の流動性を用意する時点です。CPMM ローンチではプールが作成された時点、CLMM ローンチでは最後のポジションが開かれた時点です。ローンチの Raydium バケットは、この時点を `Graduate` 時刻として記録します。metaplex.com アプリでは、この時点を TGE と表示します。クレームは常に卒業時に開始されるため、`claimStartCondition` に必要なのは `type` だけです：`{ "type": "TimeRelativeToUnknownAddress" }`。

SDK の入力 [`claimScheduleAllocations`](/ja/smart-contracts/genesis/sdk/api-client#claimscheduleallocationベスティングロック) は、`@metaplex-foundation/genesis` 0.44.0 時点では `TimeAbsolute` 条件のみを構築します。`TimeRelativeToUnknownAddress` の開始条件またはクリフ条件を使う場合は、`launch` オブジェクトをこのエンドポイントと[ローンチ登録](/ja/api/register)に直接送信してください。

`TimeAbsolute` 条件は固定日時を指定します：

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `type` | `string` | はい | `'TimeAbsolute'` |
| `timestamp` | `string` | はい | `Z` で終わる UTC の ISO 8601 日時（例：`'2027-01-01T00:00:00Z'`）。`+00:00` のようなオフセットは `400` で拒否されます |

`TimeRelativeToUnknownAddress` 条件は、卒業から `timeOffset` 秒後の時点を指定します：

| フィールド | 型 | 必須 | 説明 |
|-------|------|----------|-------------|
| `type` | `string` | はい | `'TimeRelativeToUnknownAddress'` |
| `timeOffset` | `number` | はい | 卒業からの秒数（整数、`0` 以上） |
| `bucketType` | `string` | いいえ | `'raydiumV2'`。デフォルトかつ唯一受け付けられる値です。CPMM プールでも CLMM ポジションでも、ローンチの Raydium バケットを指します |
| `bucketIndex` | `number` | いいえ | `0`。デフォルトかつ唯一受け付けられる値です |
| `bucketTime` | `string` | いいえ | `'Graduate'`。デフォルトかつ唯一受け付けられる値です |

`cliff.enabled` が `true` の場合、`cliff.condition` は `startCondition` と同じ `type` を使う必要があります。`TimeRelativeToUnknownAddress` のクリフは、同じ `timeOffset` も使う必要があります。それ以外の組み合わせは `400` を返し、`details` にメッセージ `Cliff must use the same start as the schedule` が含まれます。

`timeOffset` には、卒業から、クリフ分がアンロックされ線形ベスティングが始まる時点までの秒数を設定します。クリフのあるスケジュールでは、この秒数にクリフ期間が含まれます。線形ベスティングの長さである `durationSeconds` は、その時点から数えます。

以下のアロケーションでは、30 日の遅延と 90 日のクリフを合わせて 10,368,000 秒（120 日）の `timeOffset` を一つにまとめ、両方の条件に同じ値を設定しています。30 日目には何もアンロックされません。120 日が経過すると、トークンの 10% がアンロックされ、残りの 90% は 365 回の日次ステップでベストします：

```json
{
  "type": "claimScheduleV2",
  "name": "Team",
  "supply": 100000000,
  "claimScheduleV2": {
    "recipient": "RecipientWalletPublicKey...",
    "claimStartCondition": { "type": "TimeRelativeToUnknownAddress" },
    "startCondition": {
      "type": "TimeRelativeToUnknownAddress",
      "timeOffset": 10368000
    },
    "durationSeconds": 31536000,
    "periodSeconds": 86400,
    "cliff": {
      "enabled": true,
      "condition": {
        "type": "TimeRelativeToUnknownAddress",
        "timeOffset": 10368000
      },
      "amountBps": 1000
    }
  }
}
```

オンチェーンでは、`TimeRelativeToUnknownAddress` 条件はローンチの Raydium バケットを参照する `TimeRelative` 条件になります。プログラムがこの条件を満たされたとみなすのは、卒業から `timeOffset` 秒が経過した時点以降に、アロケーションのバケットに対して [`triggerConditionsV2`](/ja/smart-contracts/genesis/project-vesting#クレームゲートとベスティングカーブ) が実行されたときです。Genesis プログラムのリリース 0.42.0 以降は、キャンセル後の再割り当てが、その時点以降に実行された場合も同様に扱います。それまで、プログラムはアロケーションを未ベストとして扱います。トリガーがいつ実行されても、プログラムは卒業時刻に `timeOffset` を加えた時点を開始時点として記録するため、トリガーが遅れてもベスティング期間は失われません。metaplex.com のクレームトランザクションは、必要なアロケーションに `triggerConditionsV2` を追加します。`TimeAbsolute` 条件にトリガーは不要です。

独自にクレームトランザクションを構築する場合は、同じトランザクションまたはそれより前のトランザクションで、先に `triggerConditionsV2` を実行してください。その際、ローンチの Raydium バケットを writable remaining account として渡してください。この命令は誰でも実行できます。

{% callout type="warning" title="キャンセルは卒業後にのみ" %}
この注意は、開始条件が `TimeRelativeToUnknownAddress` で、`cancelable` または `cancelableByRecipient` が `true` の `claimScheduleV2` アロケーションに当てはまります。未ベストのトークンを[再割り当て](/ja/smart-contracts/genesis/project-vesting#キャンセル後の未ベストトークンの再割り当て)できるのは卒業後だけです。卒業前に再割り当てを実行すると `ClaimScheduleConditionNotTriggered` で失敗します。卒業前にキャンセルだけを単独で送ると、未ベストのトークンはアロケーションに残るため、卒業後に再割り当てを自分で送る必要があります。metaplex.com アプリは、卒業まで **Cancel lock** を無効にし、その後キャンセルと再割り当てを 1 つのトランザクションで送ります。

Genesis プログラムのリリース 0.42.0 以降、再割り当ては卒業後ならいつでも実行でき、卒業から `timeOffset` 秒が経過する前でも実行できます。`triggerBehaviorsV2` の remaining accounts にもう 1 組を追加してください。ローンチの Raydium バケットと、そのバケット署名者（`findRaydiumBucketSignerPda`）のクォートミント用の関連トークンアカウントです。どちらも読み取り専用で構いませんが、トークンアカウントは存在している必要があります。開始前にキャンセルされたスケジュールはベスト済みの量がゼロなので、アロケーション全体が移動します。キャンセル後にセールが失敗した場合は、失敗したセールがそのアロケーションのトークンを他と一緒に返却します。

それ以前のリリースでは、再割り当てには先に開始条件をトリガーする必要があり（卒業から `timeOffset` 秒後）、卒業前にキャンセルされたアロケーションは、その後セールが失敗すると永久にロックされたままになります。
{% /callout %}

### 既存トークン {% #existing-tokens %}

すでにミント済みのトークンをローンチするには、`useExistingToken: true` を設定し、トークンの `mintAddress` を渡します。Create がチェックするのは `decimals` がオンチェーンのミントと一致することだけです。その後 [Register Launch](/ja/api/register) がトークンをチェーンと照合し、次のすべてを満たさない場合は `400` を返します。

- ミントに Token Metadata アカウントがあり、そのメタデータが `Fungible` トークン標準を設定している。
- `decimals` がミントと一致する。
- `supply` がミントの現在の供給量（ベース単位ではなくトークン単位）と完全に一致する。許容誤差はないため、create を呼び出す直前にミントから供給量を読み取ってください。
- `name`、`symbol`、`isMutable` がオンチェーンのメタデータと一致する。

Register はトランザクション送信後に実行されるため、不一致はローンチがオンチェーンで資金供給された後にのみ拒否されます。チェーンと一致する値で register を再度送信すると、ローンチが登録されます。

新規トークンとは異なり、アロケーションは供給量の一部のみを賄うことができます。合計は0より大きく `supply` 以下である必要があり、残りは作成者のウォレットに残ります。既存トークンのローンチは、アカウントで有効になっていない限り `403` を返し、`bondingCurve` タイプでは使用できません。

### エージェントトークンのローンチは提供を終了しました {% #agent-launches %}

このエンドポイントは、エージェントトークンのローンチを構築しなくなりました。トップレベルに `agent` キーを含むリクエストボディには、すべて `400` が返されます：

```json
{
  "success": false,
  "error": "Agent token launches are no longer supported. Remove \"agent\" from the request to launch from the wallet instead."
}
```

`wallet` からローンチするには、`agent` を取り除いてください。開始したまま完了していないエージェントローンチは、このエンドポイントでは完了できなくなりました。既存のエージェントトークンは引き続き機能し、[ローンチの登録](/ja/api/register)は、オンチェーンにすでに存在するローンチについては引き続き `agent` を受け付けます。

{% callout type="note" %}
SDK の `buildCreateLaunchPayload` 関数は、簡略化された `CreateLaunchInput` をこの完全なペイロード形式に変換します。詳細は [API クライアント](/ja/smart-contracts/genesis/sdk/api-client)のドキュメントを参照してください。
{% /callout %}

## リクエスト例 — Launch Pool タイプ

```bash
curl -X POST https://api.metaplex.com/v1/launches/create \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "YourWalletPublicKey...",
    "launch": {
      "name": "My Token",
      "symbol": "MTK",
      "image": "https://ar-io.dev/...",
      "decimals": 6,
      "supply": 1000000000,
      "network": "solana-devnet",
      "quoteMint": "So11111111111111111111111111111111111111112",
      "type": "launchpool",
      "finalize": true,
      "publicKey": "YourWalletPublicKey...",
      "allocations": [...]
    }
  }'
```

## 成功レスポンス

```json
{
  "success": true,
  "transactions": [
    "base64-encoded-transaction-1...",
    "base64-encoded-transaction-2..."
  ],
  "blockhash": {
    "blockhash": "...",
    "lastValidBlockHeight": 123456789
  },
  "mintAddress": "MintPublicKey...",
  "genesisAccount": "GenesisAccountPDA..."
}
```

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `boolean` | 成功時は `true` |
| `transactions` | `string[]` | Base64 エンコードされたシリアライズ済みトランザクション |
| `blockhash` | `object` | トランザクション確認用のブロックハッシュ |
| `mintAddress` | `string` | トークンミントの公開鍵 |
| `genesisAccount` | `string` | Genesis アカウント PDA の公開鍵 |

## エラーレスポンス

```json
{
  "success": false,
  "error": "Invalid request body",
  "details": [...]
}
```

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `boolean` | エラー時は `false` |
| `error` | `string` | エラーメッセージ |
| `details` | `array?` | バリデーションエラーの詳細（該当する場合） |

## エラーコード {% #error-codes %}

| コード | `error` | 原因 |
|------|---------|-------|
| `400` | `Invalid request body` | ボディがバリデーションに失敗しました。`details` は issue オブジェクトの配列です。各 issue の `message` に問題の内容が示されます。たとえば、`wallet` または `derivedSignerPublicKey` がすべてゼロの場合は `The all-zero address cannot sign transactions` です。 |
| `400` | `Invalid JSON body` | ボディが有効な JSON ではありません。 |
| `400` | `Agent token launches are no longer supported. Remove "agent" from the request to launch from the wallet instead.` | `agent` を含むすべてのボディ。エージェントトークンのローンチは提供を終了しています（[エージェントトークンのローンチは提供を終了しました](#agent-launches)を参照）。 |
| `400` | 拒否時の独自のメッセージ | 送信された内容ではリクエストを構築できません。例：既存トークンの `Decimals do not match between form and mint on-chain: …`。 |
| `400` | `Upload is <size> bytes; the free upload limit is <limit> bytes.` | 新規トークンのみ：サーバーが `name`、`symbol`、`description`、`image`、`externalLinks` から構築するトークンメタデータ JSON が無料アップロードのサイズ上限を超えているため、アップロード前に拒否されます。これらのフィールドには長さの上限があるため、実際のメタデータは上限を大きく下回ります。 |
| `400` | `Not enough SOL to cover network fees` | 手数料支払者がトランザクションの手数料を賄えません。ボディには `code: "INSUFFICIENT_SOL"` も含まれます。 |
| `400` | プログラムのエラーメッセージ | Solana プログラムがトランザクションを拒否しました。ボディには `programError: { programId, errorName }` も含まれます。 |
| `400` | クラスターのエラー | シミュレーションが失敗した、ビルドが読み取るアカウントが存在しない、またはアドレスが誤ったタイプのアカウントを指しています（`The account at the provided address [...] is not of the expected type [...]`）。 |
| `403` | 拒否時の独自のメッセージ | 要求されたオプションがこのアカウントで有効になっていません：既存トークン、カスタム供給量、Raydium CLMM プール、または Launch Pool やプレセールの卒業先プールでのクリエイター報酬。 |
| `422` | `Arweave storage refused the free upload. Try again in a minute.` | 新規トークンのみ：サーバーはトークンメタデータを（ArDrive Turbo 経由で）Arweave に無料でアップロードしますが、ストレージサービスがそれを拒否しました。1 分後に同じリクエストを再試行してください。2026年12月より前は、これは `500` を返していました。 |
| `500` | `Failed to prepare create launch transactions` | 予期しないエラー（上記のどれにも当てはまらないもの）。内部のエラーはサーバーにログされ、返されません。 |

{% callout type="note" %}
2026年12月より前は、予期しないエラーは内部のエラーテキストとともに `400` を返していました。現在は上記の固定メッセージとともに `500` を返すため、ステータスコードで分岐してください。`500` は一時的な障害の可能性があるため、間隔を空けて数回リトライしてください。同じリクエストが失敗し続ける場合は中止してください。構築できないプレセールのアロウリストも `500` を返し、変更のないリクエストをリトライしても解決しません。リクエストを確認するか、失敗した時刻を添えて報告してください。
{% /callout %}

## 推奨：SDK の使用

このエンドポイントを直接呼び出す代わりに、[`createAndRegisterLaunch`](/ja/smart-contracts/genesis/sdk/api-client) を使用することを推奨します。この関数はトランザクションの作成、署名、送信、登録のフロー全体を1回の呼び出しで処理します：

{% code-tabs-imported from="genesis/api_easy_mode" frameworks="umi" filename="createAndRegisterLaunch" /%}

SDK の全ドキュメント（3つの統合モードを含む）については、[API クライアント](/ja/smart-contracts/genesis/sdk/api-client)を参照してください。
