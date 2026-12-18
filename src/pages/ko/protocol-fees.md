---
title: 프로토콜 수수료
metaTitle: 프로토콜 수수료 | Developer Hub
description: Metaplex 제품의 온체인 수수료 세부 정보.
updated: '09-29-2026'
---

Metaplex 프로토콜은 현재 다음 수수료를 포함합니다: 수수료는 2026년 9월 29일 기준입니다.

{% totem %}

{% totem-accordion title="Genesis" %}

본딩 커브, Launch Pool, Presale 런치와 졸업 후 Raydium CPMM 풀 거래에 적용되는 수수료.

{% protocol-fees program="genesis" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Core" %}

민터가 지불합니다 (일반적으로 새로운 드롭을 민팅하는 개별 컬렉터). 프린트 에디션을 생성하는 것을 포함하여 NFT를 "생성"하는 모든 명령이 포함됩니다.

Core 프로토콜 수수료는 별도의 수수료 계정으로 이체되는 것이 아니라 Asset 계정 자체에 예치됩니다. Metaplex 수수료 수집기는 주기적으로 `collect` 명령을 호출하여 Asset 계정의 렌트 면제 최소 금액을 초과하는 모든 lamports를 프로토콜 수수료 수령자에게 회수합니다. 따라서 Core Asset 주소로 전송된 SOL은 프로토콜 수수료로 취급되어 회수됩니다. Core Asset 계정에 SOL을 보관하지 마세요. Asset의 지갑으로는 Asset에서 파생된 별도의 주소인 [Asset Signer PDA](/ko/smart-contracts/core/execute-asset-signing)를 사용하세요.

{% protocol-fees program="core" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Bubblegum v2" %}

개선된 기능과 유연성을 갖춘 압축 NFT.

{% protocol-fees program="bubblegum-v2" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Token Metadata" %}

민터가 지불합니다 (일반적으로 새로운 드롭을 민팅하는 개별 컬렉터). 또는 크리에이터는 최대 구성 가능성과 낮은 민팅 비용을 위해 Core(차세대 NFT) 또는 Bubblegum(압축 NFT) 사용을 고려할 수 있습니다.

{% protocol-fees program="token-metadata" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-3643" %}

발행, 라이프사이클 이벤트 및 홀더 활성화 시 발행자가 지불하는 고정 수수료입니다.

{% protocol-fees program="mpl-3643" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-Distro" %}

Merkle 클레임이 성공할 때 클레임 트랜잭션 지불자가 냅니다.

{% protocol-fees program="mpl-distro" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Hydra" %}

팬아웃 지갑으로 들어오는 모든 신규 유입액에서 일정 비율이 차감되고, 나머지가 멤버들에게 분배됩니다. 수수료는 Metaplex 수수료 권한자가 프로토콜 트레저리로 회수할 때까지 팬아웃의 보유 계정에 남아 있습니다.

{% protocol-fees program="hydra" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Bubblegum v1 (레거시)" %}

오리지널 압축 NFT 프로그램.

{% protocol-fees program="bubblegum" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="MPL-Hybrid" %}

토큰과 NFT를 스왑하는 개인이 지불합니다.

{% protocol-fees program="mpl-hybrid" showTitle=false /%}

{% /totem-accordion %}

{% totem-accordion title="Fusion (Trifle)" %}

결합, 분할 및 제약 편집 작업을 위한 조합 가능한 NFT 수수료.

{% protocol-fees program="fusion" showTitle=false /%}

{% /totem-accordion %}

{% /totem %}

## FAQ

### 수수료 금액이 시간이 지나면 변경되나요?

Metaplex Foundation은 수수료와 관련된 커뮤니티 피드백을 지속적으로 모니터링하며 시간이 지남에 따라 수수료 금액을 변경할 수 있습니다. 우리의 목표는 수수료가 최소한의 방해가 되고 프로토콜의 성장과 사용을 촉진하는 것입니다.

### Metaplex 프로토콜 수수료는 어떻게 사용되나요?

모든 프로토콜 수수료는 Metaplex 생태계의 연구, 개발 및 채택을 촉진하기 위해 설립된 비영리 단체인 Metaplex Foundation의 목표를 더욱 발전시키는 데 사용됩니다. 현재 프로토콜 수수료의 50%는 $MPLX로 변환되어 Metaplex DAO 재무에 기여됩니다. 나머지 50%는 Metaplex Foundation의 운영을 위해 보유됩니다.
