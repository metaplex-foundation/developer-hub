---
title: RPC, DAS 및 RPC 제공업체
metaTitle: Solana의 RPC, DAS 및 RPC 제공업체 | 가이드
description: Solana 블록체인의 RPC, Metaplex DAS가 데이터 저장과 읽기를 돕는 방식, 그리고 프로젝트에 맞는 RPC 제공업체를 알아봅니다.
# remember to update dates also in /components/products/guides/index.js
created: '06-16-2024'
updated: '12-10-2026'
keywords:
  - Solana RPC
  - DAS
  - Digital Asset Standard
  - Metaplex DAS
  - RPC endpoints
  - digital asset indexing
  - RPC providers
about:
  - Remote Procedure Calls
  - Metaplex DAS
  - digital asset indexing
  - Solana infrastructure
  - RPC providers
proficiencyLevel: Beginner
programmingLanguage:
  - JavaScript
faqs:
  - q: Solana에서 RPC란 무엇인가요?
    a: RPC(Remote Procedure Call)는 애플리케이션과 Solana 블록체인 사이의 다리 역할을 하는 서버로, 트랜잭션 제출, 데이터 조회, 네트워크 상태 모니터링 요청을 처리합니다.
  - q: Metaplex DAS란 무엇인가요?
    a: Metaplex DAS(Digital Asset Standard)는 디지털 자산을 최적화된 데이터베이스에 인덱싱하여 더 빠른 데이터 조회를 제공함으로써 Solana의 NFT와 토큰 읽기 계층을 표준화하는 프로토콜입니다.
  - q: DAS가 인덱싱하는 Metaplex 프로그램은 무엇인가요?
    a: 현재 Core, Token Metadata, Bubblegum이 모두 DAS에 의해 인덱싱되어 이 표준들의 디지털 자산 데이터에 빠르게 접근할 수 있습니다.
  - q: RPC와 DAS는 어떻게 함께 작동하나요?
    a: RPC는 온체인 데이터에 직접 접근할 수 있게 해 주고, DAS는 디지털 자산을 위한 최적화된 인덱싱 계층을 제공합니다. 개발자는 일반적인 블록체인 데이터에는 RPC를, 효율적인 디지털 자산 조회에는 DAS를 사용합니다.
---

Solana의 RPC, Metaplex DAS가 디지털 자산 읽기를 표준화하는 방식, 그리고 프로젝트에 맞는 RPC 제공업체를 알아봅니다. {% .lead %}

## Solana 블록체인에서 RPC의 역할 {% #roles-of-an-rpc-on-the-solana-blockchain %}

RPC(Remote Procedure Call)는 Solana 블록체인 인프라의 핵심 요소입니다. RPC는 사용자(또는 애플리케이션)와 블록체인 사이의 다리 역할을 하며, 상호작용과 데이터 조회를 가능하게 합니다.

Solana는 클러스터(Devnet, Testnet, Mainnet Beta) 전반에서 프로그램과 출력을 확인하는 독립적인 노드를 사용합니다. 모든 노드가 블록에 투표할 수 있는 것은 아니며, 투표하지 않는 노드는 주로 요청에 응답하는 데 사용됩니다. 이러한 노드가 RPC 노드이며, 블록체인으로 트랜잭션을 전송하는 데 사용됩니다.

Solana는 세 개의 공개 API 노드(클러스터당 하나)를 운영합니다. 예를 들어 Devnet 엔드포인트는 다음과 같습니다.

```
https://api.devnet.solana.com
```

이 공개 엔드포인트에는 속도 제한이 있습니다. Mainnet Beta에서는 많은 개발자가 더 높은 속도 제한을 위해 프라이빗 RPC 제공업체를 사용합니다.

#### RPC의 주요 역할 {% #key-roles-of-an-rpc %}

1. **네트워크 통신 지원**:
RPC 서버는 클라이언트(사용자 또는 애플리케이션)의 요청을 처리하고, 그 요청을 수행하기 위해 블록체인과 상호작용합니다. 외부 주체가 풀 노드를 운영하지 않고도 블록체인과 통신할 수 있는 표준화된 방법을 제공합니다.

2. **트랜잭션 제출**:
RPC를 통해 클라이언트는 Solana 블록체인에 트랜잭션을 제출할 수 있습니다. 사용자가 토큰 전송이나 스마트 컨트랙트 호출 같은 작업을 수행하면, 트랜잭션은 RPC 서버로 전송되고 RPC 서버가 이를 네트워크에 전파합니다.

3. **블록체인 데이터 조회**:
RPC 서버를 통해 클라이언트는 블록체인에서 다음과 같은 다양한 데이터를 조회할 수 있습니다.
- **계정 정보**: 특정 계정의 잔액, 토큰 보유량 및 기타 메타데이터.
- **트랜잭션 내역**: 계정 또는 트랜잭션 서명과 연결된 과거 트랜잭션.
- **블록 정보**: 블록 높이, 블록 해시, 블록에 포함된 트랜잭션.
- **프로그램 로그**: 실행된 프로그램(스마트 컨트랙트)의 로그와 출력.

4. **네트워크 상태 모니터링**:
RPC는 노드 상태, 네트워크 지연 시간, 동기화 상태 등 네트워크 상태를 확인할 수 있는 엔드포인트를 제공합니다.

5. **개발 및 디버깅 지원**:
RPC 엔드포인트를 통해 개발자는 트랜잭션을 시뮬레이션하고, 프로그램 계정을 가져오고, 디버깅을 위한 상세 로그를 조회할 수 있습니다.

### 일반적인 RPC 메서드 {% #common-rpc-methods %}

| 메서드 | 설명 |
|--------|-------------|
| `getBalance` | 지정한 계정의 잔액을 조회합니다 |
| `sendTransaction` | 네트워크에 트랜잭션을 제출합니다 |
| `getTransaction` | 서명으로 트랜잭션 세부 정보를 가져옵니다 |
| `getBlock` | 슬롯 번호로 블록 정보를 조회합니다 |
| `simulateTransaction` | 트랜잭션을 실행하지 않고 시뮬레이션합니다 |

### 사용 예시 {% #example-usage %}

```bash
# Get the balance of an account
curl https://api.mainnet-beta.solana.com -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getBalance","params":["7C4jsPZpht42Tw6MjXWF56Q5RQUocjBBmciEjDa8HRtp"]}'

# Simulate a transaction
curl https://api.mainnet-beta.solana.com -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"simulateTransaction","params":["<base64-encoded-tx>"]}'
```

---

## Metaplex DAS

Metaplex DAS(Digital Asset Standard)는 Solana의 NFT와 토큰 읽기 계층을 표준화하기 위해 설계된 프로토콜입니다. 개발자는 서로 다른 표준과 레이아웃의 디지털 자산을 가져올 때 일관된 인터페이스를 사용할 수 있습니다.

### 디지털 자산 인덱싱 {% #indexing-digital-assets %}

DAS는 모든 디지털 자산(NFT와 토큰)을 인덱싱하므로, 블록체인에서 직접 가져오는 대신 최적화된 데이터베이스에 저장된 정보를 사용하여 훨씬 빠르게 데이터를 읽을 수 있습니다.

### DAS 동기화 {% #syncing %}

DAS는 블록체인으로 전송되는 생애 주기 명령어(생성, 업데이트, 소각, 전송)를 감시하여 동기화합니다. 이를 통해 인덱싱된 데이터가 항상 최신 상태로 유지됩니다.

현재 **Core**, **Token Metadata**, **Bubblegum**이 모두 DAS에 의해 인덱싱됩니다.

### DAS와 RPC {% #das-and-rpcs %}

RPC와 DAS는 서로를 보완합니다. 표준 RPC는 온체인 데이터에 직접 접근할 수 있게 해 주고, DAS는 디지털 자산 전용으로 최적화된 인덱싱 계층을 제공합니다. 개발자가 압축 NFT(cNFT)를 다루려면 DAS API가 필요하며, DAS API를 사용하면 Token Metadata 자산도 더 쉽고 빠르게 다룰 수 있습니다. 최상의 사용자 경험을 위해 DAS를 지원하는 RPC 노드를 사용할 것을 강력히 권장합니다.

자세히 알아보기:

- [Metaplex DAS API](/ko/dev-tools/das-api)
- [Metaplex DAS API GitHub](https://github.com/metaplex-foundation/digital-asset-standard-api)
- [Metaplex Digital Asset RPC Infrastructure GitHub](https://github.com/metaplex-foundation/digital-asset-rpc-infrastructure)

---

## 아카이브 노드와 비아카이브 노드 {% #archive-and-non-archive-nodes %}

**아카이브 노드**는 이전의 모든 블록에 대한 전체 기록을 저장합니다. 이를 통해 주소의 잔액 내역을 확인하고 과거의 모든 상태를 검사할 수 있습니다. 시스템 요구 사항이 높기 때문에 프라이빗 아카이브 노드에 접근할 수 있으면 매우 유용합니다.

**비아카이브 노드**(일반 노드)는 최근 약 100개의 블록만 보관합니다. 비아카이브 노드조차 운영에 많은 리소스가 필요할 수 있기 때문에, 많은 개발자가 프라이빗 RPC 제공업체를 선택합니다. 실제 SOL이 사용되고 속도 제한이 더 엄격한 Mainnet Beta에서는 특히 그렇습니다.

---

## RPC 제공업체 {% #rpc-providers %}

{% callout type="note" %}
이 목록은 알파벳순으로 정렬되어 있습니다. 프로젝트의 요구 사항에 가장 적합한 제공업체를 선택하세요. 목록에 없는 제공업체가 있다면 [Discord](https://discord.gg/metaplex)에서 알려 주세요.
{% /callout %}

### DAS를 지원하는 RPC {% #rpcs-with-das-support %}

- [Extrnode](https://docs.extrnode.com/das_api/)
- [Helius](https://docs.helius.xyz/compression-and-das-api/digital-asset-standard-das-api)
- [Hello Moon](https://docs.hellomoon.io/reference/rpc-endpoint-for-digital-asset-standard)
- [OrbitFlare](https://orbitflare.com/products/das-api)
- [QuickNode](https://quicknode.com/)
- [Shyft](https://docs.shyft.to/solana-rpcs-das-api/compression-das-api)
- [Triton](https://docs.triton.one/rpc-pool/metaplex-digital-assets-api)

### DAS를 지원하지 않는 RPC {% #rpcs-without-das-support %}

- [Alchemy](https://alchemy.com/?a=metaplex)
- [Ankr](https://www.ankr.com/protocol/public/solana/)
- [Blockdaemon](https://blockdaemon.com/marketplace/solana/)
- [Chainstack](https://chainstack.com/build-better-with-solana/)
- [Digital Energy](https://digital-energy.io)
- [Figment](https://figment.io/)
- [GetBlock](https://getblock.io/)
- [NOWNodes](https://nownodes.io/)
- [Supanode](https://supanode.xyz/services/solana)
- [Syndica](https://syndica.io/)

### Self-Hosted RPC Proxies

- [eRPC](https://github.com/erpc/erpc) - open-source proxy that retries and fails over across several of the providers above
