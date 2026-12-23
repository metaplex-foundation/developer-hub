---
title: エージェントツール
metaTitle: エージェントツールプログラム | MPLエージェントレジストリ | Metaplex
description: MPLエージェントツールプログラムの技術リファレンス — エグゼクティブプロファイル、実行委任、取り消し、アカウント、PDA派生。
keywords:
  - Agent Tools program
  - executive profile
  - execution delegation
  - RegisterExecutiveV1
  - DelegateExecutionV1
  - RevokeExecutionV1
programmingLanguage:
  - JavaScript
  - TypeScript
about:
  - Smart Contracts
  - Solana
  - Metaplex
proficiencyLevel: Advanced
created: '03-11-2026'
updated: '12-18-2026'
---

エージェントツールプログラムはエージェントアセットのエグゼクティブ委任を管理し、アセットオーナーがエグゼクティブプロファイルに実行権限を委任し、それを取り消せるようにします。{% .lead %}

## Summary

エージェントツールプログラム（`TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S`）は実行委任を管理するための3つのインストラクションを提供します：`RegisterExecutiveV1`はエグゼクティブプロファイルを作成し、`DelegateExecutionV1`はそのプロファイルにエージェントアセットの代わりに実行する権限を付与し、`RevokeExecutionV1`はその委任をクローズします。

- **3つのインストラクション** — `RegisterExecutiveV1`（一回限りのプロファイルセットアップ）、`DelegateExecutionV1`（アセットごとの委任）、`RevokeExecutionV1`（アセットごとの取り消し）
- **ExecutiveProfileV1** — `["executive_profile", <authority>]`から派生した40バイトのPDA。ウォレットごとに1つ
- **ExecutionDelegateRecordV1** — エグゼクティブプロファイルと特定のエージェントアセットをリンクする104バイトのPDA
- **オーナーのみの委任** — アセットオーナーのみが委任レコードを作成できます。プログラムはオーナーシップをオンチェーンで検証します
- **オーナーまたはエグゼクティブによる取り消し** — アセットオーナーとレコード上のエグゼクティブ権限者のどちらも`RevokeExecutionV1`に署名できます。エグゼクティブはオーナーの関与なしに退くことができます
- **任意の実行権限** — アクティブな実行の委任先は、CoreのExecuteフックを通じて渡された任意のインストラクションに、エージェントのAsset Signer PDAで署名させることができます。[セキュリティモデル](#セキュリティモデル)を参照してください

## プログラムID

同一のプログラムアドレスがメインネットとデブネットの両方にデプロイされています。

| ネットワーク | アドレス |
|------------|---------|
| メインネット | `TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S` |
| デブネット | `TLREGni9ZEyGC3vnPZtqUh95xQ8oPqJSvNjvB7FGK8S` |

## 概要

ツールプログラムは3つのインストラクションを提供します。

1. **RegisterExecutiveV1** — エージェントアセットの実行者として機能できるエグゼクティブプロファイルを作成します
2. **DelegateExecutionV1** — エグゼクティブプロファイルにエージェントアセットの代わりに実行する権限を付与します
3. **RevokeExecutionV1** — 委任レコードをクローズし、そのエグゼクティブがエージェントアセットの以降の実行をトリガーできないようにします

エグゼクティブプロファイルは権限者ごとに一度だけ登録されます。委任はアセットごとに行われます。アセットオーナーがエージェントアセットを特定のエグゼクティブプロファイルにリンクする委任レコードを作成し、そのレコードをいつでも取り消すことができます。

## インストラクション：RegisterExecutiveV1

指定された権限者のエグゼクティブプロファイルPDAを作成します。

### アカウント

プロファイルPDA、ペイヤー、オプションの権限者、システムプログラムの4つのアカウントが必要です。

| アカウント | 書き込み可能 | 署名者 | オプション | 説明 |
|-----------|------------|--------|---------|------|
| `executiveProfile` | はい | いいえ | いいえ | 作成されるPDA（権限者から自動派生） |
| `payer` | はい | はい | いいえ | アカウントレンタルと手数料を支払います |
| `authority` | いいえ | はい | はい | このエグゼクティブプロファイルの権限者（デフォルトは`payer`） |
| `systemProgram` | いいえ | いいえ | いいえ | システムプログラム |

### 動作内容

1. シード`["executive_profile", <authority>]`からPDAを派生します
2. アカウントが未初期化であることを検証します
3. 権限者を保存する`ExecutiveProfileV1`アカウント（40バイト）を作成して初期化します

## インストラクション：DelegateExecutionV1

エグゼクティブプロファイルにエージェントアセットの実行権限を委任します。

### アカウント

エグゼクティブプロファイル、エージェントアセット、そのアイデンティティPDA、作成される委任レコードPDAを含む7つのアカウントが必要です。

| アカウント | 書き込み可能 | 署名者 | オプション | 説明 |
|-----------|------------|--------|---------|------|
| `executiveProfile` | いいえ | いいえ | いいえ | 登録済みのエグゼクティブプロファイル |
| `agentAsset` | いいえ | いいえ | いいえ | 委任するMPL Coreアセット |
| `agentIdentity` | いいえ | いいえ | いいえ | アセットのエージェントアイデンティティPDA |
| `executionDelegateRecord` | はい | いいえ | いいえ | 作成されるPDA（自動派生） |
| `payer` | はい | はい | いいえ | アカウントレンタルと手数料を支払います |
| `authority` | いいえ | はい | はい | アセットオーナーである必要があります（デフォルトは`payer`） |
| `systemProgram` | いいえ | いいえ | いいえ | システムプログラム |

### 動作内容

1. エグゼクティブプロファイルが存在し初期化されていることを検証します
2. エージェントアセットが有効なMPL Coreアセットであることを検証します
3. エージェントアイデンティティがアセットに登録されていることを検証します
4. 署名者がアセットオーナーであることを検証します
5. シード`["execution_delegate_record", <executive_profile>, <agent_asset>]`からPDAを派生します
6. `ExecutionDelegateRecordV1`アカウント（104バイト）を作成して初期化します

## インストラクション：RevokeExecutionV1

`ExecutionDelegateRecordV1`をクローズし、エグゼクティブがAgentIdentityパスを通じてエージェントアセットの以降のExecute呼び出しをトリガーできないようにします。アセットオーナー、または委任に記録されたエグゼクティブ権限者のどちらでも取り消せます。

### アカウント

6つのアカウントが必要です。委任レコードPDAはクローズされ、そのアカウントレンタルは`destination`に返金されます。

| アカウント | 書き込み可能 | 署名者 | オプション | 説明 |
|-----------|------------|--------|---------|------|
| `executionDelegateRecord` | はい | いいえ | いいえ | クローズする委任レコードPDA |
| `agentAsset` | いいえ | いいえ | いいえ | 委任がクローズされるMPL Coreアセット（レコードと一致する必要があります） |
| `destination` | はい | いいえ | いいえ | クローズされた委任レコードから回収されたアカウントレンタルを受け取ります |
| `payer` | はい | はい | いいえ | トランザクション手数料を支払います（デフォルトは`umi.payer`） |
| `authority` | いいえ | はい | はい | アセットオーナーまたはレコード上のエグゼクティブ権限者である必要があります（デフォルトは`payer`） |
| `systemProgram` | いいえ | いいえ | いいえ | システムプログラム |

### 動作内容

1. 委任レコードが初期化済みで、エージェントツールプログラムが所有していることを検証します
2. レコードからエグゼクティブプロファイル、エグゼクティブ権限者、エージェントアセットを読み取ります
3. 渡された`agentAsset`がレコードと一致し、有効なMPL Coreアセットであることを検証します
4. 委任レコードのPDA派生を検証します
5. 署名者が**アセットオーナー、または委任に記録されたエグゼクティブ権限者のいずれか**であることを検証します
6. `ExecutionDelegateRecordV1`アカウントをクローズし、アカウントレンタルを`destination`に返金します

### 行わないこと

`RevokeExecutionV1`が取り消すのは、AgentIdentityパスを通じた以降の実行だけです。過去の有効な実行によって作られた下流の状態を巻き戻すことは**ありません**。ライフサイクルの意味の全体は[セキュリティモデル](#セキュリティモデル)を参照してください。

## PDA派生

両方のアカウントタイプは決定論的なシードから派生したPDAです。SDKヘルパーを使用して計算してください。

| アカウント | シード | サイズ |
|----------|-------|------|
| `ExecutiveProfileV1` | `["executive_profile", <authority>]` | 40バイト |
| `ExecutionDelegateRecordV1` | `["execution_delegate_record", <executive_profile>, <agent_asset>]` | 104バイト |

```typescript
import {
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const profilePda = findExecutiveProfileV1Pda(umi, {
  authority: authorityPublicKey,
});

const delegatePda = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile: profilePda,
  agentAsset: assetPublicKey,
});
```

## アカウント：ExecutiveProfileV1

このエグゼクティブプロファイルを所有する権限者を保存します。40バイト、8バイトアライン。

| オフセット | フィールド | 型 | サイズ | 説明 |
|----------|----------|-----|------|------|
| 0 | `key` | `u8` | 1 | アカウントディスクリミネーター（`1` = ExecutiveProfileV1） |
| 1 | `_padding` | `[u8; 7]` | 7 | アライメントパディング |
| 8 | `authority` | `Pubkey` | 32 | このエグゼクティブプロファイルの権限者 |

## アカウント：ExecutionDelegateRecordV1

エグゼクティブプロファイルとエージェントアセットをリンクし、代わりに実行を許可された者を記録します。104バイト、8バイトアライン。

| オフセット | フィールド | 型 | サイズ | 説明 |
|----------|----------|-----|------|------|
| 0 | `key` | `u8` | 1 | アカウントディスクリミネーター（`2` = ExecutionDelegateRecordV1） |
| 1 | `bump` | `u8` | 1 | PDAバンプシード |
| 2 | `_padding` | `[u8; 6]` | 6 | アライメントパディング |
| 8 | `executiveProfile` | `Pubkey` | 32 | エグゼクティブプロファイルアドレス |
| 40 | `authority` | `Pubkey` | 32 | エグゼクティブ権限者 |
| 72 | `agentAsset` | `Pubkey` | 32 | エージェントアセットアドレス |

## セキュリティモデル

アクティブな実行の委任先は、エージェントの[Asset Signer PDA](/ja/smart-contracts/core/execute-asset-signing)が管理するあらゆるアカウントに対して広範な運用権限を持ちます。委任、取り消し、アセットの移転に関するライフサイクルの意味を以下に説明します。

### 実行権限は任意のインストラクションに及ぶ

権限を付与された実行の委任先は、CoreのExecuteフックを通じて渡された**任意のインストラクション**に、エージェントのAsset Signer PDAで署名させることができます。これにはSOLやSPL Tokenの転送、CPI呼び出し、SPL Tokenの`Approve`、アカウント権限の変更、プロトコルとのやり取りが含まれます。

これは意図された設計です。実行委任は限定的な「メソッド呼び出し」の権限ではなく、エージェントのウォレットとAsset Signerが管理するすべてのアカウントに対する広範な運用権限です。エージェントツールプログラムは、エグゼクティブがExecuteを通じて転送するインストラクションを解析、検査、遮断、制限しません。

### 取り消しの範囲

`RevokeExecutionV1`は`ExecutionDelegateRecordV1`をクローズし、そのエグゼクティブがAgentIdentityパスを通じて**以降の**Execute呼び出しをトリガーできないようにします。アセットオーナーとレコード上のエグゼクティブ権限者のどちらも取り消しに署名できます。エグゼクティブはオーナーの関与なしにエージェントの運用から退くことができ、オーナーはエグゼクティブの協力なしにエグゼクティブを取り消すことができます。

取り消しは、過去の有効な実行によって作られた永続的な下流の状態を変更したり、元に戻したり、クリーンアップしたりしません。

取り消し後も残りうる下流の状態の例：

- SPL Tokenの承認（第三者のデリゲートに付与された`Approve`）
- トークンアカウントの権限変更
- エスクローのポジションとプロトコルへの預け入れ
- レンディング、AMM、パーペチュアルの各プログラムにおける未決済ポジション
- 他のプログラムに保存された権限や設定
- 任意のCPIによって作られたその他のあらゆる状態

下流の状態をクリーンアップするには、それらのプログラムに対する別のインストラクションが必要です。たとえば、過去の実行中にデリゲートが設定されたトークンアカウントに対してSPL Tokenの`Revoke`を呼び出します。

### 委任先はエージェントのランタイム構成

実行の委任先はエージェントの運用状態の一部であり、現在のオーナーウォレットに紐づく一時的な承認ではありません。アセットがオーナー間（たとえば同じオペレーターが管理するウォレット間）を移動してもエージェントが運用を継続できるように、ホスティングプロバイダー、サービスオペレーター、またはエージェントコンテナのホットウォレットをエグゼクティブとして承認するのが一般的です。アセットの移転によって`ExecutionDelegateRecordV1`アカウントが自動的に無効になることは**ありません**。

{% callout type="warning" title="エージェントアセットを受け取る方へ" %}
他者からエージェントアセットを受け取った場合は、既存の実行の委任先を、受け取ったエージェントのランタイム構成の一部として扱ってください。エージェントのAsset Signer PDAに資金を入れる前に、アクティブな委任レコードを列挙し、承認するつもりのないエグゼクティブをすべて取り消してください。
{% /callout %}

### Asset Signer PDAへの資金供給

エージェントのAsset Signer PDAは、エージェントのトレジャリーまたは運用アカウントとして一般的に使用されます。アクティブな実行の委任先が存在する場合、その委任先はAsset Signer PDAが管理する資産を移動できます。Asset Signer PDAに資金を入れる前に、特にエージェントアセットを受け取った後や移転した後は、どのエグゼクティブが承認されているか、そしてそれらが信頼できるかを確認してください。

下流の状態をクリーンアップする具体例は、「エージェントを実行」ガイドの[SPL承認のクリーンアップ](/ja/agents/run-an-agent#例spl承認のクリーンアップ)を参照してください。

## エラー

プログラムは登録、委任、または取り消し中の検証失敗時にこれらのエラーを返します。

| コード | 名前 | 説明 |
|------|------|------|
| 0 | `InvalidSystemProgram` | システムプログラムのアカウントが正しくありません |
| 1 | `InvalidInstructionData` | インストラクションデータが不正です |
| 2 | `InvalidAccountData` | 無効なアカウントデータ |
| 3 | `InvalidMplCoreProgram` | MPL Coreプログラムのアカウントが正しくありません |
| 4 | `InvalidCoreAsset` | アセットが有効なMPL Coreアセットではありません |
| 5 | `ExecutiveProfileMustBeUninitialized` | エグゼクティブプロファイルはすでに存在します |
| 6 | `InvalidExecutionDelegateRecordDerivation` | 委任レコードPDA派生の不一致 |
| 7 | `ExecutionDelegateRecordMustBeUninitialized` | 委任レコードはすでに存在します |
| 8 | `InvalidAgentIdentity` | エージェントアイデンティティアカウントが無効です |
| 9 | `AgentIdentityNotRegistered` | アセットに登録済みアイデンティティがありません |
| 10 | `AssetOwnerMustBeTheOneToDelegateExecution` | 実行を委任できるのはアセットオーナーのみです |
| 11 | `InvalidExecutiveProfileDerivation` | エグゼクティブプロファイルPDA派生の不一致 |
| 12 | `ExecutionDelegateRecordMustBeInitialized` | 委任レコードが存在しないか、すでにクローズされています |
| 13 | `UnauthorizedRevoke` | 権限者がアセットオーナーでも、レコード上のエグゼクティブ権限者でもありません |
| 14 | `ExecutiveProfileMustBeInitialized` | エグゼクティブプロファイルアカウントが初期化されていません |

## 注意事項

- `RevokeExecutionV1`はエージェントツールプログラム上のオンチェーンアクションです。AgentIdentityパスを通じた以降のExecute呼び出しを止めますが、他のプログラムにある下流の状態を巻き戻すことはありません。
- アセットオーナーとレコード上のエグゼクティブ権限者のどちらも`RevokeExecutionV1`に署名できます。`DelegateExecutionV1`は引き続きオーナーのみです。
- アセットの移転では`ExecutionDelegateRecordV1`アカウントはクローズされません。受領者は、自身の信頼の前提に従ってエグゼクティブを確認し、取り消す必要があります。
- アセットオーナーは、[Execute Asset Signing](/ja/smart-contracts/core/execute-asset-signing)に記載されているCore Executeの直接パスを常に保持します。下流の状態（たとえばSPLの`Approve`）のクリーンアップは、エグゼクティブなしでオーナーが実行できます。
- [Freeze Execute](/ja/smart-contracts/core/plugins/freeze-execute)プラグインは、追加の安全策としてExecuteライフサイクルイベント全体を凍結できます。これはCoreレイヤーで動作し、エージェントツールの委任レコードとは独立しています。

*[Metaplex](https://github.com/metaplex-foundation)が管理 · 2026年6月最終確認 · [GitHubでソースを表示](https://github.com/metaplex-foundation/mpl-agent)*
