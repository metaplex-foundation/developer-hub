---
title: mpl-permission 민트 조회
metaTitle: Metaplex API - mpl-permission 민트 상태 조회 | REST API | Metaplex
description: 토큰 민트가 mpl-permission(MPL-3643) 권한 민트인지 확인하고 ComplianceConfig PDA, Gate 바인딩, 일시 중지 상태를 읽습니다.
method: GET
created: '12-01-2026'
updated: '12-01-2026'
keywords:
  - Metaplex API
  - mpl-permission
  - MPL-3643
  - ComplianceConfig
  - permissioned tokens
  - REST API
about:
  - API endpoint
  - Permissioned token queries
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
  - Rust
---

하나의 토큰 민트를 [mpl-permission](/ko/smart-contracts/mpl-3643) Compliance Module과 대조해 권한 토큰 상태를 반환합니다. 유효한 민트 주소는 모두 `200`을 반환하며, mpl-permission 외의 민트는 `isMplPermission: false`로 돌아옵니다. {% .lead %}

## Summary

`GET /mpl-permission/mints/{mint}`는 표준 `ComplianceConfig` PDA를 온체인에서 읽어 해당 민트가 MPL-3643 권한 토큰인지 알려 줍니다.

- 경로 파라미터로 민트 주소가 필요합니다. `network`는 선택이며 기본값은 `solana-mainnet`입니다
- `MplPermissionMintStatus`를 반환합니다: `mint`, `complianceConfig`, `gateBound`, `paused`, `isMplPermission`
- mpl-permission 외의 민트는 오류가 아닙니다. 응답은 `isMplPermission: false`인 `200`입니다
- 결과는 약 1분 동안 캐시됩니다

## Quick Reference

| 항목 | 값 |
|------|-------|
| **메서드** | `GET` |
| **경로** | `/mpl-permission/mints/{mint}` |
| **인증** | 불필요 |
| **응답** | `{ data: MplPermissionMintStatus }` |
| **mpl-permission 민트가 아닌 경우** | `isMplPermission: false`인 `200` (`404`는 절대 아님) |
| **소스 프로그램** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA 시드** | `["compliance-config", mint]` |
| **캐시** | 1분 서버 캐시, `Cache-Control: public, s-maxage=60, stale-while-revalidate=30` |

## 엔드포인트

```
GET /mpl-permission/mints/{mint}
```

## 경로 파라미터

| 파라미터 | 타입 | 필수 | 설명 |
|-----------|------|----------|-------------|
| `mint` | `string` | 예 | 토큰 민트 공개 키 |

## 쿼리 파라미터

| 파라미터 | 타입 | 필수 | 설명 |
|-----------|------|----------|-------------|
| `network` | `string` | 아니요 | 조회할 네트워크. 기본값: `solana-mainnet`. 데브넷은 `solana-devnet`을 사용하세요. |

## 요청 예시

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints/4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao
```

## 응답

아래 두 응답은 2026-12-01에 라이브 메인넷 API가 반환한 값입니다.

mpl-permission 민트:

```json
{
  "data": {
    "mint": "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao",
    "complianceConfig": "6zc6gs6LpACzbXtE6bPA6SgSthL7bsgCBmsYn7vq6UXP",
    "gateBound": true,
    "paused": false,
    "isMplPermission": true
  }
}
```

mpl-permission 외의 민트. `complianceConfig`는 도출된 PDA 주소이며 계정이 존재하지 않습니다:

```json
{
  "data": {
    "mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "complianceConfig": "HUBHDCGcgx1oaMha9N3mN6s1LypNxHRDdDBc1AedyReU",
    "gateBound": false,
    "paused": false,
    "isMplPermission": false
  }
}
```

## 응답 타입

`MplPermissionMintStatus`는 `MplPermissionMint`를 확장합니다. 둘 다 [공유 타입](/ko/api#shared-types)에 나와 있습니다.

| 필드 | 타입 | 설명 |
|-------|------|-------------|
| `mint` | `string` | 요청한 민트 주소 |
| `complianceConfig` | `string` | 민트의 표준 `ComplianceConfig` PDA. `isMplPermission`이 `false`이면 도출된 주소일 뿐입니다 |
| `gateBound` | `boolean` | 표준 `GateConfig`가 민트의 정책 권한으로 등록되면 `true`. `isMplPermission`이 `false`이면 항상 `false` |
| `paused` | `boolean` | 민트가 일시 중지된 동안 `true`: 훅이 걸린 전송, 새 해동(thaw), 발행이 거부됩니다. `isMplPermission`이 `false`이면 항상 `false` |
| `isMplPermission` | `boolean` | 민트에 유효한 표준 `ComplianceConfig`가 존재하면 `true` |

### TypeScript

```ts
interface MplPermissionMintStatus extends MplPermissionMint {
  isMplPermission: boolean;
}

interface MplPermissionMintStatusResponse {
  data: MplPermissionMintStatus;
}
```

### Rust

```rust
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MplPermissionMintStatus {
    pub mint: String,
    pub compliance_config: String,
    pub gate_bound: bool,
    pub paused: bool,
    pub is_mpl_permission: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MplPermissionMintStatusResponse {
    pub data: MplPermissionMintStatus,
}
```

## 사용 예시

### TypeScript

```ts
const mint = "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao";
const response = await fetch(
  `https://api.metaplex.com/v1/mpl-permission/mints/${mint}`
);
const { data }: MplPermissionMintStatusResponse = await response.json();

if (!data.isMplPermission) {
  console.log("Not a permissioned token");
} else if (data.paused) {
  console.log("Permissioned token, currently paused");
} else {
  console.log(`Permissioned token, Gate bound: ${data.gateBound}`);
}
```

### Rust

```rust
let mint = "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao";
let response: MplPermissionMintStatusResponse = reqwest::get(format!(
    "https://api.metaplex.com/v1/mpl-permission/mints/{mint}"
))
.await?
.json()
.await?;

println!("isMplPermission: {}", response.data.is_mpl_permission);
```

## 오류

| 상태 | 본문 | 원인 |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid public key" } }` | `mint`가 유효한 공개 키가 아님 |
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network`가 인식되는 네트워크 값이 아님 |
| `429` | — | 요청 한도 초과 |
| `500` | `{ "error": { "message": "Internal server error" } }` | 온체인 읽기 실패 (`solana-mainnet` / `solana-devnet` 이외의 네트워크 포함) |

## Notes

- 민트는 `ComplianceConfig` PDA가 존재하고, Compliance Module이 소유하며, `ComplianceConfig`로 디코딩되고, 요청한 민트를 다시 가리킬 때에만 mpl-permission 민트로 간주됩니다.
- 이 엔드포인트는 하나의 PDA를 직접 읽으므로 [mpl-permission 민트 목록](/ko/api/list-mpl-permission-mints)(5분 캐시)보다 저렴하고 더 최신입니다(1분 캐시).
- 응답은 `{ "data": ... }` 엔벨로프를 사용하고 오류는 `{ "error": { "message": ... } }`를 사용합니다([응답 엔벨로프](/ko/api#response-envelopes) 참조).
- `gateBound: false`인 `isMplPermission: true`는 컴플라이언스는 초기화되었지만 Gate 프로그램이 아직 민트의 정책 권한이 아니라는 뜻입니다. Compliance Module과 Gate의 관계는 [MPL-3643](/ko/smart-contracts/mpl-3643)을 참조하세요.
