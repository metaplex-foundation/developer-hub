---
title: mpl-permission 铸币列表
metaTitle: Metaplex API - mpl-permission 铸币列表 | REST API | Metaplex
description: 列出在 mpl-permission Compliance Module（MPL-3643）中初始化的所有 Token-2022 铸币，包含其 ComplianceConfig PDA、Gate 绑定和暂停状态。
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

列出在 [mpl-permission](/zh/smart-contracts/mpl-3643) Compliance Module 中拥有已完成合规初始化的 `ComplianceConfig` 的所有铸币；mpl-permission 是实现 MPL-3643 许可代币标准的程序套件。 {% .lead %}

## Summary

`GET /mpl-permission/mints` 返回网络上所有已完成合规初始化的 mpl-permission 铸币，数据读取自链上，并按铸币地址排序。

- 无必填参数；`network` 可选，默认为 `solana-mainnet`
- 返回 `MplPermissionMint` 对象数组：`mint`、`complianceConfig`、`gateBound` 和 `paused`
- 按 `gateBound === true` 过滤，即可只保留已通过 Gate 程序完全启用的铸币
- 结果缓存约 5 分钟（外加一小段 stale-while-revalidate 窗口），因此新初始化的铸币可能需要几分钟才会出现

## Quick Reference

| 项目 | 值 |
|------|-------|
| **方法** | `GET` |
| **路径** | `/mpl-permission/mints` |
| **认证** | 无需 |
| **响应** | `{ data: MplPermissionMint[] }` |
| **排序** | 按铸币地址 |
| **分页** | 无 |
| **源程序** | Compliance Module `CMPLYwjPp9N8Rf6nV1gBwN2Z23nuiRWrc1X7UX6Z5wQT` |
| **`complianceConfig` PDA 种子** | `["compliance-config", mint]` |
| **缓存** | 5 分钟服务器缓存，`Cache-Control: public, s-maxage=300, stale-while-revalidate=60` |

## 端点

```
GET /mpl-permission/mints
```

## 查询参数

| 参数 | 类型 | 必填 | 描述 |
|-----------|------|----------|-------------|
| `network` | `string` | 否 | 要查询的网络。默认：`solana-mainnet`。开发网请使用 `solana-devnet`。 |

## 请求示例

```bash
curl https://api.metaplex.com/v1/mpl-permission/mints
```

开发网：

```bash
curl "https://api.metaplex.com/v1/mpl-permission/mints?network=solana-devnet"
```

## 响应

这是 2026-12-01 实时主网 API 返回的其中两个铸币。该列表会随铸币的初始化而变化。尚未建立 Gate 绑定的铸币会以 `gateBound: false` 列出。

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

## 响应类型

`MplPermissionMint` 列在[共享类型](/zh/api#shared-types)中。

| 字段 | 类型 | 描述 |
|-------|------|-------------|
| `mint` | `string` | Token-2022 铸币地址 |
| `complianceConfig` | `string` | 该铸币的规范 `ComplianceConfig` PDA |
| `gateBound` | `boolean` | 规范的 `GateConfig` 注册为该铸币的策略权限后为 `true` |
| `paused` | `boolean` | 铸币处于暂停状态时为 `true`：带钩子的转账、新的解冻和发行都会被拒绝 |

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

## 使用示例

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

## 错误

| 状态码 | 响应体 | 原因 |
|--------|------|-------|
| `400` | `{ "error": { "message": "Invalid query parameters" } }` | `network` 不是可识别的网络值 |
| `429` | — | 超出速率限制 |
| `500` | `{ "error": { "message": "Internal server error" } }` | 链上读取失败（包括 `solana-mainnet` / `solana-devnet` 以外的网络） |

## Notes

- 只列出拥有已完成合规初始化的 `ComplianceConfig` 的铸币。`ComplianceConfig` 已存在但 Gate 绑定尚未建立的铸币，会以 `gateBound: false` 列出。
- 如需检查单个铸币（包括 mpl-permission 之外的铸币），请使用缓存更短（1 分钟）的[获取 mpl-permission 铸币](/zh/api/get-mpl-permission-mint)。
- 响应使用 `{ "data": ... }` 信封，错误使用 `{ "error": { "message": ... } }`，与发行读取端点相同（参见[响应信封](/zh/api#response-envelopes)）。
- 该列表通过扫描 Compliance Module 的 `ComplianceConfig` 账户构建，因此涵盖用任何工具创建的铸币，而不仅是通过 metaplex.com 发行的铸币。
