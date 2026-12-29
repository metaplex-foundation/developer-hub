---
title: 에이전트 토큰
metaTitle: 에이전트 토큰 | Metaplex CLI
description: Metaplex CLI를 사용하여 기존 Genesis 토큰을 등록된 에이전트 ID에 온체인으로 연결합니다.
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
  - q: 에이전트 토큰을 설정한 후 변경할 수 있나요?
    a: 아니요. 각 에이전트 ID는 하나의 토큰만 가질 수 있으며, 한 번만 설정할 수 있습니다. 토큰을 해제하거나 변경하는 명령어는 없습니다.
  - q: set-agent-token에 asset-signer 지갑이 필요한 이유는 무엇인가요?
    a: setAgentTokenV1 명령어는 에이전트의 Asset Signer PDA를 권한으로 사용해야 합니다. 이 PDA는 MPL Core execute 안에서만 서명할 수 있습니다. asset-signer 지갑을 활성화하면 CLI가 이 명령어를 execute 안에서 전송합니다.
---

{% callout title="수행할 작업" %}
기존 Genesis 토큰을 등록된 에이전트에 연결합니다:
- 에이전트의 asset-signer 지갑을 활성 지갑으로 설정
- `mplx agents set-agent-token` 실행
- `mplx agents fetch`로 연결 확인
- 원래 지갑으로 전환
{% /callout %}

## 요약

`mplx agents set-agent-token`은 [Genesis](/smart-contracts/genesis) 토큰을 등록된 [에이전트 ID](/agents)에 연결합니다. 이 명령은 `setAgentTokenV1` 명령어를 전송하며, 이 명령어는 Genesis 계정에서 베이스 민트를 읽어 에이전트 ID에 `agentToken`으로 저장합니다.

- **CLI 버전**: 0.5.3 이상. 이전 버전에서는 토큰을 설정할 수 없습니다. asset-signer 지갑이 활성화되어 있으면 `Transaction did not pass signature verification`으로 실패합니다
- **되돌릴 수 없음**: 각 에이전트 ID는 하나의 토큰만 가질 수 있으며, 한 번만 설정할 수 있습니다. 토큰을 해제하거나 변경하는 명령어는 없습니다
- **연결 전용**: 이 명령은 토큰을 생성하지 않습니다. metaplex.com과 Metaplex API를 통한 에이전트 토큰 생성은 종료되었습니다([에이전트 파이낸스](/agents/agent-finance#agent-tokens-are-retired) 참조)
- **V2 ID 전용**: ID가 이전 `AgentIdentityV1` 계정인 에이전트는 현재 연결할 수 없습니다. 확인하려면 `mplx agents fetch` 출력의 `identityPda`로 `solana account <identityPda> -u mainnet-beta`를 실행하세요. devnet에서는 `-u devnet`을 지정하세요. `Length: 40 (0x28) bytes`는 V1이고, `Length: 104 (0x68) bytes`는 V2입니다

SDK로 연결하려면 [토큰을 에이전트에 연결하기](/agents/agent-finance#link-a-token-to-an-agent)를 참조하세요.

**바로 가기:** [지갑 설정](#지갑-설정) · [토큰 연결](#토큰-연결) · [원래 지갑으로 전환](#원래-지갑으로-전환) · [일반적인 오류](#일반적인-오류) · [FAQ](#faq)

## 지갑 설정

`setAgentTokenV1`은 에이전트의 [Asset Signer PDA](/dev-tools/cli/config/asset-signer-wallets)를 권한으로 사용해야 합니다. 이 PDA는 MPL Core `execute` 안에서만 서명할 수 있습니다. 에이전트의 Core 에셋을 asset-signer 지갑으로 추가하고 활성 지갑으로 설정하세요:

```bash {% title="에이전트의 asset-signer 지갑 활성화" %}
mplx config wallets add my-agent --asset <AGENT_ASSET>
mplx config wallets set my-agent
```

에셋 소유자의 키페어는 이미 저장된 지갑이어야 합니다. 저장되어 있지 않다면 먼저 `mplx config wallets add <name> <keypair-path>`로 추가하세요.

## 토큰 연결

```bash {% title="에이전트에 Genesis 토큰 연결" %}
mplx agents set-agent-token <AGENT_ASSET> <GENESIS_ACCOUNT>
```

Genesis 계정은 펀딩 모드가 `Mint`인 `GenesisAccountV2`여야 합니다. 프로그램은 누가 토큰을 런칭했는지 확인하지 않습니다.

{% callout type="warning" title="되돌릴 수 없음" %}
각 에이전트 ID는 하나의 토큰만 가질 수 있으며, 한 번만 설정할 수 있습니다. 이 명령어를 실행하기 전에 두 주소를 다시 확인하세요.
{% /callout %}

### 출력

```text {% title="예상 출력" %}
--------------------------------
  Agent Asset: <agent_asset_address>
  Genesis Account: <genesis_account_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

명령은 오류 상태로 온체인에 기록된 트랜잭션에도 이 출력을 표시할 수 있으므로, 이 출력은 연결을 증명하지 않습니다. `mplx agents fetch <AGENT_ASSET>`를 실행하고 `agentToken`이 토큰의 민트인지 확인하세요.

## 원래 지갑으로 전환

연결이 성공하든 실패하든 이 명령을 실행하세요. asset-signer 지갑은 전환할 때까지 활성 상태로 남으며, 그동안 모든 `mplx` 명령이 에이전트의 PDA로 동작합니다.

```bash {% title="원래 지갑으로 전환" %}
mplx config wallets set <name>
```

## 일반적인 오류

| 오류 | 원인 | 해결 방법 |
|------|------|-----------|
| Only the Asset Signer can set the agent token | 일반 지갑이 활성화되어 있음 | 에이전트의 asset-signer 지갑을 활성화하세요([지갑 설정](#지갑-설정) 참조) |
| Incorrect asset hash | 에이전트에 이미 토큰이 있음. CLI 0.5.x는 온체인 오류 `AgentTokenAlreadySet`을 이렇게 표시합니다 | 해결 방법이 없습니다. 연결은 되돌릴 수 없습니다 |
| Transaction did not pass signature verification | CLI가 0.5.3보다 오래됨 | CLI를 0.5.3 이상으로 업데이트하세요 |
| `Error deserializing account`가 표시되고 프로그램 로그에 `Transfer: insufficient lamports`가 있음. 에이전트 지갑에 SOL을 넣으면 `Failed to reallocate account data`가 표시됨 | 에이전트의 ID가 이전 `AgentIdentityV1` 계정이며, 프로그램이 현재 이를 V2로 업그레이드할 수 없음 | 해결 방법이 없습니다. 에이전트 지갑에 자금을 넣어도 해결되지 않습니다 |

asset-signer 지갑이 활성화되어 있으면 오류는 `Incorrect asset hash`나 `Incorrect account`처럼 같은 코드를 가진 MPL Core 오류 이름으로 표시되며, 실제 메시지는 출력의 `Program log:` 줄에 있습니다.

## FAQ

**에이전트 토큰을 설정한 후 변경할 수 있나요?**
아니요. 각 에이전트 ID는 하나의 토큰만 가질 수 있으며, 한 번만 설정할 수 있습니다. 토큰을 해제하거나 변경하는 명령어는 없습니다.

**`set-agent-token`에 asset-signer 지갑이 필요한 이유는 무엇인가요?**
`setAgentTokenV1` 명령어는 에이전트의 Asset Signer PDA를 권한으로 사용해야 합니다. 이 PDA는 MPL Core `execute` 안에서만 서명할 수 있습니다. asset-signer 지갑을 활성화하면 CLI가 이 명령어를 `execute` 안에서 전송합니다.
