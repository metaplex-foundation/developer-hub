---
title: Execute Asset Signing
metaTitle: ExecuteとAsset Signer | Core
description: MPL Core AssetsがExecute命令を使用して命令やトランザクションに署名する方法を学びます。
updated: '09-01-2026'
keywords:
  - asset signer
  - execute instruction
  - NFT as signer
  - asset PDA
about:
  - Asset signing
  - Execute instruction
  - Advanced operations
proficiencyLevel: Advanced
programmingLanguage:
  - Rust
  - JavaScript
faqs:
  - q: Assetをバーンすると、Asset Signer PDAの資金はどうなりますか？
    a: 取り残されます。executeには有効なCore Assetが必要なため、バーン後もPDAはSOL、トークン、入れ子のAssetを保持できますが、移動するために署名できるものはありません。
  - q: バーン後に取り残されたAsset Signerの資金を回収できますか？
    a: いいえ。元のAssetアカウントなしにassetSignerPdaとして署名できる命令はありません。
  - q: Assetを転送するとAsset Signerウォレットは取り残されますか？
    a: いいえ。転送はexecuteを呼び出せる所有者を変更するだけです。PDAはAssetアドレスに紐づいたままです。executeを無効にするのは転送ではなくバーンです。
---
MPL Core Execute命令は、MPL Core Assetsに**Asset Signers**の概念を導入します。
これらの**Asset Signers**は、Asset自体に代わって署名者として機能し、MPL Core Assetsに以下の機能を提供します：
- SolanaとSPLトークンを転送する
- 他のアカウントの権限になる
- `assetSignerPda`に割り当てられたトランザクション/命令/CPI署名を必要とする他のアクションと検証を実行する
MPL Core Assetsは、ブロックチェーンにトランザクション/CPIを署名して送信する機能を持っています。これにより、Core Assetは`assetSigner`という形で独自のウォレットを持つことができます。

{% callout type="warning" title="バーン前にAsset Signerの残高を引き出す" %}
Core Assetを[バーン](/ja/smart-contracts/core/burn)すると、`execute`命令は失敗します。プログラムはAssetを読み込めなくなるため、`assetSignerPda`として署名できません。そのPDAに残っているSOL、トークン、その他のアセットは回収できないまま取り残されます。
{% /callout %}

## Asset Signer PDA
Assetsは`assetSignerPda`アカウント/アドレスにアクセスできるようになり、MPL Coreプログラムの`execute`命令が、送信された追加の命令を`assetSignerPda`でCPI命令に署名して通過させることができます。
これにより、`assetSignerPda`アカウントは、現在のアセット所有者に代わってアカウント命令を効果的に所有および実行できます。
`assetSignerPda`は、Core Assetに接続されたウォレットと考えることができます。
{% callout type="warning" title="AssetアドレスではなくAsset Signer PDAに資金を送金してください" %}
`assetSignerPda`はAssetアカウントとは異なるアドレスです。Assetに代わってSOLやトークンを保持できるのは`assetSignerPda`のみです。Assetアカウント自体をウォレットとして使用してはいけません。
{% /callout %}
### findAssetSignerPda()
```ts
const assetId = publickey('11111111111111111111111111111111')
const assetSignerPda = findAssetSignerPda(umi, { asset: assetId })
```
## Execute命令
### 概要
`execute`命令を使用すると、ユーザーはCore Assetと、オンチェーンでMPL Coreプログラムの`execute`命令に到達したときにAssetSignerによって署名されるパススルー命令を渡すことができます。
`execute`命令とその引数の概要：
```ts
const executeIx = await execute(umi, {
    {
        // `fetchAsset()`を介してトランザクションに署名するアセット
        asset: AssetV1,
        // `fetchCollection()`を介したコレクション
        collection?: CollectionV1,
        // TransactionBuilder | Instruction[]のいずれか
        instructions: ExecuteInput,
        // トランザクション/命令に必要な追加の署名者
        signers?: Signer[]
    }
})
```
### 検証
{% callout title="assetSignerPda検証" %}
MPL Core Execute命令は、**現在のAsset所有者**もトランザクションに署名していることを検証します。これにより、現在のAsset所有者のみが`execute`命令で`assetSignerPda`を使用してトランザクションを実行できることが保証されます。
{% /callout %}
### Execute操作の制御
execute機能は[Freeze Executeプラグイン](/ja/smart-contracts/core/plugins/freeze-execute)を使用して制御できます。このプラグインにより、アセットのexecute操作をフリーズし、フリーズ解除されるまでexecute命令の処理を防ぐことができます。
Freeze Executeプラグインは以下の場合に特に役立ちます：
- **バックドNFT**: 必要に応じて基礎となるアセットの引き出しを防止
- **エスクローレスプロトコル**: プロトコル操作中にexecute機能を一時的にロック
- **セキュリティ対策**: 複雑な操作を実行できるアセットに追加の保護レイヤーを追加
Freeze Executeプラグインがアクティブで`frozen: true`に設定されている場合、プラグインが`frozen: false`に更新されるまで、execute命令の使用はブロックされます。
## Asset Signer残高がある状態でのAssetのバーン
Core Assetをバーンすると`execute`は永久に無効になるため、`assetSignerPda`に残ったSOL、トークン、入れ子のCore Assetは移動できません。

`execute`命令には、MPL Coreプログラムが所有する有効なCore Assetアカウントが必要です。Assetを[バーン](/ja/smart-contracts/core/burn)すると、そのアカウントは有効なAssetではなくなります。`assetSignerPda`アドレス自体は存在し続け、資金を保持できますが、それを使う命令はもうありません。

バーンする**前に**、`execute`ですべてをPDAから出してください：

1. `findAssetSignerPda`または[`mplx core asset execute info`](/ja/dev-tools/cli/core/execute)でPDAを導出する
2. PDAが所有するSOL、SPLトークン、Core Assetを転送する
3. PDAが空であることを確認する
4. Assetをバーンする
## 例
### Asset SignerからSOLを転送する
以下の例では、`assetSignerPda`に送信されたSOLを任意の宛先に転送します。
```js
import {
  execute,
  findAssetSignerPda,
  fetchAsset,
  fetchCollection,
} from '@metaplex-foundation/mpl-core'
import { transferSol } from '@metaplex-foundation/mpl-toolbox'
import { publickey, createNoopSigner, sol } from '@metaplex-foundation/umi'
const assetId = publickey('11111111111111111111111111111111')
const asset = await fetchAsset(umi, assetId)
// オプション - Assetがコレクションの一部の場合、コレクションオブジェクトを取得
const collection =
  asset.updateAuthority.type == 'Collection' && asset.updateAuthority.address
    ? await fetchCollection(umi, asset.updateAuthority.address)
    : undefined
// Asset signerはアカウントに1 SOLの残高を持っています
const assetSignerPda = findAssetSignerPda(umi, { asset: assetId })
// SOLを転送する宛先アカウント
const destination = publickey('2222222222222222222222222222222222')
// 標準的な`transferSol()` transactionBuilder
const transferSolIx = transferSol(umi, {
  // assetSignerが後でCPI中に署名するため、noopSignerを作成
  source: createNoopSigner(publicKey(assetSigner)),
  // 宛先アドレス
  destination,
  // 転送する金額
  amount: sol(0.5),
})
// `execute`命令を呼び出してチェーンに送信
const res = await execute(umi, {
  // このアセットで命令を実行
  asset,
  // Assetがコレクションの一部の場合、`fetchCollection()`を介してコレクションオブジェクトを渡す
  collection,
  // 実行するtransactionBuilder/instruction[]
  instructions: transferSolIx,
}).sendAndConfirm(umi)
console.log({ res })
```
### Asset SignerからSPLトークンを転送する
以下の例では、`assetSignerPda`アカウントからSPLトークン残高の一部を宛先に転送します。
この例は、ベースウォレットアドレスの派生トークンアカウントに関するベストプラクティスに基づいています。トークンが`assetSignerPda`アドレスに基づいて正しく派生されたトークンアカウントにない場合、この例を調整する必要があります。
```js
import {
  execute,
  findAssetSignerPda,
  fetchAsset,
  fetchCollection,
} from '@metaplex-foundation/mpl-core'
import {
  transferTokens,
  findAssociatedTokenPda,
} from '@metaplex-foundation/mpl-toolbox'
import { publickey } from '@metaplex-foundation/umi'
const assetId = publickey('11111111111111111111111111111111')
const asset = await fetchAsset(umi, assetId)
// オプション - Assetがコレクションの一部の場合、コレクションオブジェクトを取得
const collection =
  asset.updateAuthority.type == 'Collection' && asset.updateAuthority.address
    ? await fetchCollection(umi, asset.updateAuthority.address)
    : undefined
const splTokenMint = publickey('2222222222222222222222222222222222')
// Asset signerはトークン残高を持っています
const assetSignerPda = findAssetSignerPda(umi, { asset: assetId })
// SOLを転送する宛先ウォレット
const destinationWallet = publickey('3333333333333333333333333333333')
// 標準的な`transferTokens()` transactionBuilder
const transferTokensIx = transferTokens(umi, {
  // ソースは`assetSignerPda`派生トークンアカウント
  source: findAssociatedTokenPda(umi, {
    mint: splTokenMint,
    owner: assetSignerPda,
  }),
  // 宛先は`destinationWallet`派生トークンアカウント
  destination: findAssociatedTokenPda(umi, {
    mint: splTokenMint,
    owner: destinationWallet,
  }),
  // lamportsで送信する金額
  amount: 5000,
})
// `execute`命令を呼び出してチェーンに送信
const res = await execute(umi, {
  // このアセットで命令を実行
  asset,
  // Assetがコレクションの一部の場合、`fetchCollection()`を介してコレクションオブジェクトを渡す
  collection,
  // 実行するtransactionBuilder/instruction[]
  instructions: transferTokensIx,
}).sendAndConfirm(umi)
console.log({ res })
```
### アセットの所有権を別のアセットに転送する
以下の例では、別のCore Assetが所有するCore Assetを、さらに別のAssetに転送します。
```js
import {
  execute,
  fetchAsset,
  fetchCollection,
  findAssetSignerPda,
  transfer,
} from '@metaplex-foundation/mpl-core'
import { publickey } from '@metaplex-foundation/umi'
// 転送するアセット
const assetId = publickey('11111111111111111111111111111111')
const asset = await fetchAsset(assetId)
// オプション - Assetがコレクションの一部の場合、コレクションオブジェクトを取得
const collection =
  asset.updateAuthority.type == 'Collection' && asset.updateAuthority.address
    ? await fetchCollection(umi, asset.updateAuthority.address)
    : undefined
// 転送するAssetを所有するAsset ID
const sourceAssetId = publickey('2222222222222222222222222222222222')
// ソースAssetオブジェクト
const sourceAsset = fetchAsset(umi, sourceAssetId)
// Asset signerはアカウントに1 SOLの残高を持っています
const sourceAssetSignerPda = findAssetSignerPda(umi, { asset: assetId })
// SOLを転送する宛先アカウント
const destinationAssetId = publickey('33333333333333333333333333333333')
// Assetを転送する宛先Asset signer
const destinationAssetSignerPda = findAssetSignerPda(umi, {
  asset: destinationAssetId,
})
const transferAssetIx = transfer(umi, {
  // `fetchAsset()`を介したAssetオブジェクト
  asset,
  // オプション - `fetchCollection()`を介したCollectionオブジェクト
  collection,
  // Assetの新しい所有者
  newOwner: destinationAssetSignerPda,
}).sendAndConfirm(umi)
const res = await execute(umi, {
  // このアセットで命令を実行
  asset,
  // Assetがコレクションの一部の場合、`fetchCollection()`を介してコレクションオブジェクトを渡す
  collection,
  // 実行するtransactionBuilder/instruction[]
  instructions: transferAssetIx,
}).sendAndConfirm(umi)
console.log({ res })
```
## 注意事項
- 現在のAsset所有者のみが`execute`を呼び出せます（所有者が外側のトランザクションに署名する必要があります）
- [Freeze Executeプラグイン](/ja/smart-contracts/core/plugins/freeze-execute)は、解除されるまで`execute`をブロックできます
- AssetのバーンはAsset Signerの資金に対して不可逆です。先にPDAを空にしてください
- `assetSignerPda`はAssetアドレスから決定論的に導出され、Assetが転送されても変わりません
- `execute`命令には、命令に渡される`payer`アカウントが支払うプロトコル手数料がかかります。`payer`は通常Asset所有者ですが、`assetSignerPda`自体を指定することもできます。これはSolanaのトランザクション手数料とは別のもので、トランザクション手数料はPDAでは支払えません。現在の金額は[Protocol Fees](/ja/protocol-fees)ページを参照してください。この手数料はAssetアカウントに送金され、後でMetaplexの手数料コレクターによって回収されます。
- Assetアカウントのレント免除最低額を超えるすべてのラマポートはプロトコル手数料として扱われ、回収されます。SOLやトークンは`assetSignerPda`に保持し、Assetアカウントには絶対に保持しないでください。
- `assetSignerPda`はシステム所有のアカウントです。Solanaランタイムは、0バイトアカウントのレント免除最低額未満のゼロでない残高を残すトランザクションを拒否するため、送金はアカウントを空にするか、少なくともその最低額を残す必要があります。PDAが`execute`の`payer`でもある場合、同じ命令内でプロトコル手数料もPDAから差し引かれるため、残高の計算にはその手数料も含めてください。最低額は値を固定せず、対象クラスターで`getMinimumBalanceForRentExemption(0)`を照会して取得してください。
## FAQ
### Assetをバーンすると、Asset Signer PDAの資金はどうなりますか？
取り残されます。`execute`には有効なCore Assetが必要なため、バーン後もPDAはSOL、トークン、入れ子のAssetを保持できますが、移動するために署名できるものはありません。
### バーン後に取り残されたAsset Signerの資金を回収できますか？
いいえ。元のAssetアカウントなしに`assetSignerPda`として署名できる命令はありません。
### Assetを転送するとAsset Signerウォレットは取り残されますか？
いいえ。転送は`execute`を呼び出せる所有者を変更するだけです。PDAはAssetアドレスに紐づいたままです。`execute`を無効にするのは転送ではなくバーンです。
