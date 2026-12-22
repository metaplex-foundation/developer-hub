---
title: 압축된 NFT 동결 및 해동
metaTitle: 압축된 NFT 동결 및 해동 - Bubblegum V2
description: Bubblegum에서 압축된 NFT를 동결하고 해동하는 방법을 알아보세요.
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
  - q: 압축된 NFT를 동결하려면 어떻게 해야 하나요?
    a: cNFT의 리프 위임자 또는 컬렉션의 영구 동결 위임자가 서명한 freezeV2 명령을 사용하세요. 영구 동결 위임자에게는 리프 위임이 필요하지 않습니다. cNFT를 소유하고 있고 아직 리프 위임자가 없다면 delegateAndFreezeV2를 사용해 하나의 트랜잭션에서 위임과 동결을 함께 수행하세요.
  - q: 리프 위임자 동결과 영구 동결의 차이점은 무엇인가요?
    a: 리프 위임자 동결은 자산 수준으로 소유자가 먼저 위임해야 합니다. 영구 동결 위임자는 컬렉션 수준에서 작동하며 소유자 상호작용 없이 컬렉션의 모든 cNFT를 동결할 수 있습니다.
  - q: cNFT를 소울바운드(전송 불가능)로 만들려면 어떻게 해야 하나요?
    a: 영구 동결 위임자와 함께 setNonTransferableV2를 사용하세요. 컬렉션에는 PermanentFreezeDelegate 플러그인이 활성화되어 있어야 합니다.
  - q: 소울바운드 cNFT를 다시 전송 가능하게 만들 수 있나요?
    a: 아니요. setNonTransferableV2로 설정된 전송 불가 플래그는 영구적이며 되돌릴 수 없습니다.
---

## Summary

**Freezing and thawing compressed NFTs** controls transferability using Bubblegum V2's freeze instructions. This page covers freeze, delegate-and-freeze, thaw, thaw-and-revoke, and making cNFTs soulbound (non-transferable).

- Freeze a cNFT via a leaf delegate or permanent freeze delegate
- Delegate and freeze in a single transaction with delegateAndFreezeV2
- Thaw a frozen cNFT and optionally revoke the delegate in one step
- Make a cNFT permanently non-transferable (soulbound) with setNonTransferableV2

Bubblegum V2를 사용하면 압축된 NFT를 동결하고 해동할 수 있습니다. 이는 스테이킹과 같은 다양한 사용 사례에 유용합니다. {% .lead %}

## 압축된 NFT 동결

압축된 NFT를 동결하려면 리프 위임자 또는 컬렉션의 영구 동결 위임자가 서명한 `freezeV2` 명령어를 사용할 수 있습니다. 영구 동결 위임자에게는 리프 위임이 필요하지 않습니다. cNFT를 소유하고 있고 아직 리프 위임자가 없다면 아래의 `delegateAndFreezeV2`를 참조하세요. `freezeV2` 명령어는 다음과 같이 사용할 수 있습니다:

{% dialect-switcher title="리프 위임자로 압축된 NFT 동결" %}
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
  authority: leafDelegate, // 기본적으로 지불자로 설정됩니다
  leafDelegate: leafDelegate.publicKey,
  // cNFT가 컬렉션의 일부인 경우 컬렉션 주소를 전달합니다.
  //coreCollection: collectionSigner.publicKey,
}).sendAndConfirm(umi);
```
{% /totem %}
{% totem-accordion title="영구 동결 위임자로" %}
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

## 압축된 NFT 위임 및 동결

압축된 NFT를 동결하려면 `delegateAndFreezeV2` 명령어를 사용할 수 있습니다. 이 명령어는 다음과 같이 사용할 수 있습니다:

{% dialect-switcher title="압축된 NFT 위임 및 동결" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}
```js
import {
  getAssetWithProof,
  delegateAndFreezeV2,
} from '@metaplex-foundation/mpl-bubblegum';

// newLeafDelegate는 나중에 cNFT를 해동할 수 있는 publicKey여야 합니다.

const assetWithProof = await getAssetWithProof(umi, assetId);
await delegateAndFreezeV2(umi, {
  ...assetWithProof,
  leafOwner: umi.identity,
  // The cNFT's current leaf delegate, which is the owner when none is set.
  previousLeafDelegate: assetWithProof.leafDelegate,
  newLeafDelegate,
  // A cNFT in a collection needs its collection hash, which the spread does not pass.
  collectionHash: assetWithProof.collection_hash,
}).sendAndConfirm(umi);

```
{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## 압축된 NFT 해동

압축된 NFT를 해동하려면 `thawV2` 명령어를 사용할 수 있습니다. 이 명령어는 다음과 같이 사용할 수 있습니다:

{% dialect-switcher title="리프 위임자로 압축된 NFT 해동" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}
```js
import {
  getAssetWithProof,
  thawV2,
} from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId);
// delegateAuthority는 cNFT의 위임 권한으로 승인된 서명자여야 합니다.
await thawV2(umi, {
  ...assetWithProof,
  authority: delegateAuthority,
  // If the cNFT is part of a collection, pass the collection address.
  //coreCollection: collectionSigner.publicKey,
}).sendAndConfirm(umi);
```
{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

영구 동결 위임자가 cNFT를 동결했다면 해당 위임자가 다음과 같이 해동할 수 있습니다:

{% dialect-switcher title="영구 동결 위임자로 압축된 NFT 해동" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}
```js
import {
  getAssetWithProof,
  thawV2,
} from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId);
await thawV2(umi, {
  ...assetWithProof,
  authority: permanentFreezeDelegate,
  coreCollection: collectionSigner.publicKey,
}).sendAndConfirm(umi);
```
{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## 해동 및 위임 권한 취소

해동과 위임 권한 취소를 동시에 하려면 `thawAndRevokeV2` 명령어를 사용할 수 있습니다. 이 명령어는 다음과 같이 사용할 수 있습니다:

{% dialect-switcher title="해동 및 위임 권한 취소" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}
```js
import {
  getAssetWithProof,
  thawAndRevokeV2,
} from '@metaplex-foundation/mpl-bubblegum';

// delegateAuthority는 cNFT의 위임 권한으로 승인된 서명자여야 합니다.
const assetWithProof = await getAssetWithProof(umi, assetId);
await thawAndRevokeV2(umi, {
  ...assetWithProof,
  leafDelegate: delegateAuthority,
  // A cNFT in a collection needs its collection hash, which the spread does not pass.
  collectionHash: assetWithProof.collection_hash,
}).sendAndConfirm(umi);
```
{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## cNFT를 소울바운드로 만들기
cNFT를 소울바운드로 만들려면 cNFT가 [`permanentFreezeDelegate`](/ko/smart-contracts/core/plugins/permanent-freeze-delegate) 플러그인이 있는 [mpl-core 컬렉션](/ko/smart-contracts/core/collections)의 일부여야 합니다. `setNonTransferableV2` 명령어를 사용하여 cNFT를 양도 불가능하게 만들 수 있습니다.

{% dialect-switcher title="cNFT를 소울바운드로 만들기" %}
{% dialect title="JavaScript" id="js" %}
{% totem %}
```js
import {
  getAssetWithProof,
  setNonTransferableV2,
} from '@metaplex-foundation/mpl-bubblegum';

const assetWithProof = await getAssetWithProof(umi, assetId);

await setNonTransferableV2(umi, {
    ...assetWithProof,
    authority, // 컬렉션의 영구 동결 위임자
    coreCollection: collection.publicKey,
}).sendAndConfirm(umi);
```
{% /totem %}
{% /dialect %}
{% /dialect-switcher %}

## Notes

- `freezeV2` accepts the cNFT's leaf delegate or the collection's permanent freeze delegate. A permanent freeze delegate needs no leaf delegation. An owner whose cNFT has no leaf delegate yet can delegate and freeze it in one transaction with `delegateAndFreezeV2`.
- `getAssetWithProof` takes the collection hash and the flags of a cNFT from the DAS response, so use a DAS provider that returns the Bubblegum V2 fields.
- The permanent freeze delegate operates at the collection level and requires the `PermanentFreezeDelegate` plugin on the collection.
- Soulbound (non-transferable) status set by `setNonTransferableV2` is **permanent** and cannot be reversed.
- Frozen cNFTs cannot be transferred or burned by the owner. Only the freeze authority can thaw them.

## FAQ

### 압축된 NFT를 동결하려면 어떻게 해야 하나요?

cNFT의 리프 위임자 또는 컬렉션의 영구 동결 위임자가 서명한 freezeV2 명령을 사용하세요. 영구 동결 위임자에게는 리프 위임이 필요하지 않습니다. cNFT를 소유하고 있고 아직 리프 위임자가 없다면 delegateAndFreezeV2를 사용해 하나의 트랜잭션에서 위임과 동결을 함께 수행하세요.

### 리프 위임자 동결과 영구 동결의 차이점은 무엇인가요?

리프 위임자 동결은 자산 수준으로 소유자가 먼저 위임해야 합니다. 영구 동결 위임자는 컬렉션 수준에서 작동하며 소유자 상호작용 없이 컬렉션의 모든 cNFT를 동결할 수 있습니다.

### cNFT를 소울바운드(전송 불가능)로 만들려면 어떻게 해야 하나요?

영구 동결 위임자와 함께 setNonTransferableV2를 사용하세요. 컬렉션에는 PermanentFreezeDelegate 플러그인이 활성화되어 있어야 합니다.

### 소울바운드 cNFT를 다시 전송 가능하게 만들 수 있나요?

아니요. setNonTransferableV2로 설정된 전송 불가 플래그는 영구적이며 되돌릴 수 없습니다.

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
