---
title: エージェントを実行
metaTitle: Solanaでエージェントを実行 | Metaplex Agent Registry
description: エグゼクティブプロファイルを設定し、実行を委任して、Solana上で自律型エージェントを実行する際のセキュリティモデルを理解します。
keywords:
  - run agent
  - executive profile
  - execution delegation
  - revoke execution
  - Agent Tools
  - autonomous agent
programmingLanguage:
  - JavaScript
  - TypeScript
about:
  - Execution Delegation
  - Solana
  - Metaplex
proficiencyLevel: Intermediate
created: '03-11-2026'
updated: '12-21-2026'
faqs:
  - q: RevokeExecutionV1は具体的に何を止めますか？
    a: ExecutionDelegateRecordV1をクローズし、そのエグゼクティブがAgentIdentityパスを通じてExecuteをトリガーできないようにします。SPL Tokenの承認や、過去の実行によって作られたその他の下流の状態は変更しません。詳細はセキュリティモデルを参照してください。
  - q: RevokeExecutionV1に署名できるのは誰ですか？
    a: アセットオーナー、または委任に記録されたエグゼクティブ権限者のどちらかです。アセットオーナーはエグゼクティブの協力なしに取り消すことができ、エグゼクティブはオーナーの関与なしに退くことができます。
  - q: 過去の実行で付与されたSPLトークンの承認をクリーンアップするにはどうすればよいですか？
    a: CoreのExecuteパスを通じて、対象のトークンアカウントに対しSPL TokenのRevoke命令を呼び出します。Core Executeはオーナーを署名者として検証するため、アセットオーナーはアクティブなエグゼクティブなしでこれを直接実行できます。
---

Solana上でエージェントを実行するために、エグゼクティブプロファイルを設定し、実行を委任し、委任先を取り消します。{% .lead %}

## 概要

実行委任により、オフチェーンのエグゼクティブがエージェントアセットに代わってトランザクションに署名でき、オンチェーンIDとオフチェーン操作の間のギャップを埋めます。

- **エグゼクティブプロファイルを登録** — ウォレットごとに1回のオンチェーンセットアップで検証可能なオペレーターIDを作成
- **実行を委任** — アセットオーナーがオンチェーンの委任レコードを通じてエージェントを特定のエグゼクティブにリンク
- **委任を確認** — 委任レコードPDAを派生し、アカウントが存在するかチェック
- **実行を取り消す** — 委任レコードをクローズし、そのエグゼクティブによる以降のExecute呼び出しを停止
- [登録済みエージェント](/agents/register-agent)と`@metaplex-foundation/mpl-agent-registry`パッケージ（v0.2.0以上）が**必要**

委任のライフサイクルとセキュリティ上の意味（エグゼクティブにできること、取り消しの対象範囲、アセットの移転後も残るもの）については、Agent Toolsリファレンスの[セキュリティモデル](/ja/smart-contracts/mpl-agent/tools#セキュリティモデル)を参照してください。

## クイックスタート

1. [委任が必要な理由](#委任が必要な理由) — 委任が解決する問題を理解
2. [エグゼクティブプロファイルを登録](#エグゼクティブプロファイルを登録) — ウォレットごとに1回のセットアップ
3. [実行を委任](#実行を委任) — エージェントをエグゼクティブにリンク
4. [委任を確認](#委任を確認) — 委任レコードの存在を確認
5. [実行を取り消す](#実行を取り消す) — 委任レコードをクローズ
6. [SPL承認のクリーンアップ](#例spl承認のクリーンアップ) — オーナーによる下流の状態のクリーンアップ
7. [完全な例](#完全な例) — エンドツーエンドのコードサンプル

## 委任が必要な理由

すべてのCoreアセットには内蔵ウォレット（[Asset Signer](/smart-contracts/core/execute-asset-signing)）があります。秘密鍵のないPDAなので、盗まれることはありません。CoreのExecuteライフサイクルフックを通じて、アセット自身のみがそのウォレットに対して署名できます。

問題は、Solanaがバックグラウンドタスクやオンチェーン推論をサポートしていないことです。エージェントは自分でトランザクションを送信するために起動することができません。オフチェーンの何かがそれを行う必要があります。しかし、エージェントのオーナーもすべてのアクションを承認するためにコンピュータの前に座っている必要はないはずです。

実行委任がこのギャップを埋めます。オーナーは**エグゼクティブ**に委任します。エグゼクティブとは、Executeフックを使用してエージェントに代わってトランザクションに署名する信頼できるオフチェーンオペレーターです。オーナーはすべてのトランザクションのためにオンラインである必要なく、誰がエージェントを実行するかを制御します。

## エグゼクティブとは？

エグゼクティブは、エージェントアセットを操作する権限を持つウォレットを表すオンチェーンプロファイルです。サービスアカウントと考えてください：ウォレットをエグゼクティブとして1回登録すれば、個々のエージェントオーナーがそれに実行を委任できます。

これにより**ID**（エージェントが誰か）と**実行**（誰が操作するか）が分離されます。エグゼクティブプロファイルはウォレットの公開鍵から派生したPDAです（ウォレットごとに1つ）。委任はアセットごとに行われます：エージェントオーナーがエージェントを特定のエグゼクティブにリンクする委任レコードを作成します。1つのエグゼクティブが多数のエージェントを実行でき、オーナーはエージェントのIDに触れることなくエグゼクティブを切り替えられます。

すべてのエグゼクティブプロファイルはオンチェーンに存在するため、レジストリは検証可能なディレクトリとして機能します。誰でもプロファイルを列挙し、エグゼクティブがどのエージェントを操作しているかを確認し、委任履歴を検査できます。これにより、エグゼクティブがオンチェーンの実績に基づいて評価されるレピュテーションレイヤーの基盤が築かれます。

## 前提条件

IDレコードとAgentIdentityプラグインを持つ[登録済みエージェント](/agents/register-agent)と、`@metaplex-foundation/mpl-agent-registry`パッケージ（v0.2.0以上）が必要です。

## エグゼクティブプロファイルを登録

エグゼクティブがエージェントを実行する前に、プロファイルが必要です。これはウォレットごとに1回のセットアップです：

```typescript
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { mplAgentTools } from '@metaplex-foundation/mpl-agent-registry';
import { registerExecutiveV1 } from '@metaplex-foundation/mpl-agent-registry';

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplAgentTools());

await registerExecutiveV1(umi, {
  payer: umi.payer,
}).sendAndConfirm(umi);
```

プロファイルPDAはシード`["executive_profile", <authority>]`から派生されるため、各ウォレットは1つしか持てません。

## 実行を委任

エグゼクティブプロファイルが準備できたら、エージェントアセットのオーナーはそれに実行を委任できます。これにより、エージェントをエグゼクティブにリンクするオンチェーンの委任レコードが作成されます：

{% callout title="運用上の権限" %}
実行の委任先は、CoreのExecuteフックを通じて渡された任意の命令に、エージェントのAsset Signer PDAで署名させることができます。エージェントの運用を任せられる信頼できるオペレーターにのみ委任し、ライフサイクル全体の意味についてはAgent Toolsリファレンスの[セキュリティモデル](/ja/smart-contracts/mpl-agent/tools#セキュリティモデル)を確認してください。
{% /callout %}

```typescript
import { delegateExecutionV1 } from '@metaplex-foundation/mpl-agent-registry';
import { findAgentIdentityV1Pda, findExecutiveProfileV1Pda } from '@metaplex-foundation/mpl-agent-registry';

const agentIdentity = findAgentIdentityV1Pda(umi, { asset: agentAssetPublicKey });
const executiveProfile = findExecutiveProfileV1Pda(umi, { authority: executiveAuthorityPublicKey });

await delegateExecutionV1(umi, {
  agentAsset: agentAssetPublicKey,
  agentIdentity,
  executiveProfile,
}).sendAndConfirm(umi);
```

アセットオーナーのみが実行を委任できます。プログラムは以下を検証します：

- エグゼクティブプロファイルが存在すること
- エージェントアセットが有効なMPL Coreアセットであること
- エージェントが登録済みIDを持つこと
- 署名者がアセットオーナーであること

## パラメータ

### RegisterExecutiveV1

| パラメータ | 説明 |
|-----------|-------------|
| `payer` | レントと手数料を支払う（権限としても使用） |
| `authority` | このエグゼクティブプロファイルを所有するウォレット（デフォルトは`payer`） |

### DelegateExecutionV1

| パラメータ | 説明 |
|-----------|-------------|
| `agentAsset` | 登録済みエージェントのMPL Coreアセット |
| `agentIdentity` | アセットのエージェントID PDA |
| `executiveProfile` | 委任先のエグゼクティブプロファイルPDA |
| `payer` | レントと手数料を支払う（デフォルトは`umi.payer`） |
| `authority` | アセットオーナーである必要がある（デフォルトは`payer`） |

## 委任を確認

委任が存在するかどうかを確認するには、委任レコードPDAを派生し、アカウントが存在するかチェックします：

```typescript
import {
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const executiveProfile = findExecutiveProfileV1Pda(umi, {
  authority: executiveAuthorityPublicKey,
});

const delegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: agentAssetPublicKey,
});

const account = await umi.rpc.getAccount(delegateRecord);
console.log('Delegated:', account.exists);
```

## 実行を取り消す

`RevokeExecutionV1`は委任レコードをクローズし、エグゼクティブがAgentIdentityパスを通じてExecuteをトリガーできないようにします。アセットオーナー、または委任に記録されたエグゼクティブ権限者のどちらでも署名できます。

```typescript
import {
  revokeExecutionV1,
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const executiveProfile = findExecutiveProfileV1Pda(umi, {
  authority: executiveAuthorityPublicKey,
});

const executionDelegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: agentAssetPublicKey,
});

await revokeExecutionV1(umi, {
  executionDelegateRecord,
  agentAsset: agentAssetPublicKey,
  destination: umi.payer.publicKey, // refunded rent recipient
}).sendAndConfirm(umi);
```

プログラムは、署名者がアセットオーナーまたはレコード上のエグゼクティブ権限者であることを検証したうえで、`ExecutionDelegateRecordV1`アカウントをクローズし、そのレントを`destination`に返金します。取り消しはAgentIdentityパスを通じた以降の実行を止めますが、過去の実行によって作られた状態を巻き戻すことはありません。過去の実行で付与されたSPL承認をクリーンアップするには、下記の[SPL承認のクリーンアップ](#例spl承認のクリーンアップ)を参照してください。ライフサイクルの全体については[セキュリティモデル](/ja/smart-contracts/mpl-agent/tools#セキュリティモデル)を参照してください。

## 例：SPL承認のクリーンアップ

過去の実行が、Asset Signer PDAが所有するトークンアカウントにSPL Tokenの承認を付与していた場合、その承認は`RevokeExecutionV1`の後も残り、SPL Tokenプログラムを通じて取り消す必要があります。アセットオーナーはCoreのExecuteパスを通じてこれを直接実行できます。Core Executeはアセットオーナーを署名者として検証するため、アクティブなエグゼクティブは必要ありません。

この例では、Asset Signerが所有する`splTokenMint`の関連トークンアカウント上の承認を取り消します。承認がAsset Signerの所有する別のトークンアカウントにある場合は、そのアカウントを`source`に渡してください。

```typescript {% title="clean-up-spl-approval.ts" %}
import { execute, findAssetSignerPda, fetchAsset, fetchCollection } from '@metaplex-foundation/mpl-core';
import { revokeTokenDelegate, findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';
import { createNoopSigner, publicKey } from '@metaplex-foundation/umi';

const asset = await fetchAsset(umi, agentAssetPublicKey);
const collection = asset.updateAuthority.type === 'Collection' && asset.updateAuthority.address
  ? await fetchCollection(umi, asset.updateAuthority.address)
  : undefined;

const assetSignerPda = findAssetSignerPda(umi, { asset: agentAssetPublicKey });
const tokenAccount = findAssociatedTokenPda(umi, {
  mint: splTokenMint,
  owner: publicKey(assetSignerPda),
});

const splRevokeIx = revokeTokenDelegate(umi, {
  source: tokenAccount,
  owner: createNoopSigner(publicKey(assetSignerPda)),
});

await execute(umi, {
  asset,
  collection,
  instructions: splRevokeIx,
}).sendAndConfirm(umi);
```

同じパターンは他の下流の状態にも当てはまります。エスクローのポジション、委任された権限、プログラム固有のパーミッションは、いずれもそれを所有するプログラムで元に戻す必要があります。

## 完全な例

```typescript
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { generateSigner } from '@metaplex-foundation/umi';
import { create, createCollection } from '@metaplex-foundation/mpl-core';
import { mplAgentIdentity, mplAgentTools } from '@metaplex-foundation/mpl-agent-registry';
import {
  registerIdentityV1,
  registerExecutiveV1,
  delegateExecutionV1,
  revokeExecutionV1,
  findAgentIdentityV1Pda,
  findExecutiveProfileV1Pda,
  findExecutionDelegateRecordV1Pda,
} from '@metaplex-foundation/mpl-agent-registry';

const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplAgentIdentity())
  .use(mplAgentTools());

// 1. Create a collection
const collection = generateSigner(umi);
await createCollection(umi, {
  collection,
  name: 'Agent Collection',
  uri: 'https://example.com/collection.json',
}).sendAndConfirm(umi);

// 2. Create an asset
const asset = generateSigner(umi);
await create(umi, {
  asset,
  name: 'My Agent',
  uri: 'https://example.com/agent.json',
  collection,
}).sendAndConfirm(umi);

// 3. Register identity
await registerIdentityV1(umi, {
  asset: asset.publicKey,
  collection: collection.publicKey,
  agentRegistrationUri: 'https://example.com/agent-registration.json',
}).sendAndConfirm(umi);

// 4. Register executive profile
await registerExecutiveV1(umi, {
  payer: umi.payer,
}).sendAndConfirm(umi);

// 5. Delegate execution
const agentIdentity = findAgentIdentityV1Pda(umi, { asset: asset.publicKey });
const executiveProfile = findExecutiveProfileV1Pda(umi, { authority: umi.payer.publicKey });

await delegateExecutionV1(umi, {
  agentAsset: asset.publicKey,
  agentIdentity,
  executiveProfile,
}).sendAndConfirm(umi);

// 6. (Later) Revoke the execution delegate. Either the asset owner or the executive
//    authority on the record can revoke. This stops future Execute calls from this
//    executive through the AgentIdentity path. Downstream state created during
//    delegation must be cleaned up separately.
const executionDelegateRecord = findExecutionDelegateRecordV1Pda(umi, {
  executiveProfile,
  agentAsset: asset.publicKey,
});

await revokeExecutionV1(umi, {
  executionDelegateRecord,
  agentAsset: asset.publicKey,
  destination: umi.payer.publicKey,
}).sendAndConfirm(umi);
```

## 注意事項

- 各ウォレットは1つのエグゼクティブプロファイルしか持てません。PDAは`["executive_profile", <authority>]`から派生されるため、同じウォレットで`registerExecutiveV1`を再度呼び出すと失敗します。
- 委任はアセットごとです。オーナーはエグゼクティブに操作させたい各エージェントに対して個別の委任レコードを作成する必要があります。
- アセットオーナーのみが実行を委任できます。取り消しには、アセットオーナーまたは委任に記録されたエグゼクティブ権限者のどちらでも署名できます。
- オーナーは、既存の委任レコードを取り消して異なるエグゼクティブプロファイルで新しいレコードを作成するか、最初の委任先を取り消さずに2つ目の委任先を追加することで、エグゼクティブを切り替えられます。
- エグゼクティブにできること、取り消しの対象範囲、アセット移転時の委任先の扱いについては、[セキュリティモデル](/ja/smart-contracts/mpl-agent/tools#セキュリティモデル)を参照してください。

## FAQ

### RevokeExecutionV1は具体的に何を止めますか？

`ExecutionDelegateRecordV1`をクローズし、そのエグゼクティブがAgentIdentityパスを通じてExecuteをトリガーできないようにします。SPL Tokenの承認や、過去の実行によって作られたその他の下流の状態は変更しません。対象範囲の全体は[セキュリティモデル](/ja/smart-contracts/mpl-agent/tools#セキュリティモデル)を参照してください。

### RevokeExecutionV1に署名できるのは誰ですか？

アセットオーナー、または委任に記録されたエグゼクティブ権限者のどちらかです。アセットオーナーはエグゼクティブの協力なしに取り消すことができ、エグゼクティブはオーナーの関与なしに退くことができます。

### 過去の実行で付与されたSPLトークンの承認をクリーンアップするにはどうすればよいですか？

Coreの[Executeパス](/ja/smart-contracts/core/execute-asset-signing)を通じて、対象のトークンアカウントに対しSPL Tokenの`Revoke`命令を呼び出します。Core Executeはオーナーを署名者として検証するため、アセットオーナーはアクティブなエグゼクティブなしでこれを直接実行できます。実際のコードは[例：SPL承認のクリーンアップ](#例spl承認のクリーンアップ)を参照してください。

アカウントレイアウト、PDA派生の詳細、エラーコード、およびライフサイクルとセキュリティモデルの全体については、[Agent Tools](/ja/smart-contracts/mpl-agent/tools)スマートコントラクトリファレンスをご覧ください。
