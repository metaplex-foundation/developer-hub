---
title: mpl-permission 민트 목록
metaTitle: Metaplex API - mpl-permission 민트 목록 | REST API | Metaplex
description: mpl-permission Compliance Module(MPL-3643)에서 초기화된 모든 Token-2022 민트를 ComplianceConfig PDA, Gate 바인딩, 일시 중지 상태와 함께 나열합니다.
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

MPL-3643 권한 토큰 표준을 구현하는 프로그램 모음인 [mpl-permission](/ko/smart-contracts/mpl-3643) Compliance Module에서 컴플라이언스가 초기화된 `ComplianceConfig`를 가진 모든 민트를 나열합니다. {% .lead %}

## Summary

`GET /mpl-permission/mints`는 네트워크에서 컴플라이언스가 초기화된 모든 mpl-permission 민트를 온체인에서 읽어 민트 주소 순으로 반환합니다.

- 필수 파라미터는 없습니다. `network`는 선택이며 기본값은 `solana-mainnet`입니다
- `MplPermissionMint` 객체 배열을 반환합니다: `mint`, `complianceConfig`, `gateBound`, `paused`
- `gateBound === true`로 필터링하면 Gate 프로그램을 통해 완전히 활성화된 민트만 남길 수 있습니다
- 결과는 약 5분 동안(짧은 stale-while-revalidate 기간 포함) 캐시되므로, 새로 초기화된 민트가 나타나기까지 몇 분이 걸릴 수 있습니다

## Quick Reference

| 항목 | 값 |
|------|-------|
| **메서드** | `GET` |
| **경로** | `/mpl-permission/mints` |
| **인증** | 불필요 |
| **응답** | `{ data: MplPermissionMint[] }` |
| **정렬 순서** | 민트 주소 순 |
| **페이지네이션** | 없음 |
| **소스 프로그램** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA 시드** | `["compliance-config", mint]` |
| **캐시** | 5분 서버 캐시, `Cache-Control: public, s-maxage=300, stale-while-revalidate=60` |

## 엔드포인트

```
GET /mpl-permission/mints
```

## 쿼리 파라미터

| 파라미터 | 타입 | 필수 | 설명 |
|-----------|------|----------|-------------|
| `network` | `string` | 아니요 | 조회할 네트워크. 기본값: `solana-mainnet`. 데브넷은 `solana-devnet`을 사용하세요. |

## 요청 예시

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints
```

데브넷:

```bash
curl "https://api.metaplex.com/v1/mpl-permission/mints?network=solana-devnet"
```

## 응답

2026-12-01에 라이브 메인넷 API가 반환한 민트 중 2개입니다. 목록은 민트가 초기화될 때마다 바뀝니다. Gate 바인딩이 아직 없는 민트는 `gateBound: false`로 나열됩니다.

```json
{
  "data": [
    {
      "mint": "4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao",
      "complianceConfig": "6zc6gs6LpACzbXtE6bPA6SgSthL7bsgCBmsYn7vq6UXP",
      "gateBound": true,
      "paused": false
    },
    {
      "mint": "6zRdeMWbNMv84Wzgk6MK3qqGK9SKpXGFUFoCLtdq5T1b",
      "complianceConfig": "P8kjYQFGMgeyg7b9o4EuHDLgLVLe8BQWnGcmWdMwYPx",
      "gateBound": true,
      "paused": false
    }
  ]
}
```

## 응답 타입

`MplPermissionMint`는 [공유 타입](/ko/api#shared-types)에 나와 있습니다.

| 필드 | 타입 | 설명 |
|-------|------|-------------|
| `mint` | `string` | Token-2022 민트 주소 |
| `complianceConfig` | `string` | 민트의 표준 `ComplianceConfig` PDA |
| `gateBound` | `boolean` | 표준 `GateConfig`가 민트의 정책 권한으로 등록되면 `true` |
| `paused` | `boolean` | 민트가 일시 중지된 동안 `true`: 훅이 걸린 전송, 새 해동(thaw), 발행이 거부됩니다 |

### TypeScript

```ts
interface MplPermissionMint {
  mint: string;
  complianceConfig: string;
  gateBound: boolean;
  paused: boolean;
}

interface MplPermissionMintsResponse {
  data: MplPermissionMint[];
}
```

### Rust

```rust
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MplPermissionMint {
    pub mint: String,
    pub compliance_config: String,
    pub gate_bound: bool,
    pub paused: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MplPermissionMintsResponse {
    pub data: Vec<MplPermissionMint>,
}
```

## 사용 예시

### TypeScript

```ts
const response = await fetch("https://api.metaplex.com/v1/mpl-permission/mints");
const { data }: MplPermissionMintsResponse = await response.json();

// Keep only mints whose Gate binding is in place
const gated = data.filter((m) => m.gateBound && !m.paused);
console.log(`${gated.length} of ${data.length} mints are gated and not paused`);
```

### Rust

```rust
let response: MplPermissionMintsResponse =
    reqwest::get("https://api.metaplex.com/v1/mpl-permission/mints")
        .await?
        .json()
        .await?;

let gated = response.data.iter().filter(|m| m.gate_bound).count();
println!("{gated} gated mints");
```

## 오류

| 상태 | 본문 | 원인 |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network`가 인식되는 네트워크 값이 아님 |
| `429` | — | 요청 한도 초과 |
| `500` | `{ "error": { "message": "Internal server error" } }` | 온체인 읽기 실패 (`solana-mainnet` / `solana-devnet` 이외의 네트워크 포함) |

## Notes

- 컴플라이언스가 초기화된 `ComplianceConfig`가 있는 민트만 나열됩니다. `ComplianceConfig`는 있지만 Gate 바인딩이 아직 없는 민트는 `gateBound: false`로 나열됩니다.
- 하나의 민트(mpl-permission 이외의 민트 포함)를 확인하려면 캐시가 1분으로 더 짧은 [mpl-permission 민트 조회](/ko/api/get-mpl-permission-mint)를 사용하세요.
- 응답은 `{ "data": ... }` 엔벨로프를 사용하고 오류는 `{ "error": { "message": ... } }`를 사용합니다. 런칭 읽기 엔드포인트와 같습니다([응답 엔벨로프](/ko/api#response-envelopes) 참조).
- 목록은 Compliance Module의 `ComplianceConfig` 계정을 스캔해 만들어지므로, metaplex.com을 통해 런칭된 민트뿐 아니라 어떤 도구로 만든 민트도 포함합니다.
