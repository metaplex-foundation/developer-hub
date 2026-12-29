---
title: 从 Agent 提款
metaTitle: Metaplex API - 从 Agent 钱包提款 | REST API | Metaplex
description: 构建一个从 Agent 钱包向其所有者提取 SOL 的交易。仅限所有者。
method: POST
created: '08-01-2026'
updated: '12-28-2026'
keywords:
  - Agent API
  - withdraw
  - agent wallet
  - execute
about:
  - API endpoint
  - Agent finance
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
---

构建一个交易，将 SOL 从 Agent 的签名者 PDA 钱包转回给 Agent 的所有者。只有 Agent Core 资产的当前所有者可以提款。 {% .lead %}

## Summary

- 将 SOL 转账包装在 `execute` 指令中，使 Agent 的钱包 PDA 能够签名
- 在构建交易之前，服务端会对照 Core 资产验证所有权
- 返回未签名的交易，由所有者签名并提交

## Quick Reference

| 项目 | 值 |
|------|-------|
| **方法** | `POST` |
| **路径** | `/agents/{address}/withdraw` |
| **认证** | 无需（所有权在链上和构建时强制验证） |
| **响应** | 序列化交易 |

## 端点

```
POST /agents/{address}/withdraw
```

## 路径参数

| 参数 | 类型 | 必填 | 描述 |
|-----------|------|----------|-------------|
| `address` | `string` | 是 | Agent 的 Core 资产铸造地址（base58）。 |

## 请求体

| 字段 | 类型 | 必填 | 描述 |
|-------|------|----------|-------------|
| `sender` | `string` | 是 | Agent 所有者的钱包（base58）。接收 SOL 并为交易签名。不能是全零地址（`11111111111111111111111111111111`）。 |
| `amount` | `number` | 是 | 以 SOL 为单位的金额，范围为 `0.000001` 到 `18446744073`。 |
| `network` | `string` | 否 | `solana-mainnet`（默认）或 `solana-devnet`。 |
| `transactionVersion` | `number` | 否 | `0`（默认）构建版本 0 交易。`1` 构建 [Solana V1 交易](/zh/dev-tools/umi/guides/migrate-to-transaction-v1)，最多可容纳 4,096 字节，且不能使用地址查找表，因此请求返回的交易数量可能更少。Umi 1.6 及以上版本可以读取并签名 V1 交易，并需要 `@solana/web3.js` 1.99 及以上的 1.x 版本。这些 `@solana/web3.js` 版本单独使用时可以读取但无法签名，更早的版本无法读取。请求 V1 之前，请确认签名钱包支持 V1。适用于 `solana-mainnet` 和 `solana-devnet`。 |

## 请求示例

```bash
curl -X POST "https://api.metaplex.com/v1/agents/7nE9GvcwsqzYcPUYfm5gxzCKfmPqi68FM7gPaSfG6EQN/withdraw" \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "4Nd1mYvJ9jVexjIXG5oJhanoGWyF7Cz6XkY8dEc4RsyG",
    "amount": 0.25
  }'
```

## 响应

```json
{
  "success": true,
  "tx": "<base64-encoded transaction>",
  "blockhash": {
    "blockhash": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    "lastValidBlockHeight": 123456789
  }
}
```

所有者对交易进行反序列化、签名并提交 — 请参阅[签名和提交](/zh/api/mint-agent#signing-and-submitting)。

## 错误

| 状态码 | 响应体 | 含义 |
|--------|------|---------|
| `400` | `{ "success": false, "error": "Invalid input data", "details": [...] }` | 请求体或地址验证失败：公钥无效、`sender` 为全零地址，或 `amount` 超出允许范围。`details` 是一个 issue 对象数组，每个 issue 的 `message` 说明问题所在。例如 `The all-zero address cannot sign transactions`、`Amount must be at least 0.000001 SOL` 或 `Amount must be at most 18446744073 SOL`。 |
| `400` | `{ "success": false, "error": "Invalid JSON body" }` | 请求体不是有效的 JSON。 |
| `403` | `{ "success": false, "error": "Only the agent owner can withdraw funds" }` | `sender` 不拥有该 Agent 的 Core 资产。 |
| `404` | `{ "success": false, "error": "Agent not found" }` | 在指定网络的该地址上没有 Core 资产。 |
| `400` | `{ "success": false, "error": "<message>" }` | 链拒绝了构建：账户不存在、账户类型错误（`The account at the provided address [...] is not of the expected type [...]`）、程序错误（附带 `programError: { programId, errorName }`）、模拟失败，或 SOL 不足（附带 `code: "INSUFFICIENT_SOL"`）。 |
| `500` | `{ "success": false, "error": "Failed to prepare withdraw transaction" }` | 其他任何错误。底层错误记录在服务器上，不会返回。 |

## Notes

- 构建时的所有权检查只是一种便利；`execute` 指令无论如何都会在链上强制验证所有权，因此伪造的请求无法转移资金。
- 提款目标始终是 `sender`（所有者）— 资金无法被重定向到第三方。
- 要添加资金，请参阅[为 Agent 注资](/zh/api/fund-agent)。
