---
title: 보안
metaTitle: 보안 | Developer Hub
description: 감사 및 취약점 보고 방법.
---

## 취약점 보고

취약점을 보고하기 위해 공개 GitHub Issue를 열지 마십시오. 대신 Metaplex 버그 바운티 프로그램에서 정한 제출 가이드라인을 따르십시오: [metaplex.foundation/bounty-program](https://www.metaplex.foundation/bounty-program).

## 감사

정기적인 자동 및 수동 보안 감사는 감사 파트너인 [Sec3](https://www.sec3.dev/), [Accretion](https://www.accretion.fi/), [OtterSec](https://osec.io)에 의해 정기적으로 수행됩니다.

자동 감사는 모든 PR에 대해 수행되며 메인 브랜치에 병합하기 전에 보안 이슈를 해결해야 합니다. 지속적인 수동 감사는 특정 임계값 이상의 변경 사항에 대해 시작되며 메인 브랜치에 병합하기 전에 보안 이슈를 해결해야 합니다.

[OShield](https://www.oshield.xyz) (이전 MadShield)는 많은 역사적 감사를 담당하고 있습니다.

아래에 자세히 설명된 대로 코드 또는 기능에 큰 변경 사항이 있을 때도 대규모 일회성 감사가 수행됩니다.

| 프로토콜              | 마지막 주요 일회성 감사 날짜 |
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

개발자 도구에 대해서는 감사 파트너가 정기적으로 수행하는 지속적인 자동 또는 수동 보안 감사가 없습니다. 그러나 감사는 제3자 Solana 생태계 개발자 또는 엔터티의 커뮤니티가 자체적으로 주문, 촉진 및 지불할 수 있습니다.

| 개발자 도구 | 마지막 감사 날짜 |
| --------------- | --------------- |
| Sugar CLI\*     | 2022-08-26      |

(\*) [OtterSec](https://osec.io)에서 감사
