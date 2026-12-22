---
title: はじめに
metaTitle: はじめに | Umi
description: Solana向けのJavaScriptフレームワーク。
---

## Umiのインストール

Umiを使用するには、Umiと使用したいすべての外部プラグインをインストールする必要があります。また、特定のプラグインが不要な場合は、ほとんどのユースケースに適したプラグインセットを含むデフォルトバンドルをインストールできます。

**注意**: デフォルトバンドルは一部のインターフェースでweb3.jsに依存しているため、そのパッケージもインストールする必要があります。

### 必要なパッケージ

{% packagesUsed packages=["umi", "umiDefaults", "@solana/web3.js"] type="npm" /%}

インストールするには、以下のコマンドを使用してください：

```
npm i @metaplex-foundation/umi 
```

```
npm i @metaplex-foundation/umi-bundle-defaults 
```

```
npm i @solana/web3.js@^1.99.0
```

### ライブラリ作成者向け

依存関係を大幅に削減するためにUmiのインターフェースを使用したいライブラリ作成者は、メインのUmiライブラリのみをインストールする必要があります。エンドユーザーがUmiライブラリの複数バージョンを持つことがないよう、以下のコマンドを使用してピア依存関係としてインストールすることを強く推奨します：

```
npm i @metaplex-foundation/umi --save-peer
```

その後、Umiの`Context`オブジェクトまたはそのサブセットを使用して、関数で必要なインターフェースを注入できます。

{% totem %}

{% totem-accordion title="例" %}

```ts
import type { Context, PublicKey } from '@metaplex-foundation/umi';
import { u32 } from '@metaplex-foundation/umi/serializers';

export async function myFunction(
  context: Pick<Context, 'rpc'>, // <-- Inject the interfaces you need.
  publicKey: PublicKey
): number {
  const rawAccount = await context.rpc.getAccount(publicKey);
  if (!rawAccount.exists) return 0;
  return u32().deserialize(rawAccount.data)[0];
}
```

{% /totem-accordion %}

{% /totem %}

### テスト用

また、Umiには、エンドユーザーとライブラリ作成者の両方がコードをテストするのに役立つテストバンドルが付属していることにも注意してください。たとえば、`UploaderInterface`と`DownloaderInterface`の両方で使用される`MockStorage`実装が含まれているため、実際のストレージプロバイダーに依存することなく、確実にコードをテストできます。

```
npm i @metaplex-foundation/umi
```

```
npm i @metaplex-foundation/umi-bundle-tests
```

## Umiの基本

このセクションでは、Umiを使い始めるための基本的な手順を説明します：
- [Umiの作成とRPCへの接続](/ja/dev-tools/umi/getting-started#rpcへの接続)
- [ウォレットの接続](/ja/dev-tools/umi/getting-started#ウォレットの接続)
- [プログラムとクライアントの登録](/ja/dev-tools/umi/getting-started#プログラムとクライアントの登録)

### RPCへの接続

Solanaには、さまざまな目的を果たす異なるクラスター（例：Mainnet-beta、Devnet、Testnetなど）があり、それぞれがRPCリクエストを処理するための専用APIノードを持っています。

UmiをクラスターのRPCエンドポイントが最初の引数として渡されるため、Umiを選択されたクラスターに接続することは、umiインスタンスを作成するのと同じくらい簡単です。

**注意**: **Mainnet**に接続する場合は、制限があるパブリックエンドポイント（`https://api.mainnet-beta.solana.com`）の代わりに、Solana RPCプロバイダーからの専用RPCエンドポイントを使用することを推奨します。

Umiインスタンスを作成するには、`createUmi`関数をインポートしてRPCエンドポイントを提供します。オプションで、2番目の引数としてコミットメントレベルも指定できます。

```ts
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'

const umi = createUmi('<RPC-Endpoint>', '<Commitment-Level>')
```

### ウォレットの接続

Umiをセットアップする際、トランザクションを送信するためにウォレットを使用または生成する必要があります。これを行うには、**テスト用に新しいウォレットを作成**、**ファイルシステムから既存のウォレットをインポート**、またはWebベースのdApps用に**walletAdapterを使用**できます。

**注意**: `walletAdapter`セクションは、`walletAdapter`が既にインストールおよび設定されていることを前提として、UmiにそれをPGする必要があるコードのみを提供します。包括的なガイドについては、[Wallet Adapterガイド](https://github.com/anza-xyz/wallet-adapter/blob/master/APP.md)を参照してください。

{% totem %}

{% totem-accordion title="新しいウォレットから" %}

```ts
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
import { generateSigner, signerIdentity } from '@metaplex-foundation/umi'

const umi = createUmi('https://api.devnet.solana.com')

// Generate a new keypair signer.
const signer = generateSigner(umi)

// Tell Umi to use the new signer.
umi.use(signerIdentity(signer))
```

{% /totem-accordion %}

{% totem-accordion title="ファイルシステムに保存された既存のウォレットから" %}

```ts
import * as fs from "fs";
import * as path from "path";
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
import { createSignerFromKeypair, signerIdentity } from '@metaplex-foundation/umi'

const umi = createUmi('https://api.devnet.solana.com')

// Use fs to navigate the filesystem till you reach
// the wallet you wish to use via relative pathing.
const walletFile = fs.readFileSync(
  path.join(__dirname, './keypair.json')
)

// Usually Keypairs are saved as Uint8Array, so you  
// need to transform it into a usable keypair.  
let keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(walletFile));

// Before Umi can use this Keypair you need to generate 
// a Signer type with it.  
const signer = createSignerFromKeypair(umi, keypair);

// Tell Umi to use the new signer.
umi.use(signerIdentity(signer))
```

{% /totem-accordion %}

{% totem-accordion title="ウォレットアダプターを使用して保存された既存のウォレットから" %}

```ts
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
import { walletAdapterIdentity } from '@metaplex-foundation/umi-signer-wallet-adapters'
import { useWallet } from '@solana/wallet-adapter-react'

const wallet = useWallet()

const umi = createUmi('https://api.devnet.solana.com')

// Register Wallet Adapter to Umi
umi.use(walletAdapterIdentity(wallet))
```

`@metaplex-foundation/umi-signer-wallet-adapters` 1.7.0以降では、`getLatestSupportedTransactionVersion(wallet)`を使用して、接続されたウォレットが署名できるトランザクションバージョンを確認することもできます。[ウォレットが署名できるトランザクションバージョンを確認する](/ja/dev-tools/umi/guides/migrate-to-transaction-v1#ウォレットが署名できるトランザクションバージョンを確認する)を参照してください。

{% /totem-accordion %}

{% /totem %}

**注意**: **Umi**インターフェースは**Signer**の2つのインスタンスを格納します：アプリケーションを使用する**identity**と、トランザクションとストレージ料金を支払う**payer**です。デフォルトでは、`signerIdentity`メソッドは**payer**属性も更新します。なぜなら、ほとんどの場合、identityもpayerであるからです。

詳細については、[Umiコンテキストインターフェースの段落](/ja/dev-tools/umi/interfaces#contextインターフェース)をご覧ください。

### プログラムとクライアントの登録

場合によっては、Umiで使用したいプログラムやクライアントを指定する必要があります（例：Coreアセットをミントする場合、Umiに`Core`プログラムを使用するよう指示する必要があります）。これは、Umiインスタンスで`.use()`メソッドを呼び出し、クライアントを渡すことで行えます。

以下は、`mpl-token-metadata`クライアントをUmiに登録する方法です：

```ts
import { mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata'

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplTokenMetadata())
```

**注意**: 複数のクライアントを登録するために、このように`.use()`呼び出しをチェーンすることもできます：

```ts
import { mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata'
import { mplCandyMachine } from '@metaplex-foundation/mpl-candy-machine'

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplTokenMetadata())
  .use(mplCandyMachine())
```
