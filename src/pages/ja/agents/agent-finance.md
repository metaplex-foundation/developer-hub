---
title: エージェントファイナンス - AIエージェントの資金調達とガバナンス
metaTitle: エージェントファイナンス - Solana上のAIエージェントの資金調達とガバナンス | Metaplex
description: Metaplex上のAIエージェントが、Asset Signer PDAウォレットとエグゼクティブ委任を通じて資金を保有・支出する方法。エージェントトークンの作成は提供を終了しましたが、既存のエージェントトークンは引き続き機能します。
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
  - q: エージェントファイナンスとは何ですか？
    a: エージェントファイナンスは、自律型AIエージェントが自身の資金をどのように保有、支出、ガバナンスするかを扱います。Metaplexでは、登録済みの各エージェントがAsset Signer PDAウォレットを持ち、アセット所有者が実行委任を通じて、そのウォレットから誰が支出できるかを管理します。
  - q: エージェントファイナンスはエージェントコマースとどう違いますか？
    a: エージェントファイナンスは、トレジャリーと、そこから誰が支出できるかを含め、エージェントがどのように資金を得てガバナンスされるかをカバーします。エージェントコマースは、エージェントがどのように収益を得て経済活動を生み出すかをカバーします。両者は同じエージェントID、PDAウォレット、EIP-8004メタデータを共有します。
  - q: エージェントのウォレットはどのように派生しますか？
    a: エージェントの運用ウォレットはAsset Signerです — シード ["mpl-core-execute", asset] から派生したMPL Core PDAです。秘密鍵はありません。ウォレットはSOL、SPLトークン、その他のアセットを保持でき、CoreのExecuteライフサイクルフックを通じてのみ制御されます。
---

Metaplex上のエージェントファイナンスは、自律型AIエージェントが自身の資金をどのように保有、支出、ガバナンスするかを扱います。登録済みの各エージェントはCoreアセットから派生したウォレットを持ち、そのウォレットから誰が支出できるかはアセット所有者が決めます。{% .lead %}

## 概要

エージェントファイナンスは、AIエージェントがどのように資金調達およびガバナンスされるかをカバーします。Metaplexスタックは、エージェントID、Coreアセットから派生したAsset Signer PDAウォレット、そしてそのウォレットから誰が支出するかを管理する実行委任を提供します。

- **エージェントID**: [`mpl-agent-identity`](/smart-contracts/mpl-agent/identity)を介してオンチェーンに登録し、Coreアセットにバインドされた[`AgentIdentityV2`](/smart-contracts/mpl-agent/identity) PDAとEIP-8004メタデータドキュメントを作成
- **Asset Signer PDA**: エージェントのウォレットは[MPL Core](/smart-contracts/core)によってシード `["mpl-core-execute", asset]` から派生 — 秘密鍵なし、CoreのExecuteライフサイクルフックを通じてのみ制御
- **エグゼクティブ委任**: [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools)により、アセット所有者はオフチェーンのエグゼクティブにトレジャリー操作への署名を認可でき、アセットごとに取り消せます
- **エージェントトークン**: エージェントトークンの作成は提供を終了しましたが、既存のエージェントトークンは引き続き機能します（[エージェントトークンの作成は提供を終了しました](#agent-tokens-are-retired)を参照）

{% callout type="note" title="エージェントファイナンス vs. エージェントコマース" %}
**エージェントファイナンス**は、エージェントがどのように*資本化およびガバナンス*されるか — トレジャリーと、そこから誰が支出できるか — に関するものです。**[エージェントコマース](/agents/agent-commerce)**は、エージェントがどのように*経済活動*を生み出すか — サービスの支払い、他エージェントとの取引、生産的な作業からの収益獲得 — に関するものです。このページではエージェントファイナンスを扱います。
{% /callout %}

## Metaplexエージェントファイナンスのプリミティブ

エージェントファイナンスのすべてのレイヤーは、Metaplexプリミティブとして出荷されます — オンチェーンID、Asset Signerウォレット、エグゼクティブ委任:

| プリミティブ | 場所 | 提供する機能 |
|-----------|----------------|-----------------|
| **オンチェーンID** | シード `["agent_identity", asset]` の[`AgentIdentityV2`](/smart-contracts/mpl-agent/identity) PDA | ウォレットと特定の登録済みエージェント間の検証可能なバインディング |
| **EIP-8004メタデータ** | `agentMetadataUri`にあるオフチェーンJSON、`AgentIdentity`プラグインでオンチェーンに記録 | 相手側が単一のドキュメントからエージェントのIDとサービスを解決 |
| **Asset Signer (PDAウォレット)** | [MPL Core](/smart-contracts/core)によって派生されたシード `["mpl-core-execute", asset]` | SOL、クリエイター手数料収益、任意のSPLトークンを保持; 秘密鍵なし |
| **エグゼクティブ委任** | [`mpl-agent-tools`](/smart-contracts/mpl-agent/tools)の`ExecutionDelegateRecordV1` | オフチェーンオペレーターがエージェントに代わってクリエイター手数料の請求とトレジャリー操作に署名; アセットごとに取り消し可能 |

## エージェントトークンの作成は提供を終了しました {% #agent-tokens-are-retired %}

エージェントトークンの作成は提供を終了しました。metaplex.comはエージェントトークンを作成しなくなり、Metaplex APIは`agent`を含むローンチリクエストに`400`を返します（[ローンチ作成](/ja/api/create-launch#agent-launches)を参照）。既存のエージェントトークンは引き続き取引され、metaplex.com上のページと所有者の管理機能もそのまま維持されます。エージェントのトークンミントは`AgentIdentityV2`の`agentToken`フィールドに残り、その読み取り方法は[エージェントデータの読み取り](/ja/agents/read-agent-data)で説明しています。

エージェントのIDが`AgentIdentityV2`アカウントであれば、既存のGenesisトークンをエージェントにリンクすることは引き続きできます。このリンクは[`mpl-agent-identity`](/smart-contracts/mpl-agent/identity)プログラムの`setAgentTokenV1`インストラクションで、metaplex.comやMetaplex APIは使用しません。CLIでリンクする方法は[エージェントトークン](/ja/dev-tools/cli/agents/set-agent-token)を参照してください。SDKでリンクするには、以下の例を使用してください。

### トークンをエージェントにリンクする {% #link-a-token-to-an-agent %}

`setAgentTokenV1`はGenesisアカウントからベースミントを読み取り、エージェントのIDに`agentToken`として保存します。プログラムは次のルールを適用します：

- オーソリティはエージェントのAsset Signer PDAである必要があります。このPDAはMPL Coreの`execute`内でのみ署名できます
- Genesisアカウントは、ファンディングモードが`Mint`の`GenesisAccountV2`である必要があります
- リンクは永続的で、エージェントが持てるトークンは1つのみです。リンクを解除または変更するインストラクションはありません。`execute`を通じた2回目の呼び出しはMPL Coreの`IncorrectAssetHashError`（"Incorrect asset hash"）で失敗し、トランザクションログには`Agent Token already set`が記録されます

プログラムは、誰がトークンをローンチしたかを確認しません。

IDが古い`AgentIdentityV1`アカウントのエージェントは、現在リンクできません。プログラムがそのアカウントをV2にアップグレードする処理が`Failed to reallocate account data`で失敗するためです。確認するには、`mplx agents fetch`の出力にある`identityPda`を指定して`solana account <identityPda> -u mainnet-beta`を実行してください。devnetでは`-u devnet`を指定します。`AgentIdentityV1`は40バイト、`AgentIdentityV2`は104バイトです。

`setAgentTokenV1`をCoreの`execute`でラップし、Asset Signer PDAをオーソリティにします：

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

この例では、`umi`がアセットオーナーのキーペアで`execute`に署名します。MPL Coreが承認しないキーペアは`NoApprovalsError`で失敗します。`agentAssetAddress`はエージェントのCoreアセット、`agentCollectionAddress`はそのコレクション、`genesisAccount`はGenesisアカウントです。アセットがコレクションに属していない場合は`collection`を省略してください。

## エージェントトレジャリー

Asset Signer PDAは、SOL、エージェント自身のトークン、ステーブルコイン、NFT、その他のSPLトークンを保持できます。`ExecutionDelegateRecordV1`を介して、エージェントのエグゼクティブはトレジャリー資金を自律的に展開できます: コンピュートの支払い、リソースの取得、または他のプロトコルとの相互作用 — すべてCoreのExecuteフックを通じて、アセットごとに取り消し可能な権限で署名されます。

## Metaplexエージェントスタックで構築する

Metaplexエージェントスタックは、エージェントの資金のためのアイデンティティ、実行、ツーリングコンポーネントを組み合わせます。

| ツール | 目的 | リンク |
|------|---------|------|
| **`mpl-agent-identity`** | `AgentIdentityV2` PDAとEIP-8004メタデータ | [ドキュメント](/smart-contracts/mpl-agent/identity) |
| **`mpl-agent-tools`** | エグゼクティブプロファイルと実行委任レコード | [ドキュメント](/smart-contracts/mpl-agent/tools) |
| **MPL Core** | Asset Signer PDAとExecuteライフサイクルフック | [ドキュメント](/smart-contracts/core) |
| **CLI** | コマンドラインのエージェント管理 | [Agents CLI](/dev-tools/cli/agents) |
| **Skill** | AIコーディングエージェントナレッジベース | [ドキュメント](/agents/skill) |

## 注意事項

これらの注意事項は、エージェントのウォレットと既存のエージェントトークンに関する制約をカバーしています。

- `AgentIdentityV2`の`agentToken`フィールドは`Option<Pubkey>`です。トークンを持つエージェントは永続的に`Some(mint)`を保持します — クリアまたは再割り当てする命令はありません
- Asset Signerには秘密鍵がありません — `ExecutionDelegateRecordV1`を介して付与されたエグゼクティブ権限で、CoreのExecuteライフサイクルフックを通じてのみ制御でき、アセット所有者によって取り消し可能です

## FAQ

Metaplexのエージェントファイナンスに関する一般的な実装と設計の質問。

### エージェントファイナンスとは何ですか？
エージェントファイナンスは、自律型AIエージェントが自身の資金をどのように保有、支出、ガバナンスするかを扱います。Metaplexでは、登録済みの各エージェントがAsset Signer PDAウォレットを持ち、アセット所有者が実行委任を通じて、そのウォレットから誰が支出できるかを管理します。

### エージェントファイナンスはエージェントコマースとどう違いますか？
エージェントファイナンスは、トレジャリーと、そこから誰が支出できるかを含め、エージェントがどのように**資金調達およびガバナンス**されるかをカバーします。[エージェントコマース](/agents/agent-commerce)は、エージェントがどのように**収益を得て経済活動を生み出すか** — サービス料金の支払い、他エージェントとの取引、オンチェーン市場への参加 — をカバーします。両者は同じエージェントID、PDAウォレット、EIP-8004メタデータを共有します。ファイナンスはエージェントが運営するためのリソースを提供し、コマースはエージェントがそれらで何を行うかです。

### エージェントのウォレットはどのように派生しますか？
エージェントの運用ウォレットはAsset Signerです — シード `["mpl-core-execute", asset]` から派生したMPL Core PDAです。秘密鍵はありません。ウォレットはCoreの[Executeライフサイクルフック](/smart-contracts/core/execute-asset-signing)を通じてのみ制御され、エグゼクティブ権限は[`mpl-agent-tools`](/smart-contracts/mpl-agent/tools)を介して委任されます。

## 用語集

Metaplexエージェントファイナンスワークフローで使用される主要な用語。

| 用語 | 定義 |
|------|------------|
| **Agent Finance（エージェントファイナンス）** | 自律型AIエージェントが自身の資金を保有、支出、ガバナンスする方法 |
| **Agent Commerce（エージェントコマース）** | エージェントが生み出す経済活動 — サービス料金の支払い、他エージェントとの取引、生産的な作業からの収益獲得（[エージェントコマース](/agents/agent-commerce)ページで扱われます） |
| **Agent Token（エージェントトークン）** | `AgentIdentityV2`の`agentToken`フィールドを通じてエージェントにリンクされたトークン。エージェントトークンの作成は提供を終了しました |
| **`AgentIdentityV2`** | MPL CoreアセットにバインドされたMetaplex Agent Registry PDA。`agentToken: Option<Pubkey>`フィールドを持つ |
| **Asset Signer (PDAウォレット)** | `["mpl-core-execute", asset]`から派生したMPL Core PDA — エージェントのオンチェーンウォレット、CoreのExecuteフックを通じてのみ制御 |
| **EIP-8004メタデータ** | エージェントを記述するオフチェーンJSONドキュメント (services、x402サポート、registrations、supportedTrust); バインドされた`agentToken`は`AgentIdentityV2` PDAを介してこのドキュメントの一部 |
| **Executive Profile（エグゼクティブプロファイル）** | `mpl-agent-tools`を介して登録された、エージェントに代わってトランザクションに署名する権限を持つオフチェーンオペレーターのオンチェーンID |
| **`ExecutionDelegateRecordV1`** | エグゼクティブにエージェントに代わって行動する権限を付与する`mpl-agent-tools`のアセットごとのPDA; アセット所有者によって取り消し可能 |
