---
title: Agent 代币
metaTitle: Agent 代币 | Metaplex CLI
description: 使用 Metaplex CLI 将现有的 Genesis 代币在链上关联到已注册的 Agent 身份。
keywords:
  - agent token
  - agents set-agent-token
  - mplx agents set-agent-token
  - setAgentTokenV1
  - Metaplex CLI
about:
  - Agent token linking
  - Metaplex CLI
proficiencyLevel: Intermediate
programmingLanguage:
  - Bash
created: '04-09-2026'
updated: '12-21-2026'
howToSteps:
  - Add the agent's Core asset as an asset-signer wallet and make it the active wallet
  - Run mplx agents set-agent-token with the agent's Core asset and the Genesis account
  - Run mplx agents fetch with the agent's Core asset and confirm that agentToken is the token's mint
  - Switch back to your own wallet with mplx config wallets set, whether the link succeeded or failed
howToTools:
  - Metaplex CLI (mplx)
faqs:
  - q: Agent 代币设置后可以更改吗？
    a: 不可以。每个 Agent 身份只能有一个代币，且只能设置一次。没有任何指令可以清除或更改它。
  - q: 为什么 set-agent-token 需要 asset-signer 钱包？
    a: setAgentTokenV1 指令需要 Agent 的 Asset Signer PDA 作为授权方。该 PDA 只能在 MPL Core execute 中签名。激活 asset-signer 钱包后，CLI 会在 execute 中发送该指令。
---

{% callout title="本页涵盖内容" %}
将现有的 Genesis 代币关联到已注册 Agent：
- 将 Agent 的 asset-signer 钱包设为当前钱包
- 运行 `mplx agents set-agent-token`
- 使用 `mplx agents fetch` 检查关联
- 切换回你自己的钱包
{% /callout %}

## 摘要

`mplx agents set-agent-token` 将 [Genesis](/smart-contracts/genesis) 代币关联到已注册的 [Agent 身份](/agents)。该命令发送 `setAgentTokenV1` 指令，该指令从 Genesis 账户读取基础 mint，并将其作为 `agentToken` 存储在 Agent 身份上。

- **CLI 版本**：0.5.3 或更高版本。更早的版本无法设置代币。激活 asset-signer 钱包时，它们会以 `Transaction did not pass signature verification` 失败
- **不可撤销**：每个 Agent 身份只能有一个代币，且只能设置一次。没有任何指令可以清除或更改它
- **仅关联**：该命令不会创建代币。通过 metaplex.com 和 Metaplex API 创建 Agent 代币的功能已停用（参见 [Agent 金融](/agents/agent-finance#agent-tokens-are-retired)）
- **仅限 V2 身份**：身份为旧版 `AgentIdentityV1` 账户的 Agent 目前无法关联。如需检查，请使用 `mplx agents fetch` 输出中的 `identityPda` 运行 `solana account <identityPda> -u mainnet-beta`。在 devnet 上请传入 `-u devnet`。`Length: 40 (0x28) bytes` 表示 V1，`Length: 104 (0x68) bytes` 表示 V2

如需使用 SDK 关联，请参见[将代币关联到 Agent](/agents/agent-finance#link-a-token-to-an-agent)。

**跳转至：** [设置钱包](#set-up-the-wallet) · [关联代币](#link-the-token) · [切换回你的钱包](#switch-back-to-your-wallet) · [常见错误](#common-errors) · [FAQ](#faq)

## 设置钱包 {% #set-up-the-wallet %}

`setAgentTokenV1` 需要 Agent 的 [Asset Signer PDA](/dev-tools/cli/config/asset-signer-wallets) 作为授权方。该 PDA 只能在 MPL Core `execute` 中签名。将 Agent 的 Core 资产添加为 asset-signer 钱包，并将其设为当前钱包：

```bash {% title="Make the agent's asset-signer wallet active" %}
mplx config wallets add my-agent --asset <AGENT_ASSET>
mplx config wallets set my-agent
```

资产所有者的密钥对必须已保存为 CLI 钱包。如果尚未保存，请先用 `mplx config wallets add <name> <keypair-path>` 添加。

## 关联代币 {% #link-the-token %}

```bash {% title="Link a Genesis token to an agent" %}
mplx agents set-agent-token <AGENT_ASSET> <GENESIS_ACCOUNT>
```

Genesis 账户必须是资金模式为 `Mint` 的 `GenesisAccountV2`。程序不会检查代币由谁发行。

{% callout type="warning" title="不可撤销" %}
每个 Agent 身份只能有一个代币，且只能设置一次。执行此命令前请仔细核对两个地址。
{% /callout %}

### 输出

```text {% title="Expected output" %}
--------------------------------
  Agent Asset: <agent_asset_address>
  Genesis Account: <genesis_account_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

对于以错误状态上链的交易，该命令也可能打印此输出，因此此输出不能证明关联成功。请运行 `mplx agents fetch <AGENT_ASSET>`，并确认 `agentToken` 是该代币的 mint。

## 切换回你的钱包 {% #switch-back-to-your-wallet %}

无论关联成功还是失败，都请运行此命令。asset-signer 钱包在你切换之前会一直保持激活，在此期间每条 `mplx` 命令都会以 Agent 的 PDA 身份执行。

```bash {% title="Switch back to your own wallet" %}
mplx config wallets set <name>
```

## 常见错误 {% #common-errors %}

| 错误 | 原因 | 解决方法 |
|-------|-------|-----|
| Only the Asset Signer can set the agent token | 当前钱包是普通钱包 | 将 Agent 的 asset-signer 钱包设为当前钱包（参见[设置钱包](#set-up-the-wallet)） |
| Incorrect asset hash | 该 Agent 已有代币。CLI 0.5.x 会以这种方式显示链上错误 `AgentTokenAlreadySet` | 无法修复。该关联不可撤销 |
| Transaction did not pass signature verification | CLI 版本低于 0.5.3 | 将 CLI 更新到 0.5.3 或更高版本 |
| 显示 `Error deserializing account`，程序日志中有 `Transfer: insufficient lamports`。向 Agent 钱包充值 SOL 后显示 `Failed to reallocate account data` | 该 Agent 的身份是旧版 `AgentIdentityV1` 账户，程序目前无法将其升级到 V2 | 无法修复。向 Agent 钱包充值也无济于事 |

激活 asset-signer 钱包时，错误会以代码相同的 MPL Core 错误名称显示，例如 `Incorrect asset hash` 或 `Incorrect account`，真实的消息在输出的 `Program log:` 行中。

## FAQ

**Agent 代币设置后可以更改吗？**
不可以。每个 Agent 身份只能有一个代币，且只能设置一次。没有任何指令可以清除或更改它。

**为什么 `set-agent-token` 需要 asset-signer 钱包？**
`setAgentTokenV1` 指令需要 Agent 的 Asset Signer PDA 作为授权方。该 PDA 只能在 MPL Core `execute` 中签名。激活 asset-signer 钱包后，CLI 会在 `execute` 中发送该指令。
