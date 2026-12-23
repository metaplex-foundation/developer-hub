---
title: エージェントとは？
metaTitle: Solanaのエージェントとは？ | Metaplex Agent Registry
description: Solana上の自律型エージェントは、内蔵ウォレットとオンチェーンIDレコードを持つMPL Coreアセットです。エージェントID、ウォレット、実行委任の仕組みについて学びます。
keywords:
  - Solana agents
  - autonomous agents
  - agent identity
  - MPL Core
  - execution delegation
  - Asset Signer
about:
  - Autonomous Agents
  - Solana
  - Metaplex
proficiencyLevel: Beginner
created: '03-12-2026'
updated: '12-18-2026'
---

Solana上の自律型エージェントは、[Metaplex Agent Registry](/smart-contracts/mpl-agent)によって管理される内蔵ウォレットとオンチェーンIDレコードを持つ[MPL Core](/smart-contracts/core)アセットです。エージェントは[独自の資金を保有・管理](/agents/agent-finance)し、[生産的なオンチェーン作業から収益を得る](/agents/agent-commerce)ことができます。{% .lead %}

## 概要

エージェントとは、オンチェーンIDに登録され、独自のPDA派生ウォレットで資金を保持できるMPL Coreアセットです。オフチェーンオペレーターに実行が委任されるため、オーナーがすべてのトランザクションを承認する必要なく、エージェントは自律的に行動できます。また、オーナーはその委任先を取り消して、以降の実行を止めることができます。

- **ID** — PDAレコードと`AgentIdentity`プラグインがCoreアセットに検証可能なIDを紐付けます
- **ウォレット** — アセットの内蔵PDAウォレット（Asset Signer）はSOL、トークン、その他のアセットを秘密鍵なしで保持します
- **委任** — オフチェーンのエグゼクティブがCoreのExecuteライフサイクルフックを通じてエージェントに代わってトランザクションに署名し、Asset Signerが管理するあらゆるアカウントに対して広範な運用権限を持ちます
- **オーナー制御** — オーナーはいつでも委任先を取り消したり切り替えたりできます。取り消しは以降の実行を止めますが、過去の有効な実行によって作られた下流の状態を巻き戻すことはありません

## エージェントアセットの仕組み

すべての[MPL Core](/smart-contracts/core)アセットには内蔵ウォレットがあります。これはアセットの公開鍵から派生したPDAです。秘密鍵は存在しないため、ウォレットが盗まれることはありません。Coreの[Execute](/smart-contracts/core/execute-asset-signing)ライフサイクルフックを通じて、アセット自身のみが自分のウォレットに対して署名できます。

これにより、Coreアセットは自律型エージェントに最適です：

- **アセットがエージェントのIDとなる** — [AgentIdentity](/agents/register-agent)プラグインでオンチェーンに登録されます
- **アセットのPDAウォレットがエージェントの資金を保持する** — エージェントのみが制御するSOL、トークン、その他のアセット
- **エグゼクティブがエージェントに代わって行動する** — Solanaにはバックグラウンドタスクやオンチェーン推論がないため、委任された[エグゼクティブ](/agents/run-an-agent)がエージェントに代わってトランザクションに署名します。オーナーはすべてのアクションを承認する必要はありません。

オーナーは、**誰が**エージェントを実行するかについての制御を保持します。どのエグゼクティブに委任するかを選択し、エージェントのIDやウォレットを変更することなく、いつでも[`RevokeExecutionV1`](/ja/smart-contracts/mpl-agent/tools#インストラクションrevokeexecutionv1)でその委任先を取り消すことができます。

## 実行の委任先にできること

権限を付与された実行の委任先は、広範な運用権限を持ちます。CoreのExecuteフックを通じて渡された**任意の命令**に、Asset Signer PDAで署名させることができます。これにはSOLやSPL Tokenの転送、SPLの`Approve`呼び出し、アカウント権限の変更、任意のCPIが含まれます。実行委任は限定的なメソッド権限ではなく、エージェントのウォレットとそれが所有するアカウントに対する運用上の制御です。エージェントの運用を任せられる信頼できるオペレーターにのみ委任してください。

## 委任先はランタイム構成

実行の委任先はエージェントの運用状態の一部であり、現在のオーナーウォレットに紐づく一時的な承認ではありません。`ExecutionDelegateRecordV1`アカウントはアセットが移転されても残るため、エグゼクティブとして承認されたホスティングプロバイダーやコンテナのホットウォレットは、エージェントがオーナー間を移動しても運用を継続します。ライフサイクルの全体と受領者向けのガイダンスについては、Agent Toolsリファレンスの[セキュリティモデル](/ja/smart-contracts/mpl-agent/tools#セキュリティモデル)を参照してください。

## 次のステップ

- **[スキル](/agents/skill)** — AIコーディングエージェントにMetaplexプログラムの完全な知識を付与
- **[エージェントを登録](/agents/register-agent)** — MPL CoreアセットにIDレコードを紐付け
- **[エージェントデータを読み取る](/agents/read-agent-data)** — 登録を確認し、オンチェーンでエージェントIDを検査
- **[エージェントを実行](/agents/run-an-agent)** — エグゼクティブプロファイルを設定し、実行を委任
- **[エージェントファイナンス](/agents/agent-finance)** — エージェント自身の資金を保有・管理
- **[エージェントコマース](/agents/agent-commerce)** — エージェントが収益を得て自律的に取引
