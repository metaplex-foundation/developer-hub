---
title: Agent Finance - Capitalize and Govern Your AI Agent
metaTitle: Agent Finance - Capitalize and Govern AI Agents on Solana | Metaplex
description: How an AI agent on Metaplex holds and spends funds through its Asset Signer PDA wallet and executive delegation. Agent token creation is retired, and existing agent tokens keep working.
keywords:
  - agent finance
  - agent token
  - AI agent capitalization
  - AI agent governance
  - autonomous agent economy
  - AgentIdentityV2
about:
  - Agent Finance
  - Agent Tokens
  - Solana
proficiencyLevel: Beginner
created: '04-13-2026'
updated: '12-21-2026'
faqs:
  - q: What is agent finance?
    a: Agent finance covers how an autonomous AI agent holds, spends, and governs its own funds. On Metaplex, each registered agent has an Asset Signer PDA wallet, and the asset owner controls who can spend from it through execution delegation.
  - q: How does agent finance differ from agent commerce?
    a: Agent finance covers how an agent is funded and governed, including its treasury and who may spend from it. Agent commerce covers how an agent earns revenue and generates economic activity. The two share the same agent identity, PDA wallet, and EIP-8004 metadata.
  - q: How is the agent's wallet derived?
    a: The agent's operational wallet is the Asset Signer — an MPL Core PDA derived from seeds ["mpl-core-execute", asset]. There is no private key. The wallet can hold SOL, SPL tokens, and other assets, and is controlled exclusively through Core's Execute lifecycle hook.
---

Agent finance on Metaplex covers how an autonomous AI agent holds, spends, and governs its own funds. Each registered agent has a wallet derived from its Core asset, and the asset's owner decides who may spend from it. {% .lead %}

## Summary

Agent finance covers how an AI agent is capitalized and governed. The Metaplex stack provides the agent identity, an Asset Signer PDA wallet derived from the Core asset, and execution delegation that controls who spends from that wallet.

- **Agent identity**: register on-chain through [`mpl-agent-identity`](/smart-contracts/mpl-agent/identity), creating an [`AgentIdentityV2`](/smart-contracts/mpl-agent/identity) PDA bound to the Core asset and an EIP-8004 metadata document
- **Asset Signer PDA**: the agent's wallet is derived from seeds `["mpl-core-execute", asset]` by [MPL Core](/smart-contracts/core) — no private key, controlled exclusively through Core's Execute lifecycle hook
- **Executive delegation**: [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools) lets the asset owner authorize an off-chain executive to sign treasury operations, and revoke it per asset
- **Agent tokens**: agent token creation is retired, and existing agent tokens keep working (see [Agent Token Creation Is Retired](#agent-tokens-are-retired))

{% callout type="note" title="Agent finance vs. agent commerce" %}
**Agent finance** is about how an agent is *capitalized and governed* — its treasury and who may spend from it. **[Agent commerce](/agents/agent-commerce)** is about how an agent generates *economic activity* — paying for services, transacting with other agents, and earning revenue from productive work. This page covers agent finance.
{% /callout %}

## Metaplex Agent Finance Primitives

Every layer of agent finance is shipped as a Metaplex primitive — onchain identity, the Asset Signer wallet, and executive delegation:

| Primitive | Where It Lives | What It Enables |
|-----------|----------------|-----------------|
| **Onchain identity** | [`AgentIdentityV2`](/smart-contracts/mpl-agent/identity) PDA at seeds `["agent_identity", asset]` | Verifiable binding between a wallet and a specific registered agent |
| **EIP-8004 metadata** | Off-chain JSON at `agentMetadataUri`, recorded onchain in the `AgentIdentity` plugin | Counterparties resolve the agent's identity and services from a single document |
| **Asset Signer (PDA wallet)** | Seed `["mpl-core-execute", asset]` derived by [MPL Core](/smart-contracts/core) | Holds SOL, creator-fee revenue, and any SPL token; no private key |
| **Executive delegation** | [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools) `ExecutionDelegateRecordV1` | Off-chain operator signs creator-fee claims and treasury operations on the agent's behalf; revocable per-asset |

## Agent Token Creation Is Retired {% #agent-tokens-are-retired %}

Agent token creation is retired. metaplex.com no longer creates agent tokens, and the Metaplex API answers `400` to a launch request that carries `agent` (see [Create Launch](/api/create-launch#agent-launches)). Existing agent tokens keep trading, keep their pages on metaplex.com, and keep their owners' controls. An agent's token mint stays in the `agentToken` field of its `AgentIdentityV2`, and [Read Agent Data](/agents/read-agent-data) shows how to read it.

Linking an existing Genesis token to an agent still works when the agent's identity is an `AgentIdentityV2` account. The link is the `setAgentTokenV1` instruction of the [`mpl-agent-identity`](/smart-contracts/mpl-agent/identity) program, and it does not use metaplex.com or the Metaplex API. To link with the CLI, see [Agent Token](/dev-tools/cli/agents/set-agent-token). To link with the SDK, use the example below.

### Link a Token to an Agent

`setAgentTokenV1` reads the base mint from a Genesis account and stores it as `agentToken` on the agent's identity. The program enforces these rules:

- The authority must be the agent's Asset Signer PDA. The PDA can sign only inside an MPL Core `execute`
- The Genesis account must be a `GenesisAccountV2` in `Mint` funding mode
- The link is permanent, and an agent has one token. No instruction clears or changes the link. A second call through `execute` fails with MPL Core's `IncorrectAssetHashError` ("Incorrect asset hash"), and the transaction logs hold `Agent Token already set`

The program does not check who launched the token.

An agent whose identity is an older `AgentIdentityV1` account cannot be linked today, because the program's upgrade of that account to V2 fails with `Failed to reallocate account data`. To check, run `solana account <identityPda> -u mainnet-beta` with the `identityPda` from `mplx agents fetch`, or pass `-u devnet` on devnet. `AgentIdentityV1` is 40 bytes, and `AgentIdentityV2` is 104 bytes.

Wrap `setAgentTokenV1` in Core `execute`, with the Asset Signer PDA as its authority:

```typescript {% title="set-agent-token.ts" showLineNumbers=true %}
import { createNoopSigner, publicKey } from '@metaplex-foundation/umi';
import { execute, findAssetSignerPda } from '@metaplex-foundation/mpl-core';
import { setAgentTokenV1 } from '@metaplex-foundation/mpl-agent-registry';

const assetSignerPda = findAssetSignerPda(umi, { asset: agentAssetAddress });

await execute(umi, {
  asset: { publicKey: agentAssetAddress },
  collection: { publicKey: agentCollectionAddress },
  instructions: setAgentTokenV1(umi, {
    asset: agentAssetAddress,
    genesisAccount,
    authority: createNoopSigner(publicKey(assetSignerPda)),
  }),
}).sendAndConfirm(umi);
```

In this example, `umi` signs the `execute` with the asset owner's keypair. A keypair that MPL Core does not approve fails with `NoApprovalsError`. `agentAssetAddress` is the agent's Core asset, `agentCollectionAddress` is its collection, and `genesisAccount` is the Genesis account. Leave out `collection` when the asset has no collection.

## Agent Treasury

The Asset Signer PDA can hold SOL, the agent's own token, stablecoins, NFTs, and any other SPL token. Through `ExecutionDelegateRecordV1`, the agent's executive can autonomously deploy treasury funds: paying for compute, acquiring resources, or interacting with other protocols — all signed through Core's Execute hook with revocable per-asset authority.

## Build with the Metaplex Agent Stack

The Metaplex Agent Stack combines identity, execution, and tooling components for an agent's finances.

| Tool | Purpose | Link |
|------|---------|------|
| **`mpl-agent-identity`** | `AgentIdentityV2` PDA and EIP-8004 metadata | [Docs](/smart-contracts/mpl-agent/identity) |
| **`mpl-agent-tools`** | Executive profiles and execution delegation records | [Docs](/smart-contracts/mpl-agent/tools) |
| **MPL Core** | Asset Signer PDA and Execute lifecycle hook | [Docs](/smart-contracts/core) |
| **CLI** | Command-line agent management | [Agents CLI](/dev-tools/cli/agents) |
| **Skill** | AI coding agent knowledge base | [Docs](/agents/skill) |

## Notes

These notes cover constraints on an agent's wallet and on existing agent tokens.

- The `agentToken` field on `AgentIdentityV2` is `Option<Pubkey>`. An agent that has a token holds `Some(mint)` permanently — there is no instruction to clear or reassign it
- The Asset Signer has no private key — it can only be controlled through Core's Execute lifecycle hook, with executive authority granted via `ExecutionDelegateRecordV1` and revocable by the asset owner

## FAQ

Common implementation and design questions about agent finance on Metaplex.

### What is agent finance?
Agent finance covers how an autonomous AI agent holds, spends, and governs its own funds. On Metaplex, each registered agent has an Asset Signer PDA wallet, and the asset owner controls who can spend from it through execution delegation.

### How does agent finance differ from agent commerce?
Agent finance covers how an agent is **funded and governed**, including its treasury and who may spend from it. [Agent commerce](/agents/agent-commerce) covers how an agent **earns revenue and generates economic activity** — paying for services, transacting with other agents, and participating in onchain markets. The two share the same agent identity, PDA wallet, and EIP-8004 metadata; finance gives the agent the resources to operate, commerce is what the agent does with them.

### How is the agent's wallet derived?
The agent's operational wallet is the Asset Signer — an MPL Core PDA derived from seeds `["mpl-core-execute", asset]`. There is no private key. The wallet is controlled exclusively through Core's [Execute lifecycle hook](/smart-contracts/core/execute-asset-signing), with executive authority delegated via [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools).

## Glossary

Core terms used in the Metaplex agent finance workflow.

| Term | Definition |
|------|------------|
| **Agent Finance** | How an autonomous AI agent holds, spends, and governs its own funds |
| **Agent Commerce** | The economic activity an agent generates — paying for services, transacting with other agents, and earning revenue from productive work (covered on the [Agent Commerce](/agents/agent-commerce) page) |
| **Agent Token** | A token linked to an agent through the `agentToken` field on its `AgentIdentityV2`. Agent token creation is retired |
| **`AgentIdentityV2`** | The Metaplex Agent Registry PDA bound to an MPL Core asset; carries the `agentToken: Option<Pubkey>` field |
| **Asset Signer (PDA Wallet)** | An MPL Core PDA derived from `["mpl-core-execute", asset]` — the agent's onchain wallet, controlled exclusively through Core's Execute hook |
| **EIP-8004 Metadata** | The off-chain JSON document describing the agent (services, x402 support, registrations, supportedTrust); the bound `agentToken` is part of this document via the `AgentIdentityV2` PDA |
| **Executive Profile** | An onchain identity for an off-chain operator authorized to sign transactions on the agent's behalf, registered via `mpl-agent-tools` |
| **`ExecutionDelegateRecordV1`** | The per-asset PDA in `mpl-agent-tools` that grants an executive permission to act on the agent's behalf; revocable by the asset owner |
