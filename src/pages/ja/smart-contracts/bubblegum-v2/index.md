---
title: 概要
metaTitle: 概要 - Bubblegum V2
description: Bubblegum V2と圧縮NFTの概要を説明します。
created: '01-15-2025'
updated: '06-19-2026'
keywords:
  - compressed NFT
  - cNFT
  - Bubblegum
  - merkle tree
  - Solana NFT
  - NFT compression
  - MPL-Bubblegum
  - scalable NFTs
  - on-chain NFT
  - Bubblegum V2
about:
  - Compressed NFTs
  - Solana blockchain
  - NFT standards
proficiencyLevel: Beginner
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: Bubblegum V2とは何ですか？
    a: Bubblegum V2は、SolanaでcNFT（圧縮NFT）を作成・管理するMetaplexのプログラムです。マークルツリーを使用してNFTデータを従来のNFTのわずかなコストで保存します。
  - q: 圧縮NFTのミントにはいくらかかりますか？
    a: コストはツリーサイズによって異なります。100万個のcNFTを保持するツリーはレントで約8.5 SOLかかり、各cNFTのコストは約0.00001 SOLとなり、標準的なNFTより桁違いに安くなります。
  - q: Bubblegum V1とV2の違いは何ですか？
    a: Bubblegum V2はフリーズ/解凍機能、ソウルバウンドNFT、MPL-Coreコレクション統合、ロイヤリティ強制、パーマネントデリゲート、新しいLeafSchemaV2を追加します。
  - q: 圧縮NFTを使用するには特別なRPCが必要ですか？
    a: はい。圧縮NFTには、cNFTデータのインデックスと取得のためにMetaplex DAS APIをサポートするRPCプロバイダーが必要です。互換性のあるプロバイダーについてはRPCプロバイダーページをご覧ください。
  - q: 圧縮NFTはコレクションで使用できますか？
    a: はい。Bubblegum V2はMPL-Coreコレクションを使用してcNFTをグループ化し、ロイヤリティ強制やフリーズデリゲートなどのコレクションレベルの機能を可能にします。
  - q: cNFTの文脈でマークルツリーとは何ですか？
    a: マークルツリーは、cNFTデータのハッシュをリーフとして保存するオンチェーンデータ構造です。完全なNFTデータをオンチェーンに保存することなく、NFTの所有権とデータの暗号学的検証を可能にします。
---

## Summary

**Bubblegum V2** (MPL-Bubblegum) is the Metaplex program for creating and managing compressed NFTs on Solana. It stores NFT data as hashed leaves in on-chain merkle trees, reducing minting costs by orders of magnitude compared to traditional NFTs.

- Mint millions of cNFTs for a fraction of the cost of standard Solana NFTs (~0.00001 SOL per cNFT in large trees)
- New in V2: freeze/thaw, soulbound NFTs, MPL-Core collections, royalty enforcement, permanent delegates
- Requires an RPC provider supporting the Metaplex DAS API for indexing and fetching cNFT data
- Uses LeafSchemaV2 with V2 Merkle Trees — not backward-compatible with V1 trees

Bubblegum V2は、Solana上で圧縮NFT（cNFT）を作成し、操作するための最新のMetaplexプロトコルプログラムです。大規模運用向けに構築されたBubblegum V2は、オリジナルのBubblegumの利点をすべて保持しながら、新しい強力な機能を導入しています。圧縮NFTは、オンチェーンでのデータ保存方法を再考することで、NFT作成を新しい規模のレベルまでスケールさせることを可能にします。 {% .lead %}

{% callout %}
Please note that certain Bubblegum V2 instructions will require protocol fees. Please review the [Protocol Fees](/ja/protocol-fees) page for up-to-date information.
{% /callout %}

{% protocol-fees program="bubblegum-v2" /%}

{% quick-links %}

{% quick-link title="はじめに" icon="InboxArrowDown" href="/ja/smart-contracts/bubblegum-v2/sdk" description="お好みの言語またはライブラリを見つけて、圧縮NFTを開始しましょう。" /%}

{% quick-link title="APIリファレンス" icon="CodeBracketSquare" href="https://mpl-bubblegum.typedoc.metaplex.com/" target="_blank" description="特定のものをお探しですか？APIリファレンスをご覧いただき、答えを見つけてください。" /%}

{% /quick-links %}

## エコシステムの互換性

{% callout type="warning" title="導入進行中" %}
Bubblegum V2は新しい標準であり、エコシステムへの導入は現在進行中です。Bubblegum V1 cNFTをサポートするウォレットやマーケットプレイスが、V2を完全にサポートしていない場合があります。ウォレット表示やマーケットプレイス取引に依存するユーザー向け機能をリリースする前に、対応プラットフォームとの互換性を確認してください。

今すぐ幅広いウォレットとマーケットプレイスのサポートが必要な場合は、[MPL-Core](/ja/smart-contracts/core)の使用をご検討ください — CoreアセットはSolanaエコシステム全体で広くサポートされています。
{% /callout %}

| プラットフォーム | 種別 | 読み取り / 表示 | 送信 / 取引 |
|----------------|------|---------------|------------|
| Solflare | ウォレット | ✅ サポート済み | ❌ 未対応 |
| Phantom | ウォレット | ✅ サポート済み | ❌ 未対応 |
| Backpack | ウォレット | ✅ サポート済み | ❌ 未対応 |
| Magic Eden | マーケットプレイス | ❌ 未対応 | ❌ 未対応 |
| Tensor | マーケットプレイス | ❌ 未対応 | ❌ 未対応 |

## Bubblegum V2の新機能

Bubblegum V2は、オリジナルのBubblegumプログラムの基盤の上に構築され、いくつかの強力な新機能を導入しています：

- **凍結・解凍機能**: 2種類の凍結/解凍が利用可能：1) cNFT所有者は、アセットレベルの制御のためにフリーズ権限をリーフデリゲートに委任でき、特定のイベント中の転送を防ぐことや権利確定メカニズムの実装など、さまざまなユースケースに柔軟性を提供します。2) コレクション作成時に`PermanentFreezeDelegate`プラグインが有効になっている場合、プロジェクト作成者は永続フリーズデリゲートを通じてcNFTを凍結・解凍でき、コレクション全体の制御が可能です
- **MPL-Coreコレクション統合**: Bubblegum V2 NFTは、トークンメタデータコレクションに限定されることなく、MPL-Coreコレクションに追加できるようになり、より大きなMetaplexエコシステムとの柔軟性と統合を可能にします。
- **ロイヤリティ強制**: Bubblegum V2は[MPL-Core](/ja/smart-contracts/core)コレクションを使用しているため、`ProgramDenyList`などを使用してcNFTにロイヤリティを強制することが可能です。
- **継承ロイヤリティ**: MPL-CoreコレクションにミントされたcNFTは、リーフにセンチネルのセラーフィーベーシスポイント値（`65535`）を保存し、すべてのミントでベーシスポイントを複製する代わりにコレクションのRoyaltiesプラグイン設定を継承できます。
- **ソウルバウンドNFT**: cNFTをソウルバウンド（転送不可）にすることが可能になり、所有者のウォレットに永続的に紐づけられます。これは資格、出席証明、身元確認などに最適です。コレクション作成時に`PermanentFreezeDelegate`プラグインを有効にする必要があります。
- **永続転送の許可**: コレクションで`PermanentTransferDelegate`プラグインが有効になっている場合、永続転送デリゲートはリーフ所有者の相互作用なしにcNFTを新しい所有者に転送できます。
- **権限によるバーン**: コレクションに`PermanentBurnDelegate`プラグインが有効になっている場合、デリゲートはリーフ所有者の署名なしにNFTをバーンできます。
- **属性**: MPL-Coreの`attributes`プラグインを使用して、コレクションレベルでの属性データを追加できます。

上記の機能を動作させるために、Bubblegum V2は新しいリーフスキーマ（`LeafSchemaV2`）を導入しています。Bubblegum V2で使用されるリーフについて詳しく学ぶには、以下のセクションをご確認ください。

## LeafSchemaV2

Bubblegum V2は、後方互換性を維持しながら追加機能をサポートする新しいリーフスキーマ（LeafSchemaV2）を導入しています。この新しいスキーマは以下を可能にします：

- 従来のトークンメタデータではなく、MPL-Coreコレクションとの統合
- 凍結/解凍機能のサポート
- ソウルバウンド機能の有効化

プロジェクトは、要件に応じて、Legacy Bubblegumを使用したオリジナルのリーフスキーマまたはBubblegum V2を使用した新しいv2スキーマを選択できます。

新しい`LeafSchemaV2`を使用するには、[`createTreeV2`命令](/ja/smart-contracts/bubblegum-v2/create-trees)を使用して作成する必要があるV2マークルツリーを使用する必要があります。V1マークルツリーは新しいリーフスキーマをサポートせず、V2マークルツリーはV1リーフと互換性がありません。

## マークルツリー、リーフ、証明

圧縮NFTは、**マークルツリー**のコンテキストでのみ存在します。マークルツリーが何であるかは[専用の高度なガイド](/ja/smart-contracts/bubblegum-v2/concurrent-merkle-trees)で説明していますが、この概要では、マークルツリーを**リーフ**と呼ぶハッシュのコレクションと考えることができます。各リーフは、[圧縮NFTのデータをハッシュ化する](/ja/smart-contracts/bubblegum-v2/hashed-nft-data)ことで得られます。

マークルツリー内の各リーフに対して、**証明**と呼ばれるハッシュのリストを提供できます。これにより、誰でも与えられたリーフがそのツリーの一部であることを検証できます。圧縮NFTが更新または転送されるたびに、関連するリーフも変更され、その証明も変更されます。

{% diagram %}

{% node #root label="ルートノード" theme="slate" /%}
{% node #root-hash label="ハッシュ" parent="root" x="56" y="40" theme="transparent" /%}
{% node #node-1 label="ノード 1" parent="root" y="100" x="-200" theme="blue" /%}
{% node #node-1-hash label="ハッシュ" parent="node-1" x="42" y="40" theme="transparent" /%}
{% node #node-2 label="ノード 2" parent="root" y="100" x="200" theme="mint" /%}

{% node #node-3 label="ノード 3" parent="node-1" y="100" x="-100" theme="mint" /%}
{% node #node-4 label="ノード 4" parent="node-1" y="100" x="100" theme="blue" /%}
{% node #node-4-hash label="ハッシュ" parent="node-4" x="42" y="40" theme="transparent" /%}
{% node #node-5 label="ノード 5" parent="node-2" y="100" x="-100" /%}
{% node #node-6 label="ノード 6" parent="node-2" y="100" x="100" /%}

{% node #leaf-1 label="リーフ 1" parent="node-3" y="100" x="-45" /%}
{% node #leaf-2 label="リーフ 2" parent="node-3" y="100" x="55" /%}
{% node #leaf-3 label="リーフ 3" parent="node-4" y="100" x="-45" theme="blue" /%}
{% node #leaf-4 label="リーフ 4" parent="node-4" y="100" x="55" theme="mint" /%}
{% node #leaf-5 label="リーフ 5" parent="node-5" y="100" x="-45" /%}
{% node #leaf-6 label="リーフ 6" parent="node-5" y="100" x="55" /%}
{% node #leaf-7 label="リーフ 7" parent="node-6" y="100" x="-45" /%}
{% node #leaf-8 label="リーフ 8" parent="node-6" y="100" x="55" /%}
{% node #nft label="NFTデータ" parent="leaf-3" y="100" x="-12" theme="blue" /%}

{% node #proof-1 label="リーフ 4" parent="nft" x="200" theme="mint" /%}
{% node #proof-2 label="ノード 3" parent="proof-1" x="90" theme="mint" /%}
{% node #proof-3 label="ノード 2" parent="proof-2" x="97" theme="mint" /%}
{% node #proof-legend label="証明" parent="proof-1" x="-6" y="-20" theme="transparent" /%}

{% edge from="node-1" to="root" fromPosition="top" toPosition="bottom" theme="blue" animated=true /%}
{% edge from="node-2" to="root" fromPosition="top" toPosition="bottom" theme="mint" animated=true /%}

{% edge from="node-3" to="node-1" fromPosition="top" toPosition="bottom" theme="mint" animated=true /%}
{% edge from="node-4" to="node-1" fromPosition="top" toPosition="bottom" theme="blue" animated=true /%}
{% edge from="node-6" to="node-2" fromPosition="top" toPosition="bottom" /%}
{% edge from="node-5" to="node-2" fromPosition="top" toPosition="bottom" /%}

{% edge from="leaf-1" to="node-3" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-2" to="node-3" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-4" to="node-4" fromPosition="top" toPosition="bottom" theme="mint" animated=true /%}
{% edge from="leaf-3" to="node-4" fromPosition="top" toPosition="bottom" theme="blue" animated=true /%}
{% edge from="leaf-5" to="node-5" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-6" to="node-5" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-7" to="node-6" fromPosition="top" toPosition="bottom" /%}
{% edge from="leaf-8" to="node-6" fromPosition="top" toPosition="bottom" /%}
{% edge from="nft" to="leaf-3" fromPosition="top" toPosition="bottom" theme="blue" animated=true label="ハッシュ" /%}

{% /diagram %}

このように、マークルツリーは、与えられた圧縮NFTが存在することを誰でも検証できるオンチェーン構造として機能します。これらは、非常にスケーラブルにするNFTデータを保存せずにこれを行います。

これは重要な質問をもたらします：NFTデータはどこに保存されているのでしょうか？

## Metaplex DAS API

新しい圧縮NFTをミントすると、そのデータがハッシュ化され、マークルツリーに新しいリーフとして追加されます。しかし、それだけではありません。さらに、NFT全体のデータは圧縮NFTを作成したトランザクションに保存されます。同様に、圧縮NFTが更新されると、その更新されたデータは、再度、変更ログとしてトランザクションに保存されます。そのため、そのデータを追跡するアカウントはありませんが、台帳内のすべての以前のトランザクションを見て、その情報を見つけることができます。

{% diagram %}

{% node #tx-1 label="トランザクション 1" /%}
{% node #tx-2 label="トランザクション 2" parent="tx-1" y="50" /%}
{% node #tx-3 label="トランザクション 3" parent="tx-2" y="50" /%}
{% node #tx-4 label="トランザクション 4" parent="tx-3" y="50" /%}
{% node #tx-5 label="トランザクション 5" parent="tx-4" y="50" /%}
{% node #tx-rest label="..." parent="tx-5" y="50" /%}

{% node #nft-1 label="初期NFTデータ" parent="tx-2" x="300" theme="blue" /%}
{% node #nft-2 label="NFTデータ変更ログ" parent="tx-3" x="300" theme="blue" /%}
{% node #nft-3 label="NFTデータ変更ログ" parent="tx-5" x="300" theme="blue" /%}

{% edge from="nft-1" to="tx-2" label="保存先" /%}
{% edge from="nft-2" to="tx-3" label="保存先" /%}
{% edge from="nft-3" to="tx-5" label="保存先" /%}

{% /diagram %}

1つのNFTのデータを取得するためだけに、毎回何百万ものトランザクションをクロールすることは、確実に最良のユーザー体験ではありません。したがって、圧縮NFTは、この情報をリアルタイムでインデックス化し、エンドユーザーからこれを抽象化するために一部のRPCに依存しています。圧縮NFTの取得を可能にする結果のRPC APIを**Metaplex DAS API**と呼びます。

すべてのRPCがDAS APIをサポートしているわけではないことに注意してください。そのため、アプリケーションで圧縮NFTを使用する際に適切なRPCを選択するために、["Metaplex DAS API RPC"](/ja/solana/rpcs-and-das)ページに興味があるかもしれません。

これについては、高度な["NFTデータの保存とインデックス化"](/ja/smart-contracts/bubblegum-v2/stored-nft-data)ガイドで詳しく説明しています。

## 機能

NFTデータがアカウント内に存在しないにもかかわらず、圧縮NFTに対してさまざまな操作を実行することは依然として可能です。これは、現在のNFTデータをリクエストし、そのハッシュ化されたリーフがマークルツリーで有効であることを確認することで可能になります。そのため、圧縮NFTで以下の操作を実行できます：

- 関連するコレクションを持つまたは持たない[cNFTのミント](/ja/smart-contracts/bubblegum-v2/mint-cnfts)。
- [cNFTの転送](/ja/smart-contracts/bubblegum-v2/transfer-cnfts)。
- [cNFTのデータまたはコレクションの更新](/ja/smart-contracts/bubblegum-v2/update-cnfts)。
- [cNFTのバーン](/ja/smart-contracts/bubblegum-v2/burn-cnfts)。
- [cNFTのデリゲート](/ja/smart-contracts/bubblegum-v2/delegate-cnfts)。
- [cNFTコレクションの検証と検証解除](/ja/smart-contracts/bubblegum-v2/collections)。
- [cNFTの作成者の検証と検証解除](/ja/smart-contracts/bubblegum-v2/verify-creators)。
- [cNFTの凍結と解凍](/ja/smart-contracts/bubblegum-v2/freeze-cnfts)。
- [cNFTをソウルバウンドにする](/ja/smart-contracts/bubblegum-v2/freeze-cnfts)。

## 次のステップ

圧縮NFTが高レベルでどのように機能し、Bubblegum V2の新機能について理解したので、圧縮NFTとの相互作用に使用できるさまざまな言語/フレームワークを列挙した[はじめに](/ja/smart-contracts/bubblegum-v2/sdk)ページをチェックすることをお勧めします。その後、さまざまな[機能ページ](/ja/smart-contracts/bubblegum-v2/create-trees)を使用して、cNFTで実行できる特定の操作について詳しく学ぶことができます。最後に、cNFTとマークルツリーの知識を深めるための[高度なガイド](/ja/smart-contracts/bubblegum-v2/concurrent-merkle-trees)も利用できます。

## FAQ

### Bubblegum V2とは何ですか？

Bubblegum V2は、SolanaでcNFT（圧縮NFT）を作成・管理するMetaplexのプログラムです。マークルツリーを使用してNFTデータを従来のNFTのわずかなコストで保存します。

### 圧縮NFTのミントにはいくらかかりますか？

コストはツリーサイズによって異なります。100万個のcNFTを保持するツリーはレントで約8.5 SOLかかり、各cNFTのコストは約0.00001 SOLとなり、標準的なNFTより桁違いに安くなります。

### Bubblegum V1とV2の違いは何ですか？

Bubblegum V2はフリーズ/解凍機能、ソウルバウンドNFT、MPL-Coreコレクション統合、ロイヤリティ強制、パーマネントデリゲート、新しいLeafSchemaV2を追加します。

### 圧縮NFTを使用するには特別なRPCが必要ですか？

はい。圧縮NFTには、cNFTデータのインデックスと取得のためにMetaplex DAS APIをサポートするRPCプロバイダーが必要です。互換性のあるプロバイダーについてはRPCプロバイダーページをご覧ください。

### 圧縮NFTはコレクションで使用できますか？

はい。Bubblegum V2はMPL-Coreコレクションを使用してcNFTをグループ化し、ロイヤリティ強制やフリーズデリゲートなどのコレクションレベルの機能を可能にします。

### cNFTの文脈でマークルツリーとは何ですか？

マークルツリーは、cNFTデータのハッシュをリーフとして保存するオンチェーンデータ構造です。完全なNFTデータをオンチェーンに保存することなく、NFTの所有権とデータの暗号学的検証を可能にします。

## Glossary

| Term | Definition |
|------|------------|
| **cNFT** | Compressed NFT — an NFT stored as a hashed leaf in a merkle tree rather than in a dedicated on-chain account |
| **Merkle Tree** | A binary tree data structure where each leaf is a hash of data and each parent node is a hash of its children, enabling efficient cryptographic verification |
| **Leaf** | A leaf node in the merkle tree representing one compressed NFT's hashed data (LeafSchemaV2) |
| **Proof** | A list of sibling hashes along the path from a leaf to the root, used to verify a cNFT exists in the tree |
| **Canopy** | Cached upper nodes of the merkle tree stored on-chain to reduce proof sizes in transactions |
| **DAS API** | Digital Asset Standard API — an RPC extension for indexing and fetching compressed NFT data from transaction history |
| **LeafSchemaV2** | The V2 data structure containing id, owner, delegate, nonce, data hash, creator hash, collection hash, asset data hash, and flags |
| **TreeConfig** | A PDA account derived from the merkle tree address that stores Bubblegum-specific configuration (creator, delegate, capacity, version) |
| **Bubblegum Tree** | The combination of a Merkle Tree account and its associated TreeConfigV2 PDA account |
| **Soulbound** | A non-transferable cNFT permanently bound to its owner's wallet, created via the permanent freeze delegate |
