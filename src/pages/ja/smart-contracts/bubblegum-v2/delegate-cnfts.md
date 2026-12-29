---
title: 圧縮NFTのデリゲート
metaTitle: 圧縮NFTのデリゲート - Bubblegum V2
description: Bubblegumで圧縮NFTをデリゲートする方法を学びます。
created: '01-15-2025'
updated: '12-21-2026'
keywords:
  - delegate NFT
  - NFT delegation
  - leaf delegate
  - approved operator
  - delegate authority
  - revoke delegate
about:
  - Compressed NFTs
  - NFT delegation
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: デリゲートはcNFTで何ができますか？
    a: リーフデリゲートは、所有者に代わってcNFTの転送、バーン、フリーズ/解凍を行うことができます。
  - q: デリゲートを取り消すにはどうすればよいですか？
    a: newLeafDelegateを所有者自身の公開鍵に設定してdelegate命令を呼び出します。これにより実質的にデリゲートが削除されます。
  - q: 転送後もデリゲートは維持されますか？
    a: いいえ。転送後、リーフデリゲートは自動的に新しい所有者にリセットされます。
---

## Summary

**圧縮NFTのデリゲート**では、所有者が別のアカウントに代わりにアクションを実行する権限を付与できます。このページでは、個々のcNFTでデリゲート権限を承認および取り消す方法について説明します。

- 所有者に代わってcNFTを転送、バーン、または凍結するためのリーフデリゲートを承認する
- 所有者自身のアドレスへ再デリゲートすることでデリゲートを取り消す
- デリゲート権限は転送後に自動的にリセットされる

圧縮NFTの所有者は、cNFTの所有権を保持したまま、別のアカウントにデリゲートできます。 {% .lead %}

これにより、デリゲートされたアカウント（**デリゲート権限**とも呼ばれます）は、所有者に代わってアクションを実行できます。これらのアクションは以下の通りです：

- [cNFTの転送](/ja/smart-contracts/bubblegum-v2/transfer-cnfts)：デリゲート権限は転送後にリセット（つまり新しい所有者に設定）されます。
- [cNFTのバーン](/ja/smart-contracts/bubblegum-v2/burn-cnfts)。
- [cNFTの凍結と解凍](/ja/smart-contracts/bubblegum-v2/freeze-cnfts)。

これらのアクションはそれぞれ、デリゲート権限を使用してそれらを実行する方法の例を提供します。通常、**リーフ所有者**アカウントの代わりに**リーフデリゲート**アカウントを署名者として提供するだけです。
圧縮NFTのデリゲート権限を承認・取り消しする方法を見てみましょう。

## デリゲート権限の承認

デリゲート権限を承認または置き換えるには、所有者が**デリゲート**命令を送信する必要があります。この命令は以下のパラメータを受け入れます：

- **リーフ所有者**：署名者としての圧縮NFTの現在の所有者。デフォルトではトランザクションの支払者です。
- **前のリーフデリゲート**：前のデリゲート権限（存在する場合）。そうでなければ、これは**リーフ所有者**に設定する必要があります。
- **新しいリーフデリゲート**：承認する新しいデリゲート権限。

さらに、この命令はBubblegumツリー上のリーフを置き換えるため、圧縮NFTの整合性を検証するためにより多くのパラメータを提供する必要があります。これらのパラメータはリーフを変更するすべての命令に共通であるため、[次のFAQ](/ja/smart-contracts/bubblegum-v2/faq#replace-leaf-instruction-arguments)でドキュメント化されています。幸いなことに、Metaplex DAS APIを使用してこれらのパラメータを自動的に取得するヘルパーメソッドを使用できます。

{% dialect-switcher title="圧縮NFTのデリゲート" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}

```ts
import { getAssetWithProof, delegateV2 } from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId, { truncateCanopy: true });
await delegateV2(umi, {
  ...assetWithProof,
  leafOwner,
  previousLeafDelegate: leafOwner.publicKey,
  newLeafDelegate: newDelegate,
  // A cNFT in a collection needs its collection hash, which the spread does not pass.
  collectionHash: assetWithProof.collection_hash,
}).sendAndConfirm(umi);
```

{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## デリゲート権限の取り消し

既存のデリゲート権限を取り消すには、所有者は単に自分自身を新しいデリゲート権限として設定する必要があります。

{% dialect-switcher title="圧縮NFTのデリゲート権限の取り消し" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}

```ts
import { getAssetWithProof, delegateV2 } from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId, {truncateCanopy: true});
await delegateV2(umi, {
  ...assetWithProof,
  leafOwner,
  previousLeafDelegate: currentDelegate,
  newLeafDelegate: leafOwner.publicKey,
  // A cNFT in a collection needs its collection hash, which the spread does not pass.
  collectionHash: assetWithProof.collection_hash,
}).sendAndConfirm(umi);
```

{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## Notes

- Delegate authority is reset to the new owner after a transfer. The new owner must re-delegate if needed.
- Only one leaf delegate can be active at a time per cNFT. Approving a new delegate replaces the previous one.
- To revoke a delegate, set the new delegate to the owner's own public key.

## FAQ

### デリゲートはcNFTで何ができますか？

リーフデリゲートは、所有者に代わってcNFTの転送、バーン、フリーズ/解凍を行うことができます。

### デリゲートを取り消すにはどうすればよいですか？

newLeafDelegateを所有者自身の公開鍵に設定してdelegate命令を呼び出します。これにより実質的にデリゲートが削除されます。

### 転送後もデリゲートは維持されますか？

いいえ。転送後、リーフデリゲートは自動的に新しい所有者にリセットされます。

## Glossary

| Term | Definition |
|------|------------|
| **Leaf Delegate** | An account authorized by the cNFT owner to perform transfer, burn, and freeze actions |
| **Delegate Authority** | The approved account that can act on behalf of the cNFT owner |
| **Previous Leaf Delegate** | The current delegate being replaced, or the owner if no delegate was previously set |
