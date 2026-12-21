---
title: FAQ
metaTitle: FAQ | Token Metadata
description: Token Metadataについてよく聞かれる質問
---

## `getProgramAccounts`を使用して、`creators`配列の後にあるフィールドでMetadataアカウントをフィルタリングするにはどうすればよいですか？

[RPC APIの`getProgramAccounts`メソッド](https://docs.solana.com/developing/clients/jsonrpc-api#getprogramaccounts)を使用する場合、`memcmp`フィルターを使用してフィールドでアカウントをフィルタリングしたい場合がよくあります。

`memcmp`フィルターはバイト配列を比較するため、このアプローチではアカウントのデータ構造の知識が必要です。さらに、そのデータ構造の長さが固定されている必要があります。これにより、すべての単一アカウントで探しているフィールドの位置を見つけることができます。

残念ながら、**Metadata Account**の`creators`フィールドは、1から5人の作成者を含むことができるベクターです。これは、その後のすべてのフィールドの位置が、アカウントが持つ作成者の数に依存することを意味します。

破壊的変更を追加せずにアカウントに新しいフィールドを追加するには、アカウントにオプションフィールドを追加する必要があります。これは残念ながら、Metadata Accountに追加する可能性のある新機能が`creators`フィールドの後になり、したがって`getProgramAccounts`を介してフィルタリングするのが困難になることを意味します。

この問題を解決する方法がいくつかあります：

- フィルタリングしようとしているすべての単一アカウントが**同じ数の作成者**を持っている場合、次のフィールドのオフセットを見つけることができます。これは、`creators`オフセットに`4 + 34 * n`を追加することで行えます。ここで`n`は固定の作成者数であり、`4`はベクターの長さを保存するために4バイトが使用されるためです。これにより、`creators`フィールドの後に存在する固定長のすべてのフィールドについてブロックが解除されます。残念ながら、別のベクターやオプションフィールドなど、別の可変サイズフィールドに到達するとすぐに問題が再発します。したがって、この解決策は、フィルタリングしようとしているフィールドの前にあるすべての可変フィールドの正確な長さがわかっている場合にのみ有効です。
- 別の解決策は、**トランザクションをクロールして探しているアカウントを見つける**ことです。このアプローチは少し複雑で、ニーズに合うカスタム手順を実装する必要があります。例えば、`getSignaturesForAddress`を使用してアカウントに関連付けられたすべてのトランザクションを取得し、それぞれに`getTransaction`を使用してトランザクションデータにアクセスしてから、使用例に重要なものをフィルタリングできます。このアプローチは、新しいものに代わって廃止される可能性のある命令に依存する可能性があるため、最も将来性のある解決策ではない可能性があることも考慮に値します。
- 最後に、**最も堅牢な解決策は、[Geyser Plugin](https://docs.solana.com/developing/plugins/geyser-plugins)を使用して探しているデータをインデックス化することです**。これには現在かなりのセットアップが必要ですが、Solanaブロックチェーンのデータをミラーする信頼性の高いデータストアになります。フィルタリングの問題を解決するだけでなく、データにアクセスするための非常に便利で効率的な方法も提供します。

## コレクションでMetadataアカウントをフィルタリングするにはどうすればよいですか？

上記の質問で述べたように、`creators`配列の後に存在するフィールドでフィルタリングすることは、固定サイズのフィールドではないため困難なタスクです。コレクションミントを取得する最も高速で簡単な方法としてDASの使用をお勧めします。チェーンから直接データを取得したい場合は以下の方法を使用できますが、コレクション内のすべてのNFTを取得する3つの異なる方法を示す[ガイド](/ja/smart-contracts/token-metadata/guides/get-by-collection)があります。

## Soulbound Assetを作成するにはどうすればよいですか？

{% callout type="note" %}
新しいプロジェクトでは、よりシンプルで効率的なアプローチを提供する[Metaplex Core](/smart-contracts/core)をSoulbound NFTに使用することをお勧めします。詳細については、[Soulbound NFT Assetの作成ガイド](/smart-contracts/core/guides/create-soulbound-nft-asset)をご覧ください。
{% /callout %}

Token Metadataでは、Soulbound Assetを作成できます。これを達成する最良の方法は、`non-transferrable` Token拡張機能とともに、基本SPLトークンとしてToken22を使用することです。

{% totem %}
{% totem-accordion title="コード例を表示" %}

{% code-tabs-imported from="token-metadata/soulbound" frameworks="umi,kit" /%}

{% /totem-accordion %}
{% /totem %}

TokenKeg SPLトークンを使用する必要がある場合は、pNFTの[Locked Transfer Delegate](/smart-contracts/token-metadata/delegates#locked-transfer-delegate-pnft-only)を使用してSoulbound Assetを作成し、そのpNFTをロックすることができます。ただし、これにより所有者がpNFTを転送するだけでなく、バーンすることもできなくなることに注意してください。これが、Soulbound AssetにはToken22トークンの使用を推奨する理由です。

## Mint AuthorityとFreeze AuthorityがEdition PDAに転送されるのはなぜですか？

これは、トークンプログラムが空でないMint AuthorityやFreeze AuthorityでMintアカウントを閉じることを許可しないためです。プログラムがトークンまたはMintアカウントを閉じ、そのレントをレント受益者に返したい場合、Authority権限をプログラムが制御するPDAに転送する必要があります。

これにより、プログラムは後でこれらの権限を取り消すことができ、トークンプログラムがアカウントを閉じることを許可します。

## Token MetadataでToken-2022を使用できますか？

はい！Token Metadataは、従来のTokenプログラムとToken-2022の両方をサポートしています。Token-2022を使用する場合、追加機能やToken拡張機能にアクセスできます。

主な違いは、Token-2022使用時に`splTokenProgram`パラメーターでToken-2022プログラムIDを指定する必要があることです：

```ts
const SPL_TOKEN_2022_PROGRAM_ID = publicKey(
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
);

// Token-2022でNFTを作成
await createV1(umi, {
  mint,
  name: 'My Token-2022 NFT',
  uri: 'https://example.com/my-nft.json',
  sellerFeeBasisPoints: percentAmount(5.5),
  splTokenProgram: SPL_TOKEN_2022_PROGRAM_ID, // Token-2022プログラムIDを指定
}).sendAndConfirm(umi);
```

## 非推奨の命令はどこで見つけられますか？

Token Metadataプログラムの命令の一部は、何度かの改訂を経て、新しい命令に置き換えられ非推奨になりました。非推奨の命令はプログラム上では引き続き利用できますが、プログラムを操作する推奨の方法ではなくなったため、Developer Hubではドキュメント化されていません。非推奨の命令を探している場合は、Token Metadataプログラムのリポジトリで確認できます。一覧は次のとおりです：

- [CreateMetadataAccountV3](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L448)は[CreateV1](/ja/smart-contracts/token-metadata/mint#ミントアカウントとメタデータアカウントの作成)に置き換えられました。
- [UpdateMetadataAccountV2](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L241)は[CreateV1](/ja/smart-contracts/token-metadata/mint#ミントアカウントとメタデータアカウントの作成)に置き換えられました。
- [UpdatePrimarySaleHappenedViaToken](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L112)
- [SignMetadata](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L146) 代わりに[Verify](/ja/smart-contracts/token-metadata/collections)を使用してください。
- [RemoveCreatorVerification](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L388) 代わりに[Unverify](/ja/smart-contracts/token-metadata/collections#未検証)を使用してください。
- [CreateMasterEditionV3](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L267)は[CreateV1](/ja/smart-contracts/token-metadata/mint#ミントアカウントとメタデータアカウントの作成)に置き換えられました。この命令を引き続き呼び出す場合は、Metadataアカウントを書き込み可能として渡してください。プログラムはそのアカウントにアセットのトークン標準を`NonFungible`として設定するため、アカウントが読み取り専用の場合は`MasterEditionIsNotMutable`（203）エラーで失敗します。
- [MintNewEditionFromMasterEditionViaToken](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L202)は[CreateV1](/ja/smart-contracts/token-metadata/mint#ミントアカウントとメタデータアカウントの作成)に置き換えられました。
- [ConvertMasterEditionV1ToV2](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L210)
- [PuffMetadata](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L236)
- [VerifyCollection](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L278) 代わりに[Verify](/ja/smart-contracts/token-metadata/collections)を使用してください。
- [SetAndVerifyCollection](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L367) 代わりに[Verify](/ja/smart-contracts/token-metadata/collections)を使用してください。
- [UnverifyCollection](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L334) 代わりに[Unverify](/ja/smart-contracts/token-metadata/collections#未検証)を使用してください。
- [Utilize](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L296) - use機能は非推奨になりました。
- [ApproveUseAuthority](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L311) - use機能は非推奨になりました。
- [RevokeUseAuthority](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L324) - use機能は非推奨になりました。
- [ApproveCollectionAuthority](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L346) 代わりに[Delegate](/ja/smart-contracts/token-metadata/delegates)を使用してください。
- [RevokeCollectionAuthority](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L354) 代わりに[Revoke](/ja/smart-contracts/token-metadata/delegates)を使用してください。
- [FreezeDelegatedAccount](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L375)
- [ThawDelegatedAccount](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L383)
- [BurnNft](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L399)は[Burn](/ja/smart-contracts/token-metadata/burn)に置き換えられました。
- [BurnEditionNft](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L487)は[Burn](/ja/smart-contracts/token-metadata/burn)に置き換えられました。
- [VerifySizedCollectionItem](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L411) サイズ付きコレクションは非推奨になりました。
- [SetAndVerifySizedCollectionItem](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L437) サイズ付きコレクションは非推奨になりました。
- [UnverifySizedCollectionItem](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L423) サイズ付きコレクションは非推奨になりました。
- [SetCollectionSize](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L456) サイズ付きコレクションは非推奨になりました。
- [SetTokenStandard](https://github.com/metaplex-foundation/mpl-token-metadata/blob/d1a13273cb23c033bda97b4d47b9731b51ef5a2f/programs/token-metadata/program/src/instruction/mod.rs#L464) TokenStandardは自動的に設定されるようになりました。
