---
title: 圧縮NFTの凍結と解凍
metaTitle: 圧縮NFTの凍結と解凍 - Bubblegum V2
description: Bubblegumで圧縮NFTを凍結・解凍する方法を学びます。
created: '01-15-2025'
updated: '12-21-2026'
keywords:
  - freeze NFT
  - thaw NFT
  - soulbound NFT
  - non-transferable NFT
  - permanent freeze
  - freezeV2
  - delegateAndFreezeV2
about:
  - Compressed NFTs
  - NFT freezing
  - Soulbound tokens
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: 圧縮NFTを凍結するにはどうすればよいですか？
    a: cNFTのリーフデリゲート、またはコレクションのパーマネントフリーズデリゲートの署名でfreezeV2命令を使用します。パーマネントフリーズデリゲートの場合、リーフデリゲートへの委任は不要です。cNFTを所有していてリーフデリゲートがまだいない場合は、delegateAndFreezeV2を使用して1つのトランザクションでデリゲートと凍結を行います。
  - q: リーフデリゲートによる凍結とパーマネントフリーズの違いは何ですか？
    a: リーフデリゲートによる凍結はアセットレベルで、所有者が先にデリゲートする必要があります。パーマネントフリーズデリゲートはコレクションレベルで動作し、所有者の操作なしにコレクション内の任意のcNFTを凍結できます。
  - q: cNFTをソウルバウンド（転送不可）にするにはどうすればよいですか？
    a: パーマネントフリーズデリゲートを指定してsetNonTransferableV2を使用します。コレクションにはPermanentFreezeDelegateプラグインが有効になっている必要があります。
  - q: ソウルバウンドのcNFTを再び転送可能にできますか？
    a: いいえ。setNonTransferableV2によって設定された転送不可フラグは永続的で、元に戻すことはできません。
---

## Summary

**Freezing and thawing compressed NFTs** controls transferability using Bubblegum V2's freeze instructions. This page covers freeze, delegate-and-freeze, thaw, thaw-and-revoke, and making cNFTs soulbound (non-transferable).

- Freeze a cNFT via a leaf delegate or permanent freeze delegate
- Delegate and freeze in a single transaction with delegateAndFreezeV2
- Thaw a frozen cNFT and optionally revoke the delegate in one step
- Make a cNFT permanently non-transferable (soulbound) with setNonTransferableV2

Bubblegum V2では、圧縮NFTを凍結・解凍できます。これはステーキングなどのさまざまなユースケースに役立ちます。 {% .lead %}

## 圧縮NFTの凍結

圧縮NFTを凍結するには、リーフデリゲートまたはコレクションのパーマネントフリーズデリゲートの署名で`freezeV2`命令を使用できます。パーマネントフリーズデリゲートの場合、リーフデリゲートへの委任は不要です。cNFTを所有していてリーフデリゲートがまだいない場合は、`delegateAndFreezeV2`を使用すると1つのトランザクションでデリゲートと凍結を行えます。`freezeV2`命令は次のように使用できます：

{% dialect-switcher title="リーフデリゲートとして圧縮NFTを凍結" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}
```js
import {
  getAssetWithProof,
  freezeV2,
} from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId);
await freezeV2(umi, {
  ...assetWithProof,
  authority: leafDelegate, // これはデフォルトで支払者になります
  leafDelegate: leafDelegate.publicKey,
  // cNFTがコレクションの一部である場合、コレクションアドレスを渡します。
  //coreCollection: collectionSigner.publicKey,
}).sendAndConfirm(umi);
```
{% /totem %}
{% totem-accordion title="永続凍結デリゲートとして" %}
```js
import {
  getAssetWithProof,
  freezeV2,
} from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId);
await freezeV2(umi, {
  ...assetWithProof,
  authority: permanentFreezeDelegate,
  coreCollection: collectionSigner.publicKey,
}).sendAndConfirm(umi);
```
{% /totem-accordion %}
{% /dialect %}
{% /dialect-switcher %}

## Notes

- `freezeV2` accepts the cNFT's leaf delegate or the collection's permanent freeze delegate. A permanent freeze delegate needs no leaf delegation. An owner whose cNFT has no leaf delegate yet can delegate and freeze it in one transaction with `delegateAndFreezeV2`.
- `getAssetWithProof` takes the collection hash and the flags of a cNFT from the DAS response, so use a DAS provider that returns the Bubblegum V2 fields.
- The permanent freeze delegate operates at the collection level and requires the `PermanentFreezeDelegate` plugin on the collection.
- Soulbound (non-transferable) status set by `setNonTransferableV2` is **permanent** and cannot be reversed.
- Frozen cNFTs cannot be transferred or burned by the owner. Only the freeze authority can thaw them.

## FAQ

### 圧縮NFTを凍結するにはどうすればよいですか？

cNFTのリーフデリゲート、またはコレクションのパーマネントフリーズデリゲートの署名でfreezeV2命令を使用します。パーマネントフリーズデリゲートの場合、リーフデリゲートへの委任は不要です。cNFTを所有していてリーフデリゲートがまだいない場合は、delegateAndFreezeV2を使用して1つのトランザクションでデリゲートと凍結を行います。

### リーフデリゲートによる凍結とパーマネントフリーズの違いは何ですか？

リーフデリゲートによる凍結はアセットレベルで、所有者が先にデリゲートする必要があります。パーマネントフリーズデリゲートはコレクションレベルで動作し、所有者の操作なしにコレクション内の任意のcNFTを凍結できます。

### cNFTをソウルバウンド（転送不可）にするにはどうすればよいですか？

パーマネントフリーズデリゲートを指定してsetNonTransferableV2を使用します。コレクションにはPermanentFreezeDelegateプラグインが有効になっている必要があります。

### ソウルバウンドのcNFTを再び転送可能にできますか？

いいえ。setNonTransferableV2によって設定された転送不可フラグは永続的で、元に戻すことはできません。

## Glossary

| Term | Definition |
|------|------------|
| **freezeV2** | Instruction that freezes a cNFT, preventing transfers until thawed |
| **thawV2** | Instruction that unfreezes a cNFT, allowing transfers again |
| **delegateAndFreezeV2** | Instruction that delegates to a leaf delegate and freezes the cNFT in one transaction |
| **thawAndRevokeV2** | Instruction that thaws a cNFT and revokes the delegate authority in one transaction |
| **setNonTransferableV2** | Instruction that permanently makes a cNFT non-transferable (soulbound) |
| **Permanent Freeze Delegate** | A collection-level authority that can freeze/thaw any cNFT without owner consent |
| **Soulbound** | A non-transferable cNFT permanently bound to its owner's wallet |
