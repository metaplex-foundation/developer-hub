---
title: Bubblegumツリーの作成
metaTitle: Bubblegumツリーの作成 - Bubblegum V2
description: Bubblegum V2で圧縮NFT用のマークルツリーを作成・取得する方法を学びます。
created: '01-15-2025'
updated: '12-16-2026'
keywords:
  - merkle tree
  - create tree
  - tree capacity
  - canopy depth
  - Bubblegum tree
  - cNFT tree
  - max depth
  - max buffer size
about:
  - Compressed NFTs
  - Merkle trees
  - Solana accounts
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: プロジェクトに適したツリーサイズを選ぶにはどうすればよいですか？
    a: 推奨設定テーブルを使用してください。小規模プロジェクトには、深度14のツリーが約0.34 SOLで16,384個のcNFTを保持します。大規模ドロップには、深度20のツリーが約8.5 SOLで100万個のcNFTを保持します。
  - q: 作成後にツリーサイズを変更できますか？
    a: いいえ。最大深度、最大バッファサイズ、キャノピー深度は作成時に固定されます。異なるパラメータが必要な場合は新しいツリーを作成する必要があります。
  - q: 最大深度とツリー容量の関係は何ですか？
    a: ツリーが保持できるcNFTの最大数は2^maxDepthです。例えば、maxDepth=20は1,048,576個のcNFTをサポートします。
  - q: 最大バッファサイズは何を制御しますか？
    a: 最大バッファサイズは、同じブロック内でツリーに対して行える同時変更の数を決定します。値が高いほど並列トランザクションが増えますが、ツリーのコストも増加します。
  - q: Bubblegumツリーにキャノピーは必要ですか？
    a: いいえ。Bubblegumは、サポートされるすべてのツリー深度でキャノピー深度0を受け付けます。maxDepthからcanopyDepthを引いた値が17を超えるツリーでは、cNFTの転送、バーン、更新にV1トランザクションを使用してください。
---

## Summary

**Creating a Bubblegum Tree** is the first step before minting compressed NFTs. This page covers how to create and fetch the two required on-chain accounts: the Merkle Tree account and the TreeConfigV2 PDA.

- Create a Bubblegum Tree with configurable max depth, max buffer size, and canopy depth
- Choose tree parameters based on your project's cNFT capacity needs (16K to 1B+ cNFTs)
- Fetch merkle tree and tree config account data after creation
- Understand the cost tradeoffs for different tree configurations
- キャノピーはすべてのツリー深度で任意ですが、レガシーおよびV0トランザクションで実用的に扱える証明ノードは17個までで、それより長い証明には[V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を使用します

## はじめに

圧縮NFTのデータはトランザクション内に保存され、オンチェーンアカウントには保存されませんが、マークルツリーとその設定を追跡するためのオンチェーンアカウントが必要です。そのため、圧縮NFTのミントを開始する前に、2つのアカウントを作成する必要があります：

- **マークルツリーアカウント**。このアカウントは、あらゆる種類のデータの真正性を検証するために使用できる一般的なマークルツリーを保持します。これは[SPLアカウント圧縮プログラム](https://spl.solana.com/account-compression)からフォークされた[MPLアカウント圧縮プログラム](https://github.com/metaplex-foundation/mpl-account-compression)によって所有されています。私たちの場合、これを使用して圧縮NFTの真正性を検証します。
- **TreeConfigV2アカウント**。この2番目のアカウントは、マークルツリーアカウントのアドレスから派生したPDAです。これにより、圧縮NFTに特有のマークルツリーの追加設定（例：ツリー作成者、ミント済みcNFTの数など）を保存できます。

これらの2つのアカウントがあれば、圧縮NFTのミントを開始するために必要なすべてが揃います。関連するツリー設定アカウントを持つマークルツリーアカウントを**Bubblegumツリー**と呼びます。

{% diagram height="h-64 md:h-[200px]" %}

{% node %}
{% node #merkle-tree label="マークルツリーアカウント" theme="blue" /%}
{% node label="所有者: アカウント圧縮プログラム" theme="dimmed" /%}
{% /node %}

{% node #tree-config-pda parent="merkle-tree" x="300" label="PDA" theme="crimson" /%}

{% node parent="tree-config-pda" y="60" %}
{% node #tree-config label="ツリー設定アカウント" theme="crimson" /%}
{% node label="所有者: Bubblegumプログラム" theme="dimmed" /%}
{% /node %}

{% edge from="merkle-tree" to="tree-config-pda" /%}
{% edge from="tree-config-pda" to="tree-config" /%}

{% /diagram %}

## Bubblegumツリーの作成

これらのアカウントの両方を作成してBubblegumツリーを作成する方法を見てみましょう。幸いなことに、私たちのライブラリはすべてを処理する**ツリー作成**操作を提供することで、このプロセスを簡単にしています。この操作は、さまざまなパラメータ（そのほとんどがオプション）を受け入れ、Bubblegumツリーを私たちのニーズに合わせてカスタマイズできます。最も重要なものは次のとおりです：

- **マークルツリー**: マークルツリーアカウントの作成に使用される新しく生成された署名者。マークルツリーアカウントは、このアドレスでアクセス可能になります。
- **ツリー作成者**: Bubblegumツリーを管理し、圧縮NFTをミントできるアカウントのアドレス。
- **最大深度**と**最大バッファサイズ**: **最大深度**パラメータは、マークルツリーが保持できるリーフの最大数、つまり圧縮NFTを計算するために使用されます。この最大値は`2^maxDepth`で計算されます。**最大バッファサイズ**パラメータは、マークルツリーの最小同時実行制限を示します。言い換えると、ツリーで並行して発生できる変更の数を定義します。これらの2つのパラメータは任意に選択することはできず、以下の表に表示されている事前定義された値のセットから選択する必要があります。

以下のインタラクティブ計算機を使用して、ツリー作成コストを見積もることができます。必要なcNFTの数を入力するか、詳細モードを使用してすべてのツリーパラメータを調整し、コスト、証明サイズ、ツリー構造への影響を確認してください。

{% bubblegum-calculator /%}

以下は、Solanaエコシステム内での互換性のための推奨ツリー設定です。

| cNFTの数 | ツリーの深度 | キャノピーの深度 | 同時実行バッファ | ツリーのコスト | cNFTあたりのコスト |
| ----------- | ----------- | --------------- | ---------------- | ------------ | ---------------- |
| 16,384      | 14          | 8               | 64               | 0.3358       | 0.00002550       |
| 65,536      | 16          | 10              | 64               | 0.7069       | 0.00001579       |
| 262,144     | 18          | 12              | 64               | 2.1042       | 0.00001303       |
| 1,048,576   | 20          | 13              | 1024             | 8.5012       | 0.00001311       |
| 16,777,216  | 24          | 15              | 2048             | 26.1201      | 0.00000656       |
| 67,108,864  | 26          | 17              | 2048             | 70.8213      | 0.00000606       |
| 1,073,741,824 | 30        | 17              | 2048             | 72.6468      | 0.00000507       |

推奨設定はすべて`maxDepth - canopyDepth`が13以下であるため、cNFTはレガシー、V0、V1のいずれのトランザクションでも転送、バーン、更新できます。

### Bubblegumツリーの最小キャノピー深度

Bubblegumに最小キャノピー深度の要件はなく、サポートされるすべてのツリー深度でキャノピー深度0を受け付けます。プログラムのキャノピーチェックが要求するのは`maxDepth - canopyDepth`が30以下であることだけで、サポートされる最も深いツリーの最大深度は30です。キャノピーだけでSolanaの10 MBのアカウントサイズ上限を超えてしまうため、17を超えるキャノピー深度は使用できません。以前のバージョンのプログラムでは、`maxDepth - 17`以上のキャノピー深度が必要でした。

ただし、キャノピー深度によって、ツリー内のcNFTを変更できるトランザクションバージョンが決まります。

| `maxDepth - canopyDepth` | 証明が収まるトランザクションバージョン | ツリーコスト |
| ------------------------ | -------------------------------------- | ------------ |
| 17以下                   | レガシー、V0、V1                       | キャノピーが大きくなるため、深いツリーでは高くなる |
| 18〜30                   | V1のみ                                 | キャノピーが小さい、または存在しないため、最も安い |

これらの上限は、証明ノードをトランザクションに直接渡す場合を前提としています。また、17は単一のBubblegum命令に対するサイズの目安であり、厳密な境界ではありません。V0トランザクションでこれより長い証明を扱えるのは、証明ノードを[Address Lookup Table](/ja/dev-tools/umi/toolbox/address-lookup-table)から読み込む場合だけですが、ノードはツリーが変更されるたびに変わるため、実用的でないことがほとんどです。

たとえば、バッファサイズ512の深度30のツリーは、キャノピーなしで約3.57 SOL、レガシーおよびV0トランザクションに収まる最小のキャノピーであるキャノピー深度13で約7.22 SOLです。その他の構成の比較は[マークルツリーキャノピー](/ja/smart-contracts/bubblegum-v2/merkle-tree-canopy#canopy-depth-requirements-by-transaction-version)ページを参照してください。

{% callout type="warning" title="17ノードを超える証明はウォレットとマーケットプレイスの対応が限られます" %}
ツリーのパラメータは作成後に変更できません。`maxDepth - canopyDepth`が17を超える場合、ツリー内のcNFTの転送、バーン、委任、更新はすべてV1トランザクションで送信してください。これにはトランザクションバージョン`1`に署名できるウォレットと、Umiを使用する場合はUmi 1.6.0以降が必要です。cNFTを扱うすべてのウォレットとツールがV1トランザクションをサポートしている場合を除き、キャノピー深度を`maxDepth - 17`以上にしてください。
{% /callout %}

{% dialect-switcher title="Bubblegumツリーの作成" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}

キャノピー深度のデフォルトは0で、`canopyDepth`パラメータで設定します。以下の例では、キャノピーなしの深度30のツリーを作成します。このツリーのcNFTはV1トランザクションで変更してください。

```ts {% title="create-tree-without-canopy.ts" %}
import { generateSigner } from '@metaplex-foundation/umi'
import { createTreeV2 } from '@metaplex-foundation/mpl-bubblegum'

const merkleTree = generateSigner(umi)
const builder = await createTreeV2(umi, {
  merkleTree,
  maxDepth: 30,
  maxBufferSize: 512,
  canopyDepth: 0, // 30 proof nodes per transaction: use V1 transactions
})

await builder.sendAndConfirm(umi)
```

{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## Notes

- Tree parameters (max depth, max buffer size, canopy depth) are **immutable** after creation. Choose carefully based on your project's needs.
- Larger trees cost more in rent but have a lower per-cNFT cost. See the recommended settings table above for cost estimates.
- サポートされるツリー深度のうち、キャノピーが必須となるものはありません。`maxDepth - canopyDepth`が17を超えるツリーでは、cNFTの変更にV1トランザクション（Umiを使用する場合は1.6.0以降）を使用してください。
- The Tree Creator is stored in the TreeConfigV2 account and can delegate minting authority to another account (see [Delegating Trees](/ja/smart-contracts/bubblegum-v2/delegate-trees)).
- Public trees allow anyone to mint. Private trees restrict minting to the Tree Creator or Tree Delegate.

## FAQ

### プロジェクトに適したツリーサイズを選ぶにはどうすればよいですか？

推奨設定テーブルを使用してください。小規模プロジェクトには、深度14のツリーが約0.34 SOLで16,384個のcNFTを保持します。大規模ドロップには、深度20のツリーが約8.5 SOLで100万個のcNFTを保持します。

### 作成後にツリーサイズを変更できますか？

いいえ。最大深度、最大バッファサイズ、キャノピー深度は作成時に固定されます。異なるパラメータが必要な場合は新しいツリーを作成する必要があります。

### 最大深度とツリー容量の関係は何ですか？

ツリーが保持できるcNFTの最大数は2^maxDepthです。例えば、maxDepth=20は1,048,576個のcNFTをサポートします。

### 最大バッファサイズは何を制御しますか？

最大バッファサイズは、同じブロック内でツリーに対して行える同時変更の数を決定します。値が高いほど並列トランザクションが増えますが、ツリーのコストも増加します。

### Bubblegumツリーにキャノピーは必要ですか？

いいえ。Bubblegumは、サポートされるすべてのツリー深度でキャノピー深度0を受け付けます。`maxDepth - canopyDepth`が17を超えるツリーでは、cNFTの転送、バーン、更新に[V1トランザクション](/ja/dev-tools/umi/guides/migrate-to-transaction-v1)を使用してください。ウォレットの対応を最大限に広げるには、キャノピー深度を`maxDepth - 17`以上にしてください。

## Glossary

| Term | Definition |
|------|------------|
| **Bubblegum Tree** | The combination of a Merkle Tree account and its associated TreeConfigV2 PDA |
| **Merkle Tree Account** | The on-chain account holding the merkle tree data, owned by the MPL Account Compression Program |
| **TreeConfigV2** | A PDA derived from the Merkle Tree address, storing Bubblegum-specific config (creator, delegate, capacity, mint count, public flag) |
| **Max Depth** | The maximum depth of the merkle tree, determining capacity as 2^maxDepth |
| **Max Buffer Size** | The number of change log entries stored, determining how many concurrent modifications the tree supports per block |
| **Canopy Depth** | The number of upper tree levels cached on-chain, reducing proof sizes in transactions |
| **Tree Creator** | The account that created the tree and has authority to manage it and mint cNFTs |
| **Tree Delegate** | An account authorized by the Tree Creator to mint cNFTs on their behalf |
