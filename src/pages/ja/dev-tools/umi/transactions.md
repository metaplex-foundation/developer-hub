---
title: トランザクションの送信
metaTitle: トランザクションの送信 | Umi
description: Metaplex UmiとTransaction Buildersを使用したトランザクションの送信
keywords:
  - Umi transactions
  - Solana transaction v1
  - transaction builder
  - sendAndConfirm
about:
  - Umi
  - Solana Transactions
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
created: '01-16-2024'
updated: '12-14-2026'
---
## まとめ

Umiは、トランザクションファクトリー、不変のトランザクションビルダー、およびRPCインターフェースを通じて、Solanaトランザクションを作成、署名、送信、確認します。

- トランザクションビルダーでV1を選択するには`useV1()`を使用します。
- V1では、Compute Budget命令の代わりに`setTransactionConfig()`を使用します。
- Umi 1.6.0では、別途設定しない限りデフォルトは引き続きV0です。
- Address Lookup Tablesを必要とするトランザクションはV0のままにします。

トランザクションの管理と送信は、どのSolanaクライアントでも重要な部分です。それらの管理を支援するため、Umiは多くのコンポーネントを提供します：

- トランザクションの作成と（デ）シリアライゼーションに使用できる[TransactionFactoryInterface](https://umi.typedoc.metaplex.com/interfaces/umi.TransactionFactoryInterface.html)。
- トランザクションを簡単に構築できる[TransactionBuilder](https://umi.typedoc.metaplex.com/classes/umi.TransactionBuilder.html)。
- トランザクションの送信、確認、取得に使用できる[RpcInterface](https://umi.typedoc.metaplex.com/interfaces/umi.RpcInterface.html)。[RPCインターフェースについて詳しくはこちらをお読みください](rpc)。

## トランザクションと命令

Umiは、トランザクション、命令、およびその他すべての関連タイプに独自のインターフェースのセットを定義します。以下は、APIドキュメントへのリンクとともに最も重要なものの概要です：

- [Transaction](https://umi.typedoc.metaplex.com/interfaces/umi.Transaction.html): トランザクションは、バージョン管理されたトランザクションメッセージ、必要な署名のリスト、および簡単に署名できるようにメッセージのシリアライズされたバージョンで構成されます。
- [TransactionMessage](https://umi.typedoc.metaplex.com/interfaces/umi.TransactionMessage.html): トランザクションメッセージは、すべての必要な公開キー、公開キーの代わりにインデックスを使用する1つまたは多くのコンパイルされた命令、最近のブロックハッシュ、およびそのバージョンなどの他の属性で構成されます。トランザクションメッセージは以下のバージョンのいずれかを持つことができます：
  - バージョン: "legacy": トランザクションメッセージの最初のSolana反復。
  - バージョン: 0: トランザクションバージョニングを導入する最初のトランザクションメッセージバージョン。また、アドレスルックアップテーブルも導入します。
  - バージョン: 1: 4,096バイトの上限を持ち、コンピュート設定をメッセージ内に格納するトランザクション形式。Address Lookup Tablesはサポートしません。
- [Instruction](https://umi.typedoc.metaplex.com/types/umi.Instruction.html): 命令は、プログラムid、[AccountMeta](https://umi.typedoc.metaplex.com/types/umi.AccountMeta.html)のリスト、およびいくつかのシリアライズされたデータで構成されます。各アカウント`AccountMeta`は、公開キー、トランザクションに署名するかどうかを示すブール値、およびそれが書き込み可能かどうかを示す別のブール値で構成されます。

新しいトランザクションを作成するには、`TransactionFactoryInterface`の`create`メソッドを使用できます。以下の例では、単一の命令でバージョン`1`のトランザクションを作成します：

```ts {% title="Create a V1 transaction" %}
const transaction = umi.transactions.create({
  version: 1,
  blockhash: (await umi.rpc.getLatestBlockhash()).blockhash,
  instructions: [myInstruction],
  payer: umi.payer.publicKey,
  transactionConfig: {
    computeUnitLimit: 200_000,
    loadedAccountsDataSizeLimit: 64 * 1024 * 1024,
  },
})
```

低レベルの`create()`メソッドはトランザクションビルダーのデフォルト値を適用しないため、V1の呼び出し元はゼロではないコンピュート制限とロード済みアカウントデータ制限を指定する必要があります。

トランザクションファクトリーインターフェースは、トランザクションとそのメッセージをシリアライズおよびデシリアライズするためにも使用できます。

```ts
const mySerializedTransaction = umi.transactions.serialize(myTransaction)
const myTransaction = umi.transactions.deserialize(mySerializedTransaction)
const mySerializedMessage = umi.transactions.serializeMessage(myMessage)
const myMessage = umi.transactions.deserializeMessage(mySerializedMessage)
```

これらはすべて素晴らしいですが、ブロックチェーンにトランザクションを送信したいたびに毎回構築するのは少し退屈です。幸い、Umiはそれをサポートできる`TransactionBuilder`を提供します。

## Transaction Builders

トランザクションビルダーは、構築、署名、送信する準備ができるまでトランザクションを段階的に構築するために使用できる不変オブジェクトです。それらは[`WrappedInstruction`](https://umi.typedoc.metaplex.com/types/umi.WrappedInstruction.html)のリストと、構築されたトランザクションを設定するために使用できるさまざまなオプションで構成されます。`WrappedInstruction`は、`instruction`と他の属性の束を含む単純なオブジェクトです。具体的には：

- 命令が最終的にアカウントを作成する場合、それらがチェーン上で取る（アカウントヘッダーを含む）バイト数を教えてくれる`bytesCreatedOnChain`属性。
- そして、トランザクション全体とは対照的に、この特定の命令にどの署名者が必要かを知るための`signers`配列。これにより、後で見るように、情報を失うことなくトランザクションビルダーを2つに分割できます。

`transactionBuilder`関数を使用して新しいトランザクションビルダーを作成し、その`add`メソッドを使用して命令を追加できます。また、`prepend`メソッドを使用してトランザクションの開始時に命令をプッシュすることもできます。

```ts
let builder = transactionBuilder()
  .add(myWrappedInstruction)
  .add(myOtherWrappedInstruction)
  .prepend(myFirstWrappedInstruction)
```

トランザクションビルダーは不変なので、`add`および`prepend`メソッドの結果を常に新しい変数に割り当てるよう注意する必要があります。新しいトランザクションビルダーを返すことでトランザクションビルダーを更新する他のメソッドについても同様です。

```ts
builder = builder.add(myWrappedInstruction)
builder = builder.prepend(myWrappedInstruction)
```

これらのメソッドは、他のトランザクションビルダーも受け入れ、現在のものにマージすることに注意してください。実際には、これはプログラムライブラリが独自のヘルパーメソッドを書く（または[自動生成](kinobi)する）ことができ、エンドユーザーが一緒に構成できるトランザクションビルダーを返すことを意味します。

```ts
import { transferSol, addMemo } from '@metaplex-foundation/mpl-toolbox';
import { createNft } from '@metaplex-foundation/mpl-token-metadata';

let builder = transactionBuilder()
  .add(addMemo(umi, { ... }))
  .add(createNft(umi, { ... }))
  .add(transferSol(umi, { ... }))
```

たとえば、元のビルダーから作成されるトランザクションがブロックチェーンに送信するには大きすぎる場合、トランザクションビルダーを2つに分割することもできます。これを行うには、[`splitByIndex`](https://umi.typedoc.metaplex.com/classes/umi.TransactionBuilder.html#splitByIndex)メソッドまたはより危険な[`unsafeSplitByTransactionSize`](https://umi.typedoc.metaplex.com/classes/umi.TransactionBuilder.html#unsafeSplitByTransactionSize)メソッドを使用できます。後者については、APIリファレンスのコメントを必ずお読みください。

```ts
const [builderA, builderB] = builder.splitByIndex(2)
const splitBuilders = builder.unsafeSplitByTransactionSize(umi)
```

そして、トランザクションビルダーでできることはもっとたくさんあります。詳しく学ぶために[APIリファレンスを読む](https://umi.typedoc.metaplex.com/classes/umi.TransactionBuilder.html)ことをお勧めしますが、トランザクションビルダーを設定できる他のメソッドの簡単な概要を以下に示します。

```ts
// Setters.
builder = builder.setVersion(myTransactionVersion) // Sets the transaction version.
builder = builder.useLegacyVersion() // Sets the transaction version to "legacy".
builder = builder.useV0() // Sets the transaction version to 0.
builder = builder.useV1() // Sets the transaction version to 1.
builder = builder.setTransactionConfig(myV1Config) // Sets compute limits and fees for version 1.
builder = builder.empty() // Removes all instructions from the builder but keeps the configurations.
builder = builder.setItems(myWrappedInstructions) // Overwrite the wrapped instructions with the given ones.
builder = builder.setAddressLookupTables(myLuts) // Set the address lookup tables, only for version 0 transactions.
builder = builder.setFeePayer(myPayer) // Set a custom fee payer.
builder = builder.setBlockhash(myBlockhash) // Set the blockhash to use for the transaction.
builder = await builder.setLatestBlockhash(umi) // Fetch the latest blockhash and use it for the transaction.

// Getters.
const transactionSize = builder.getTransactionSize(umi) // Return the size in bytes of the built transaction.
const isSmallEnough = builder.fitsInOneTransaction(umi) // Whether the built transaction would fit in one transaction.
const transactionRequired = builder.minimumTransactionsRequired(umi) // Return the minimum number of transactions required to send all instructions.
const blockhash = builder.getBlockhash() // Return the configured blockhash if any.
const feePayer = builder.getFeePayer(umi) // Return the configured fee payer or uses `umi.payer` if none is configured.
const instructions = builder.getInstructions(umi) // Return all unwrapped instructions.
const signers = builder.getSigners(umi) // Return all deduplicated signers, including the fee payer.
const bytes = builder.getBytesCreatedOnChain() // Return the total number of bytes that would be created on chain.
const solAmount = await builder.getRentCreatedOnChain(umi) // Return the total number of bytes that would be created on chain.
```

それらのいくつかに`Umi`のインスタンスを渡していることに注意してください。これは、タスクを実行するためにUmiのコアインターフェースのいくつかにアクセスする必要があるためです。

これで、トランザクションビルダーの準備ができました。それを使用してトランザクションを構築、署名、送信する方法を見てみましょう。

## トランザクションの構築と署名

トランザクションを構築する準備ができたら、単に`build`メソッドを使用できます。このメソッドは、署名してブロックチェーンに送信できる`Transaction`オブジェクトを返します。

```ts
const transaction = builder.build(umi)
```

`build`メソッドは、ビルダーでブロックハッシュが設定されていない場合はエラーを投げることに注意してください。最新のブロックハッシュを使用してトランザクションを構築したい場合は、代わりに`buildWithLatestBlockhash`メソッドを使用できます。

```ts
const transaction = await builder.buildWithLatestBlockhash(umi)
```

この時点で、構築されたトランザクションを使用し、`getSigners`メソッドを通してビルダーからすべての重複除去された署名者を取得して署名することができます（詳細については[トランザクションの署名](/ja/dev-tools/umi/public-keys-and-signers#トランザクションの署名)を参照してください）。しかし、Umiはそれを行ってくれる`buildAndSign`メソッドを提供します。`buildAndSign`を使用する際、最新のブロックハッシュは、それがビルダーで設定されていない場合にのみ使用されます。

```ts
const signedTransaction = await builder.buildAndSign(umi)
```

既に構築されたがまだ署名されていないトランザクションは、配列にプッシュして、`signAllTransactions`を使用して一度にすべてを署名できます。

```ts
const signedTransactions = await signAllTransactions(transactionArray);
```

## トランザクションの送信

署名されたトランザクションができたので、それをブロックチェーンに送信する方法を見てみましょう。

これを行う1つの方法は、次のように`RpcInterface`の`sendTransaction`および`confirmTransaction`メソッドを使用することです。トランザクションを確認する際、確認戦略を提供する必要があります。確認戦略は`blockhash`または`durableNonce`タイプにすることができ、それぞれ異なるパラメーターのセットが必要です。以下は、`blockhash`戦略を使用してトランザクションを送信および確認する方法です。

```ts
const signedTransaction = await builder.buildAndSign(umi)
const signature = await umi.rpc.sendTransaction(signedTransaction)
const confirmResult = await umi.rpc.confirmTransaction(signature, {
  strategy: { type: 'blockhash', ...(await umi.rpc.getLatestBlockhash()) },
})
```

これは非常に一般的なタスクなので、Umiはこれを行うためのトランザクションビルダーでヘルパーメソッドを提供します。そうすることで、上記のコードは以下のように書き直すことができます。

```ts
const confirmResult = await builder.sendAndConfirm(umi)
```

これは`buildAndSign`メソッドを使用してトランザクションを構築および署名し、デフォルトで`blockhash`戦略を使用してトランザクションを送信および確認します。適用可能な場合は、確認戦略にトランザクションブロックハッシュを再利用して追加のHttpリクエストを回避します。とはいえ、次のように確認戦略を明示的に提供するか、オプションを設定することもできます。

```ts
const confirmResult = await builder.sendAndConfirm(umi, {
  // Send options.
  send: {
    skipPreflight: true,
  },

  // Confirm options.
  confirm: {
    strategy: {
      type: 'durableNonce',
      minContextSlot,
      nonceAccountPubkey,
      nonceValue,
    },
  },
})
```

また、トランザクションビルダーの`send`メソッドを使用して、確認を待たずにトランザクションを送信することもできることに注意してください。

```ts
const signature = await builder.send(umi)
```
または、`sendAndConfirm()`を使用してトランザクションのファイナライズを待つこともできます。そのためには、"options"引数として`{confirm: {commitment: 'finalized'}}`を追加します。
```ts
const confirmResult = await builder.sendAndConfirm(umi, {confirm: {commitment: 'finalized'}})
```

## V1トランザクションの使用

V1トランザクションビルダーは`useV1()`を使用し、コンピュート設定をトランザクションメッセージ内に格納します。

```ts {% title="Send a V1 transaction" %}
import { lamports, transactionBuilder } from '@metaplex-foundation/umi'
import { transferSol } from '@metaplex-foundation/mpl-toolbox'

await transactionBuilder()
  .add(transferSol(umi, transferArgs))
  .useV1()
  .setTransactionConfig({
    computeUnitLimit: 600_000,
    priorityFee: lamports(600),
  })
  .sendAndConfirm(umi)
```

ブラウザアプリでは、接続されたウォレットに応じてバージョンを選択できます。`@metaplex-foundation/umi-signer-wallet-adapters` 1.7.0以降の`getLatestSupportedTransactionVersion(wallet)`は`1`、`0`、または`'legacy'`を返し、ウォレットアダプターまたは`useWallet()`の状態を受け取ります：

```ts {% title="Choose the version from the connected wallet" %}
import {
  getLatestSupportedTransactionVersion,
  getSupportedTransactionVersions,
} from '@metaplex-foundation/umi-signer-wallet-adapters'

const wallet = useWallet()

if (needsAddressLookupTables) {
  // V1 has no Address Lookup Tables: stay on V0, and only if the wallet signs V0.
  if (!getSupportedTransactionVersions(wallet).has(0)) {
    throw new Error('This wallet cannot sign V0 transactions')
  }
  // Build with useV0() and setAddressLookupTables().
} else {
  const version = getLatestSupportedTransactionVersion(wallet)
  // Build with useV1() and setTransactionConfig() when version === 1,
  // otherwise use Compute Budget instructions and setVersion(version).
}
```

両方のビルダー分岐を含む完全な例については、[ウォレットが署名できるトランザクションバージョンを確認する](/ja/dev-tools/umi/guides/migrate-to-transaction-v1#ウォレットが署名できるトランザクションバージョンを確認する)を参照してください。

Umiは後方互換性のためV0をデフォルトとしています。サポートするすべてのウォレットがV1に署名できる場合は、V1をアプリケーションのデフォルトに設定します：

```ts {% title="Configure V1 as the default" %}
const umi = createUmi('https://api.mainnet-beta.solana.com', {
  defaultTransactionVersion: 1,
})
```

{% callout type="warning" %}
Umiのトランザクションビルダーは、V1トランザクションの構築時にCompute Budget命令を拒否します。代わりに`setTransactionConfig()`を使用してください。低レベルの`umi.transactions.create()`はこのビルダーのチェックを適用しませんが、SolanaランタイムはV1の設定においてCompute Budget命令を無視します。Address Lookup TablesはV1ではサポートされません。変換手順と互換性要件については、[V0からV1トランザクションへの移行](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を参照してください。
{% /callout %}

## アドレスルックアップテーブルの使用

アドレスルックアップテーブルはV0トランザクションのアカウントキーのフットプリントを削減しますが、V1ではサポートされません。

```ts
const myLut: AddressLookupTableInput = {
  publicKey: publicKey('...') // The address of the lookup table account.
  addresses: [ // The addresses registered in the lookup table.
    publicKey('...'),
    publicKey('...'),
    publicKey('...'),
  ]
}

builder = builder.setAddressLookupTables([myLut]);
```

アドレスルックアップテーブルを作成するには、それらを作成するためのヘルパーを提供する`@metaplex-foundation/mpl-toolbox`パッケージに興味があるかもしれません。

```ts
import { createLut } from '@metaplex-foundation/mpl-toolbox'

// Create a lookup table.
const [lutBuilder, lut] = createLut(umi, {
  recentSlot: await umi.rpc.getSlot({ commitment: 'finalized' }),
  addresses: [myAddressA, myAddressB, myAddressC],
})
await lutBuilder.sendAndConfirm(umi)

// Later on, use the created lookup table.
myBuilder = myBuilder.setAddressLookupTables([lut])
```

## トランザクション署名形式の変換

### 人間が読める（base58）トランザクション署名を取得

トランザクション送信時に返される`signature`は`Uint8Array`型です。したがって、コピー可能で、たとえばエクスプローラーで開くことができる文字列を取得するには、まずそれをデシリアライズする必要があります：

```ts
import { base58 } from "@metaplex-foundation/umi/serializers";
// example to receive a sent transaction signature
const { signature } = await builder.send(umi)

// Deserializing it
const serializedSignature = base58.deserialize(signature)[0];
console.log(
        `View Transaction on Explorer: https://explorer.solana.com/tx/${serializedSignature}`
      );
```

### 人間が読める（base58）トランザクション署名をUint8Arrayに変換

場合によっては、base58エンコードされたトランザクション署名を持っており、それをUint8Arrayに変換したいことがあります。たとえば、これはエクスプローラーからトランザクション署名をコピーして、umiスクリプトで使用したい場合に発生する可能性があります。

これは`base58.deserialize`メソッドを使用して実行できます。

```ts
import { base58 } from "@metaplex-foundation/umi/serializers";

const signature = "4NJhR8zm3G7hU1uhPZaBiTMBCERh4CWp2cF1x2Ly9yCvenrY6oS9hF2PAGfT26odWvb49BktkWkoBPGoXMYUVqkY";

const transaction: Uint8Array = base58.serialize(signature)
```

## 送信されたトランザクションの取得

今度は、ブロックチェーンに送信されたトランザクションを取得する方法を見てみましょう。

そのために、`RpcInterface`の`getTransaction`メソッドを使用して、取得したいトランザクションの署名を提供できます。

```ts
const transaction = await umi.rpc.getTransaction(signature)
```

これは[`TransactionWithMeta`](https://umi.typedoc.metaplex.com/types/umi.TransactionWithMeta.html)のインスタンスを返します。これは`Transaction`のスーパーセットであり、トランザクションに関する追加情報を提供する追加の`meta`プロパティが含まれます。たとえば、次のように送信されたトランザクションのログにアクセスできます。

```ts
const transaction = await umi.rpc.getTransaction(signature)
const logs: string[] = transaction.meta.logs
```

## 注意事項

- V1トランザクションにはUmi 1.6.0以降が必要です。
- UmiのWeb3.jsベースのパッケージでV1を使用するには、`@solana/web3.js` 1.99.0以降が必要です。
- 接続されるウォレットはトランザクションバージョン`1`に対応している必要があります。Umiは送信時にこれを確認しません。事前に`@metaplex-foundation/umi-signer-wallet-adapters` 1.7.0以降の`getLatestSupportedTransactionVersion()`を呼び出して確認してください。
- Address Lookup Tablesを必要とするトランザクションはV0のままにする必要があります。
