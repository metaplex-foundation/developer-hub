---
title: エージェントトークン
metaTitle: エージェントトークン | Metaplex CLI
description: Metaplex CLIを使用して、既存のGenesisトークンを登録済みエージェントのIDにオンチェーンでリンクします。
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
  - q: 設定後にエージェントトークンを変更できますか？
    a: いいえ。各エージェントIDが持てるトークンは1つのみで、一度しか設定できません。トークンを解除または変更するインストラクションはありません。
  - q: set-agent-tokenにasset-signerウォレットが必要なのはなぜですか？
    a: setAgentTokenV1インストラクションにはオーソリティとしてエージェントのAsset Signer PDAが必要です。このPDAはMPL Coreのexecute内でのみ署名できます。asset-signerウォレットをアクティブにすると、CLIはこのインストラクションをexecute内で送信します。
---

{% callout title="実行内容" %}
既存のGenesisトークンを登録済みエージェントにリンクします：
- エージェントのasset-signerウォレットをアクティブウォレットにする
- `mplx agents set-agent-token` を実行する
- `mplx agents fetch` でリンクを確認する
- 自分のウォレットに戻す
{% /callout %}

## Summary

`mplx agents set-agent-token` は、[Genesis](/smart-contracts/genesis)トークンを登録済みの[エージェントID](/agents)にリンクします。このコマンドは `setAgentTokenV1` インストラクションを送信します。このインストラクションはGenesisアカウントからベースミントを読み取り、エージェントのIDに `agentToken` として保存します。

- **CLIバージョン**: 0.5.3以降。それより前のバージョンではトークンを設定できません。asset-signerウォレットがアクティブな場合は `Transaction did not pass signature verification` で失敗します
- **取り消し不可**: 各エージェントIDが持てるトークンは1つのみで、一度しか設定できません。トークンを解除または変更するインストラクションはありません
- **リンクのみ**: このコマンドはトークンを作成しません。metaplex.comとMetaplex APIによるエージェントトークンの作成は提供を終了しました（[エージェントファイナンス](/agents/agent-finance#agent-tokens-are-retired)を参照）
- **V2のIDのみ**: IDが古い `AgentIdentityV1` アカウントのエージェントは、現在リンクできません。確認するには、`mplx agents fetch` の出力にある `identityPda` を指定して `solana account <identityPda> -u mainnet-beta` を実行してください。devnetでは `-u devnet` を指定します。`Length: 40 (0x28) bytes` はV1、`Length: 104 (0x68) bytes` はV2です

SDKでリンクする方法は、[トークンをエージェントにリンクする](/agents/agent-finance#link-a-token-to-an-agent)を参照してください。

**ジャンプ:** [ウォレットの設定](#ウォレットの設定) · [トークンのリンク](#トークンのリンク) · [ウォレットを元に戻す](#ウォレットを元に戻す) · [よくあるエラー](#よくあるエラー) · [FAQ](#faq)

## ウォレットの設定

`setAgentTokenV1` にはオーソリティとしてエージェントの[Asset Signer PDA](/dev-tools/cli/config/asset-signer-wallets)が必要です。このPDAはMPL Coreの `execute` 内でのみ署名できます。エージェントのCoreアセットをasset-signerウォレットとして追加し、アクティブウォレットにします：

```bash {% title="エージェントのasset-signerウォレットをアクティブにする" %}
mplx config wallets add my-agent --asset <AGENT_ASSET>
mplx config wallets set my-agent
```

アセットオーナーのキーペアは、すでに保存済みのウォレットである必要があります。保存されていない場合は、先に `mplx config wallets add <name> <keypair-path>` で追加してください。

## トークンのリンク

```bash {% title="Genesisトークンをエージェントにリンクする" %}
mplx agents set-agent-token <AGENT_ASSET> <GENESIS_ACCOUNT>
```

Genesisアカウントは、ファンディングモードが `Mint` の `GenesisAccountV2` である必要があります。プログラムは、誰がトークンをローンチしたかを確認しません。

{% callout type="warning" title="取り消し不可" %}
各エージェントIDが持てるトークンは1つのみで、一度しか設定できません。このコマンドを実行する前に両方のアドレスを十分に確認してください。
{% /callout %}

### 出力

```text {% title="期待される出力" %}
--------------------------------
  Agent Asset: <agent_asset_address>
  Genesis Account: <genesis_account_address>
  Signature: <transaction_signature>
  Explorer: <explorer_url>
--------------------------------
```

エラーのままオンチェーンに記録されたトランザクションでもコマンドはこの出力を表示することがあるため、この出力はリンクの証明になりません。`mplx agents fetch <AGENT_ASSET>` を実行し、`agentToken` がトークンのミントであることを確認してください。

## ウォレットを元に戻す

リンクが成功しても失敗しても、このコマンドを実行してください。asset-signerウォレットは切り替えるまでアクティブなままで、その間はすべての `mplx` コマンドがエージェントのPDAとして動作します。

```bash {% title="自分のウォレットに戻す" %}
mplx config wallets set <name>
```

## よくあるエラー

| エラー | 原因 | 対処法 |
|-------|-------|-----|
| Only the Asset Signer can set the agent token | 通常のウォレットがアクティブになっている | エージェントのasset-signerウォレットをアクティブにしてください（[ウォレットの設定](#ウォレットの設定)を参照） |
| Incorrect asset hash | エージェントにはすでにトークンがある。CLI 0.5.xはオンチェーンエラー `AgentTokenAlreadySet` をこのように表示する | 対処法はありません。リンクは取り消せません |
| Transaction did not pass signature verification | CLIが0.5.3より古い | CLIを0.5.3以降に更新してください |
| `Error deserializing account` が表示され、プログラムログに `Transfer: insufficient lamports` がある。エージェントウォレットにSOLを入れると `Failed to reallocate account data` が表示される | エージェントのIDが古い `AgentIdentityV1` アカウントで、プログラムが現在それをV2にアップグレードできない | 対処法はありません。エージェントウォレットに資金を入れても解決しません |

asset-signerウォレットがアクティブな場合、エラーは `Incorrect asset hash` や `Incorrect account` など、同じコードを持つMPL Coreのエラー名で表示され、実際のメッセージは出力の `Program log:` 行に含まれます。

## FAQ

**設定後にエージェントトークンを変更できますか？**
いいえ。各エージェントIDが持てるトークンは1つのみで、一度しか設定できません。トークンを解除または変更するインストラクションはありません。

**`set-agent-token` にasset-signerウォレットが必要なのはなぜですか？**
`setAgentTokenV1` インストラクションにはオーソリティとしてエージェントのAsset Signer PDAが必要です。このPDAはMPL Coreの `execute` 内でのみ署名できます。asset-signerウォレットをアクティブにすると、CLIはこのインストラクションを `execute` 内で送信します。
