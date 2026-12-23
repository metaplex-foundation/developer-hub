---
title: Agent Token
metaTitle: Agent Token | Metaplex CLI
description: Link an existing Genesis token to a registered agent identity on chain using the Metaplex CLI.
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
  - q: Can I change the agent token after setting it?
    a: No. Each agent identity can only ever have one token, and it can only be set once. No instruction clears or changes it.
  - q: Why do I need an asset-signer wallet for set-agent-token?
    a: The setAgentTokenV1 instruction requires the agent's Asset Signer PDA as its authority. The PDA can sign only inside an MPL Core execute, and an active asset-signer wallet makes the CLI send the instruction inside execute.
---

{% callout title="What You'll Do" %}
Link an existing Genesis token to a registered agent:
- Make the agent's asset-signer wallet the active wallet
- Run `mplx agents set-agent-token`
- Check the link with `mplx agents fetch`
- Switch back to your own wallet
{% /callout %}

## Summary

`mplx agents set-agent-token` links a [Genesis](/smart-contracts/genesis) token to a registered [agent identity](/agents). It sends the `setAgentTokenV1` instruction, which reads the base mint from the Genesis account and stores it as `agentToken` on the agent's identity.

- **CLI version**: 0.5.3 or later. Earlier versions cannot set the token. With an asset-signer wallet active, they fail with `Transaction did not pass signature verification`
- **Permanent**: each agent identity can only ever have one token, and it can only be set once. No instruction clears or changes it
- **Link only**: the command does not create a token. Agent token creation through metaplex.com and the Metaplex API is retired (see [Agent Finance](/agents/agent-finance#agent-tokens-are-retired))
- **V2 identity only**: an agent whose identity is an older `AgentIdentityV1` account cannot be linked today. To check, run `solana account <identityPda> -u mainnet-beta` with the `identityPda` from `mplx agents fetch`, or pass `-u devnet` on devnet. `Length: 40 (0x28) bytes` is V1, and `Length: 104 (0x68) bytes` is V2

To link with the SDK, see [Link a Token to an Agent](/agents/agent-finance#link-a-token-to-an-agent).

**Jump to:** [Set Up the Wallet](#set-up-the-wallet) · [Link the Token](#link-the-token) · [Switch Back to Your Wallet](#switch-back-to-your-wallet) · [Common Errors](#common-errors) · [FAQ](#faq)

## Set Up the Wallet

`setAgentTokenV1` requires the agent's [Asset Signer PDA](/dev-tools/cli/config/asset-signer-wallets) as its authority. The PDA can sign only inside an MPL Core `execute`. Add the agent's Core asset as an asset-signer wallet and make it the active wallet:

```bash {% title="Make the agent's asset-signer wallet active" %}
mplx config wallets add my-agent --asset <AGENT_ASSET>
mplx config wallets set my-agent
```

The asset owner's keypair must already be a saved wallet. If it is not, add it first with `mplx config wallets add <name> <keypair-path>`.

## Link the Token

```bash {% title="Link a Genesis token to an agent" %}
mplx agents set-agent-token <AGENT_ASSET> <GENESIS_ACCOUNT>
```

The Genesis account must be a `GenesisAccountV2` in `Mint` funding mode. The program does not check who launched the token.

{% callout type="warning" title="Irreversible" %}
Each agent identity can only ever have one token, and it can only be set once. Double-check both addresses before running this command.
{% /callout %}

### Output

```text {% title="Expected output" %}
--------------------------------
  Agent Asset: <agent_asset_address>
  Genesis Account: <genesis_account_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

This output does not prove the link, because the command can print it for a transaction that landed with an error. Run `mplx agents fetch <AGENT_ASSET>` and confirm that `agentToken` is the token's mint.

## Switch Back to Your Wallet

Run this whether the link succeeded or failed. The asset-signer wallet stays active until you switch, and while it is active every `mplx` command acts as the agent's PDA.

```bash {% title="Switch back to your own wallet" %}
mplx config wallets set <name>
```

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Only the Asset Signer can set the agent token | A normal wallet is active | Make the agent's asset-signer wallet active (see [Set Up the Wallet](#set-up-the-wallet)) |
| Incorrect asset hash | The agent already has a token. CLI 0.5.x prints the on-chain error `AgentTokenAlreadySet` this way | None. The link is permanent |
| Transaction did not pass signature verification | The CLI is older than 0.5.3 | Update the CLI to 0.5.3 or later |
| `Error deserializing account`, with `Transfer: insufficient lamports` in the program logs. Once the agent wallet holds SOL, `Failed to reallocate account data` | The agent's identity is an older `AgentIdentityV1` account, and the program cannot upgrade it to V2 today | None. Funding the agent wallet does not help |

With an asset-signer wallet active, errors print under the MPL Core error with the same code, such as `Incorrect asset hash` or `Incorrect account`, and the `Program log:` lines in the output hold the real message.

## FAQ

**Can I change the agent token after setting it?**
No. Each agent identity can only ever have one token, and it can only be set once. No instruction clears or changes it.

**Why do I need an asset-signer wallet for `set-agent-token`?**
The `setAgentTokenV1` instruction requires the agent's Asset Signer PDA as its authority. The PDA can sign only inside an MPL Core `execute`, and an active asset-signer wallet makes the CLI send the instruction inside `execute`.
