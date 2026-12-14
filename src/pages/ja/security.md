---
title: セキュリティ
metaTitle: セキュリティ | Developer Hub
description: 監査と脆弱性の報告方法。
---

## 脆弱性の報告

脆弱性を報告するためにパブリックGitHub Issueを開かないでください。代わりに、Metaplexバグバウンティプログラムが定める提出ガイドラインに従ってください：[metaplex.foundation/bounty-program](https://www.metaplex.foundation/bounty-program)。

## 監査

継続的な自動および手動セキュリティ監査は、監査パートナーである[Sec3](https://www.sec3.dev/)、[Accretion](https://www.accretion.fi/)、および[OtterSec](https://osec.io)によって定期的に実行されています。

自動監査はすべてのPRに対して実行され、メインブランチにマージする前にセキュリティ問題を解決する必要があります。継続的な手動監査は特定の閾値を超える変更に対して開始され、メインブランチにマージする前にセキュリティ問題を解決する必要があります。

[OShield](https://www.oshield.xyz)（旧MadShield）は、私たちの歴史的監査の多くを担当しています。

大規模な1回限りの監査は、以下に詳述されているように、コードや機能に大きな変更がある場合にも実行されます。

| プロトコル              | 最後の主要な1回限り監査日 |
| --------------------- | ----------------------------- |
| Core                  | 2024-05-06                    |
| Token Metadata        | 2025-11-08                    |
| Inscriptions          | 2024-01-16                    |
| Bubblegum/Compression | 2025-05-12                    |
| Trifle/Fusion         | 2023-04-13                    |
| Candy Machine V3      | 2022-11-01                    |
| Candy Machine V2      | 2022-11-01                    |
| Auction House         | 2022-10-24                    |
| Gumdrop               | 2022-05-16                    |

私たちの開発者ツールに対して、監査パートナーによって定期的に実行される継続的な自動・手動セキュリティ監査はありません。ただし、監査は第三者のSolanaエコシステム開発者やエンティティのコミュニティによって独自に注文、促進、および支払いが行われる場合があります。

| 開発者ツール | 最後の監査日 |
| --------------- | --------------- |
| Sugar CLI\*     | 2022-08-26      |

(\*) [OtterSec](https://osec.io)によって監査
