---
title: プロトコル手数料
metaTitle: プロトコル手数料 | Developer Hub
description: Metaplexプロダクトのオンチェーン手数料の詳細。
updated: '09-29-2026'
---

Metaplexプロトコルには現在、以下の手数料が含まれています： 2026年9月29日時点の手数料です。

{% totem %}

{% totem-accordion title="Genesis" %}

ボンディングカーブ、Launch Pool、Presale の各ローンチと、グラデュエーション後の Raydium CPMMプールでの取引にかかる手数料。

{% protocol-fees program="genesis" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Core" %}

ミンターが支払います（通常は新しいドロップをミントする個々のコレクターです）。プリントエディションを作成するものなど、NFTを「作成」するすべてのインストラクションが含まれます。

Coreのプロトコル手数料は、別の手数料アカウントに送金されるのではなく、Assetアカウント自体に預け入れられます。Metaplexの手数料コレクターは定期的に`collect`命令を呼び出し、Assetアカウントのレント免除最低額を超えるすべてのラマポートをプロトコル手数料の受取先に回収します。そのため、Core Assetのアドレスに送金されたSOLはプロトコル手数料として扱われ、回収されます。Core AssetアカウントにSOLを保管しないでください。Assetのウォレットとしては、Assetから派生した別のアドレスである[Asset Signer PDA](/ja/smart-contracts/core/execute-asset-signing)を使用してください。

{% protocol-fees program="core" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Bubblegum v2" %}

改良された機能と柔軟性を備えた圧縮NFT。

{% protocol-fees program="bubblegum-v2" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Token Metadata" %}

ミンターが支払います（通常は新しいドロップをミントする個々のコレクターです）。または、クリエイターは最大限の構成可能性と低いミントコストを求めてCore（次世代NFT）、またはBubblegum（圧縮NFT）の使用を検討できます。

{% protocol-fees program="token-metadata" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-3643" %}

発行、ライフサイクルイベント、ホルダーアクティベーション時に発行者が支払う定額手数料。

{% protocol-fees program="mpl-3643" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-Distro" %}

Merkle クレームが成功したとき、クレームトランザクションの支払者が支払います。

{% protocol-fees program="mpl-distro" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Hydra" %}

ファンアウトウォレットへの新しい流入額ごとに一定割合が差し引かれ、残りがメンバー間で分配されます。手数料はMetaplexの手数料オーソリティがプロトコルトレジャリーに回収するまで、ファンアウトの保有アカウントに保管されます。

{% protocol-fees program="hydra" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Bubblegum v1（レガシー）" %}

オリジナルの圧縮NFTプログラム。

{% protocol-fees program="bubblegum" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-Hybrid" %}

トークンとNFTを交換する個人が支払います。

{% protocol-fees program="mpl-hybrid" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Fusion (Trifle)" %}

結合、分割、制約編集操作のためのコンポーザブルNFT手数料。

{% protocol-fees program="fusion" showTitle=false /%}

{% /totem-accordion %}

{% /totem %}

## よくある質問

### 手数料の金額は時間の経過とともに変更されますか？

Metaplex Foundationは手数料に関するコミュニティのフィードバックを継続的に監視しており、時間の経過とともに手数料の金額を変更する可能性があります。私たちの目標は、手数料を最小限に抑制し、プロトコルの成長と使用を促進することです。

### Metaplexプロトコル手数料はどのように使用されますか？

すべてのプロトコル手数料は、Metaplexエコシステムの研究、開発、採用を促進するために設立された非営利団体であるMetaplex Foundationの目的を推進するために使用されます。現在、プロトコル手数料の50%が$MPLXに変換され、Metaplex DAOトレジャリーに拠出されます。残りの50%はMetaplex Foundationの運営のために確保されます。
