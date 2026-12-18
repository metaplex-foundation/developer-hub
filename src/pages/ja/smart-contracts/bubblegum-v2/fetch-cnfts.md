---
title: 圧縮NFTの取得
metaTitle: 圧縮NFTの取得 - Bubblegum V2
description: Bubblegumで圧縮NFTを取得する方法を学びます。
created: '01-15-2025'
updated: '10-01-2026'
keywords:
  - fetch compressed NFT
  - read cNFT
  - DAS API
  - digital asset standard
  - getAsset
  - getAssetProof
  - getAssetsByOwner
about:
  - Compressed NFTs
  - DAS API
  - NFT indexing
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: どのRPCプロバイダーがDAS APIをサポートしていますか？
    a: 維持されているリストについてはRPCプロバイダーページをご参照ください。Helius、Triton、ShyftなどのメジャープロバイダーがDAS APIをサポートしています。
  - q: 圧縮NFTのアセットIDを取得するにはどうすればよいですか？
    a: マークルツリーのアドレスとリーフインデックスがわかる場合はfindLeafAssetIdPdaを使用します。そうでなければ、getAssetsByOwnerまたはgetAssetsByGroupを使用してアセットとそのIDを検索します。
  - q: getAssetとgetAssetProofの違いは何ですか？
    a: getAssetはcNFTのメタデータ、所有権、圧縮情報を返します。getAssetProofは転送、バーン、更新などの書き込み操作に必要なマークルプルーフを返します。
---

## Summary

**Fetching compressed NFTs** retrieves cNFT data and proofs using the Metaplex DAS API. This page covers the DAS API setup, asset IDs, fetching individual and multiple cNFTs, and retrieving proofs.

- Install and configure the Metaplex DAS API SDK
- Fetch individual cNFTs using getAsset and their proofs using getAssetProof
- Fetch multiple cNFTs by owner or by collection
- Derive Leaf Asset IDs from merkle tree addresses and leaf indices

[概要](/ja/smart-contracts/bubblegum#metaplex-das-api)ページで述べたように、圧縮NFTは通常のNFTのようにオンチェーンアカウント内に保存されるのではなく、それらを作成し更新したトランザクションにログされます。 {% .lead %}

そのため、圧縮NFTの取得を容易にするために特別なインデクサーが作成されました。このインデックス化されたデータは、**Metaplex DAS API**と呼ぶSolana RPCメソッドの拡張を通じて利用できます。実際、DAS APIは任意の**デジタルアセット**を取得できます。これは圧縮NFT、通常のNFT、またはFungibleアセットでもかまいません。

すべてのRPCがDAS APIをサポートしているわけではないため、圧縮NFTを扱う予定がある場合は、RPCプロバイダーを慎重に選択する必要があります。Metaplex DAS APIをサポートするすべてのRPCのリストを[専用ページ](/ja/solana/rpcs-and-das)で維持していることに注意してください。

このページでは、Metaplex DAS APIを使用して圧縮NFTを取得する方法を学習します。

## Metaplex DAS API SDKのインストール

Metaplex DAS APIをサポートするRPCプロバイダーを選択したら、特別なRPCメソッドを送信して圧縮NFTを取得できます。ただし、私たちのSDKは、ヘルパーメソッドを提供することでDAS APIを開始するより便利な方法を提供します。SDKを使用してMetaplex DAS APIを開始するには、以下の手順に従ってください。

{% totem %}

{% dialect-switcher title="Metaplex DAS APIを開始" %}
{% dialect title="JavaScript" id="js" %}

{% totem-prose %}
Umiを使用する場合、Metaplex DAS APIプラグインは`mplBubblegum`プラグイン内に自動的にインストールされます。そのため、すでに準備完了です！

`mplBubblegum`プラグイン全体をインポートせずに_のみ_DAS APIプラグインを使用したい場合は、Metaplex DAS APIプラグインを直接インストールできます：

```sh
npm install @metaplex-foundation/digital-asset-standard-api
```

その後、Umiインスタンスでライブラリを登録します：

```ts
import { dasApi } from '@metaplex-foundation/digital-asset-standard-api';

umi.use(dasApi());
```
{% /totem-prose %}
{% /dialect %}
{% /dialect-switcher %}
{% /totem %}

## Notes

- Not all RPC providers support the DAS API. Check the [RPC Providers](/ja/solana/rpcs-and-das) page for compatible options.
- The DAS API plugin is automatically included when you install `mplBubblegum` — no separate installation needed.
- Proofs fetched via `getAssetProof` may become stale if the tree is modified. Always fetch fresh proofs before performing write operations.
- コレクションから販売者手数料を継承するBubblegum V2 cNFTでは、DASは `royalty.basis_points` / `creators` にコレクション料率を、`royalty.basis_points_raw` / `creators_raw` にリーフセンチネルを置きます。まだ継承ロイヤリティに対応していないDASプロバイダーは、代わりに `royalty.basis_points: 65535`（655.35%のロイヤリティ）を返し、`creators` は空になります。[継承ロイヤリティ未対応のDASプロバイダーからのレスポンス](/ja/smart-contracts/bubblegum-v2/reading-inherited-royalties#unsupported-das)を参照してください。

## FAQ

### どのRPCプロバイダーがDAS APIをサポートしていますか？

維持されているリストについてはRPCプロバイダーページをご参照ください。Helius、Triton、ShyftなどのメジャープロバイダーがDAS APIをサポートしています。

### 圧縮NFTのアセットIDを取得するにはどうすればよいですか？

マークルツリーのアドレスとリーフインデックスがわかる場合はfindLeafAssetIdPdaを使用します。そうでなければ、getAssetsByOwnerまたはgetAssetsByGroupを使用してアセットとそのIDを検索します。

### getAssetとgetAssetProofの違いは何ですか？

getAssetはcNFTのメタデータ、所有権、圧縮情報を返します。getAssetProofは転送、バーン、更新などの書き込み操作に必要なマークルプルーフを返します。

## Glossary

| Term | Definition |
|------|------------|
| **DAS API** | Digital Asset Standard API — an RPC extension for fetching compressed and standard NFT data |
| **Asset ID** | A unique identifier for an NFT. For cNFTs, it is a PDA derived from the merkle tree and leaf index |
| **Leaf Asset ID** | The PDA-based identifier specific to compressed NFTs, derived from tree address and leaf index |
| **getAsset** | DAS API method that returns metadata, ownership, and compression info for a digital asset |
| **getAssetProof** | DAS API method that returns the merkle proof and root needed for write operations on a cNFT |
| **getAssetsByOwner** | DAS API method that returns all assets owned by a given wallet address |
| **getAssetsByGroup** | DAS API method that returns all assets in a given group (e.g., collection) |
