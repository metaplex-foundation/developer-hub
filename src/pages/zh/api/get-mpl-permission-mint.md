---
title: 获取 mpl-permission 铸币
metaTitle: Metaplex API - 获取 mpl-permission 铸币状态 | REST API | Metaplex
description: 检查某个代币铸币是否为 mpl-permission（MPL-3643）许可铸币，并读取其 ComplianceConfig PDA、Gate 绑定和暂停状态。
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

对照 [mpl-permission](/zh/smart-contracts/mpl-3643) Compliance Module 检查单个代币铸币，并返回其许可代币状态。任何有效的铸币地址都会返回 `200`；mpl-permission 之外的铸币会返回 `isMplPermission: false`。 {% .lead %}

## Summary

`GET /mpl-permission/mints/{mint}` 通过读取铸币的规范 `ComplianceConfig` PDA（链上），告诉你该铸币是否为 MPL-3643 许可代币。

- 需要以路径参数传入铸币地址；`network` 可选，默认为 `solana-mainnet`
- 返回 `MplPermissionMintStatus`：`mint`、`complianceConfig`、`gateBound`、`paused` 和 `isMplPermission`
- 不属于 mpl-permission 的铸币不算错误：响应为 `200`，且 `isMplPermission: false`
- 结果缓存约 1 分钟

## Quick Reference

| 项目 | 值 |
|------|-------|
| **方法** | `GET` |
| **路径** | `/mpl-permission/mints/{mint}` |
| **认证** | 无需 |
| **响应** | `{ data: MplPermissionMintStatus }` |
| **不是 mpl-permission 铸币** | `200`，且 `isMplPermission: false`（绝不会是 `404`） |
| **源程序** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA 种子** | `["compliance-config", mint]` |
| **缓存** | 1 分钟服务器缓存，`Cache-Control: public, s-maxage=60, stale-while-revalidate=30` |

## 端点

```
GET /mpl-permission/mints/{mint}
```

## 路径参数

| 参数 | 类型 | 必填 | 描述 |
|-----------|------|----------|-------------|
| `mint` | `string` | 是 | 代币铸币公钥 |

## 查询参数

| 参数 | 类型 | 必填 | 描述 |
|-----------|------|----------|-------------|
| `network` | `string` | 否 | 要查询的网络。默认：`solana-mainnet`。开发网请使用 `solana-devnet`。 |

## 请求示例

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints/4LGVihqH89cyRZGvyzLL3GHaXVcdZzLH13CEeU9JXbao
```

## 响应

下面两个响应由 2026-12-01 的实时主网 API 返回。

一个 mpl-permission 铸币：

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

一个不属于 mpl-permission 的铸币。`complianceConfig` 是推导出的 PDA 地址，该地址下没有账户：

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

## 响应类型

`MplPermissionMintStatus` 扩展自 `MplPermissionMint`；两者都列在[共享类型](/zh/api#shared-types)中。

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `mint` | `string` | 请求的铸币地址 |
| `complianceConfig` | `string` | 该铸币的规范 `ComplianceConfig` PDA。当 `isMplPermission` 为 `false` 时，仅为推导出的地址 |
| `gateBound` | `boolean` | 规范的 `GateConfig` 注册为该铸币的策略权限后为 `true`。当 `isMplPermission` 为 `false` 时始终为 `false` |
| `paused` | `boolean` | 铸币处于暂停状态时为 `true`：带钩子的转账、新的解冻和发行都会被拒绝。当 `isMplPermission` 为 `false` 时始终为 `false` |
| `isMplPermission` | `boolean` | 当铸币存在有效的规范 `ComplianceConfig` 时为 `true` |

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

## 使用示例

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

## 错误

| 状态码 | 响应体 | 原因 |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid public key" } }` | `mint` 不是有效的公钥 |
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network` 不是可识别的网络值 |
| `429` | — | 超出速率限制 |
| `500` | `{ "error": { "message": "Internal server error" } }` | 链上读取失败（包括 `solana-mainnet` / `solana-devnet` 以外的网络） |

## Notes

- 只有当铸币的 `ComplianceConfig` PDA 存在、归 Compliance Module 所有、能解码为 `ComplianceConfig`，且指回所请求的铸币时，才算作 mpl-permission 铸币。
- 此端点直接读取单个 PDA，因此比[列出 mpl-permission 铸币](/zh/api/list-mpl-permission-mints)（5 分钟缓存）更省成本、数据更新鲜（1 分钟缓存）。
- 响应使用 `{ "data": ... }` 信封，错误使用 `{ "error": { "message": ... } }`（参见[响应信封](/zh/api#response-envelopes)）。
- `isMplPermission: true` 且 `gateBound: false` 表示合规已初始化，但 Gate 程序尚未成为该铸币的策略权限。Compliance Module 与 Gate 如何配合，请参阅 [MPL-3643](/zh/smart-contracts/mpl-3643)。
