---
title: Locked LP Tokens
metaTitle: グラデュエーション時のLPトークンのバーンとロック | Genesis Bonding Curve | Metaplex
description: Genesis のボンディングカーブがグラデュエーションすると、Raydium CPMM の LP トークンはグラデュエーション時にバーンされる（ボンディングカーブのデフォルト）か、Genesis バケットにプログラムロックされます。どちらが適用されるか、オンチェーンで検証する方法を学びます。
created: '04-22-2026'
updated: '12-12-2026'
keywords:
  - locked LP tokens
  - LP token lock
  - LP burn
  - burnLp
  - graduation
  - bonding curve graduation
  - Raydium CPMM
  - program locked
  - program locked liquidity
  - Genesis
  - liquidity lock
about:
  - LP token burning
  - LP token locking
  - Bonding curve graduation
  - Raydium CPMM liquidity
proficiencyLevel: Intermediate
programmingLanguage:
  - JavaScript
  - TypeScript
faqs:
  - q: グラデュエーション時に LP トークンはバーンされますか、それともロックされますか？
    a: Raydium CPMM バケットによって異なります。バケットに BurnLp 拡張がある場合、LP ポジション全体がグラデュエーション時にバーンされます。Genesis API または metaplex.com で作成されたボンディングカーブは、2026年10月29日以降、デフォルトでこれを設定します。それ以外の場合、LP トークンはバケット署名者 PDA が保持し、Never 条件のロックスケジュールによってプログラムロックされます。
  - q: グラデュエーション済みボンディングカーブの LP トークンを引き出せるウォレットはありますか？
    a: いいえ、どちらの結果でも引き出せません。バーンされた LP トークンはもう存在しません。プログラムロックされた LP トークンは、startCondition と cliffCondition が Never の lpLockSchedule の下にあり、リリースできる命令や権限はありません。
  - q: LP トークンがどうなったかをオンチェーンでどのように検証できますか？
    a: Genesis SDK で RaydiumCpmmBucketV2 アカウントを取得します。extensions.burnLp が Some で lpTokensBurned が lpTokenBalance と等しければ、LP はバーンされています。extensions.lpLockSchedule が Some で startCondition と cliffCondition の両方が Never であれば、LP はプログラムロックされています。
  - q: LP トークンをバーンすることとプログラムロックすることの違いは何ですか？
    a: バーンは SPL Token の burn 命令でトークンを破棄し、流通から永続的に削除します。プログラムロックは、ベスティングを Never に設定した PDA にトークンを転送します。トークンはオンチェーンに残りますが、どのウォレットも引き出せません。どちらも流動性を永続的にします。
---

[ボンディングカーブのグラデュエーション](/ja/smart-contracts/genesis/bonding-curve#ボンディングカーブのライフサイクル)で作成された LP トークンは、グラデュエーション時にバーンされるか、Genesis が所有するバケットにプログラムロックされます。どちらの場合も、どのウォレットも流動性を引き出すことはできません。 {% .lead %}

## 概要

Genesis のボンディングカーブが完売して [Raydium CPMM](/ja/smart-contracts/genesis/raydium-cpmm-graduation) プールにグラデュエーションすると、`RaydiumCpmmBucketV2` アカウントが LP トークンの扱いを決めます。`BurnLp` 拡張があればバーンされ、なければ `Never` に設定されたロックスケジュールによってプログラムロックされます。

- **新しいボンディングカーブはデフォルトでバーン** — [Genesis API](/ja/api/create-launch#bonding-curve-lp-burn) または metaplex.com で作成されたボンディングカーブは、2026年10月29日以降、デフォルトで `burnLp: true` を設定するため、LP ポジション全体がグラデュエーション時にバーンされます
- **それ以外はプログラムロック** — その日付より前に作成されたボンディングカーブ、または `burnLp: false` のボンディングカーブは、LP トークンをバケット署名者 PDA に保持し、その `lpLockSchedule` の開始条件とクリフ条件は `Never` です
- **オンチェーンで検証可能** — `RaydiumCpmmBucketV2` アカウントを取得し、`extensions.burnLp`、`lpTokensBurned`、`extensions.lpLockSchedule` を読み取ります
- **自動的に発生** — バーンまたはロックはグラデュエーション命令の中で実行され、手動操作は不要です

## グラデュエーション時の LP トークンの結果

Raydium CPMM バケットの設定（バケット作成時に決まります）が結果を決めます。この 2 つのオプションは排他的で、両方を設定すると `BurnLpConflictsWithLpLockSchedule`（263）が返されます。

| 結果 | バケット設定 | グラデュエーション時の動作 | 主な発生元 |
|---------|---------------------|----------------------------|----------------|
| **バーン** | `extensions.burnLp` が `Some` | ミントされた LP ポジション全体が Raydium 署名者からバーンされ、`lpTokensBurned` が `lpTokenBalance` に設定されます。バケット署名者の LP ATA は作成されません | 2026年10月29日以降に Genesis API または metaplex.com で作成されたボンディングカーブ（`burnLp` のデフォルトは `true`） |
| **プログラムロック** | `extensions.lpLockSchedule` が `Some` で、`startCondition` と `cliffCondition` が `Never` | LP トークンはバケット署名者の ATA に転送され、どのウォレットも請求できません | 2026年10月29日より前に作成されたボンディングカーブ、または `burnLp: false` のもの |

SDK で直接構築したバケットでは、LP を請求可能にしたりベスティングさせたりすることもできます。すべての LP ポリシーは [Raydium CPMM グラデュエーション](/ja/smart-contracts/genesis/raydium-cpmm-graduation#managing-raydium-lp-tokens)に一覧があります。

{% callout type="note" %}
一部のプラットフォームでは、ロックのことを「バーン」と呼びます。Genesis では両方の用語を文字どおりの意味で使います。**バーン**された LP ポジションは SPL Token の burn 命令で破棄され、LP トークンは残りません。**プログラムロック**された LP ポジションは、どのウォレットもアクセスできない検証可能なオンチェーンアカウントに残ります。
{% /callout %}

## LP トークンのバーンの仕組み

LP のバーンは `graduateToRaydiumCpmmV2` の中で LP ポジション全体を破棄するため、プールの流動性は二度と引き出せません。

1. ボンディングカーブが完売する（`baseTokenBalance` がゼロに達する）
2. グラデュエーションが発火する — 蓄積された SOL とトークンが Raydium CPMM プールに移行する
3. Raydium が LP トークンを Raydium 署名者 PDA にミントする
4. バケットに `BurnLp` 拡張があるため、プログラムは Raydium 署名者の LP アカウントから LP の全量をバーンする
5. バケットは `lpTokenBalance`（ミントされた LP）と `lpTokensBurned`（`lpTokenBalance` と等しい）を記録する

LP のバーンはクリエイター手数料に影響しません。グラデュエーション後のクリエイター手数料は LP トークンからではなく、Raydium のプールクリエイター手数料から支払われます。[クリエイター手数料](/ja/smart-contracts/genesis/creator-fees)を参照してください。

SDK でローンチを構築する開発者は、`addRaydiumCpmmBucketV2` の `burnLp: true` 引数でバーンを有効にします。[Raydium CPMM グラデュエーション](/ja/smart-contracts/genesis/raydium-cpmm-graduation)を参照してください。Genesis API の呼び出し元は、ボンディングカーブの `RaydiumLP` ファンドフローの `burnLp` フィールドで制御します。[ボンディングカーブの LP バーン](/ja/api/create-launch#bonding-curve-lp-burn)を参照してください。

## LP トークンのロックの仕組み

プログラムロックは、LP トークンを**バケット署名者 PDA**（秘密鍵を持たないプログラム派生アドレス）が所有する ATA にデポジットします。`RaydiumCpmmBucketV2` アカウントは `lpLockSchedule.startCondition` と `cliffCondition` の両方を `{ __kind: 'Never' }` に設定し、引き出しを防ぎます。

1. ボンディングカーブが完売する（`baseTokenBalance` がゼロに達する）
2. グラデュエーションが発火する — 蓄積された SOL とトークンが Raydium CPMM プールに移行する
3. Raydium が LP トークンを Genesis プログラムに返す
4. LP トークンはバケット署名者の ATA にデポジットされる
5. `lpLockSchedule` の開始条件とクリフ条件は `Never` のため、LP トークンはプログラムロックされたままになる

## オンチェーンでの LP トークンの検証 {% #verifying-lp-tokens-onchain %}

`RaydiumCpmmBucketV2` アカウントを取得すると、グラデュエーション済みボンディングカーブの LP がバーンされたのかプログラムロックされたのかが分かります。

### アカウントの導出

関係する 3 つのアカウント：

| アカウント | 説明 | 導出方法 |
|---------|-------------|---------------|
| **Raydium Bucket PDA** | グラデュエーション状態と LP ポリシーを保存する `RaydiumCpmmBucketV2` アカウント | `findRaydiumCpmmBucketV2Pda(umi, { genesisAccount, bucketIndex })` |
| **Bucket Signer PDA** | ロックの場合に LP トークン ATA を所有する PDA — 秘密鍵を持たない | `findRaydiumBucketSignerPda(umi, { bucket })` |
| **Bucket Signer ATA** | プログラムロックされた LP トークンを保持する関連トークンアカウント。バーンの場合は作成されない | バケット署名者 + LP ミントを使用した標準的な ATA 導出 |

### バケットの取得と確認

```typescript {% title="verify-lp-tokens.ts" showLineNumbers=true %}
import {
  genesis,
  findRaydiumCpmmBucketV2Pda,
  fetchRaydiumCpmmBucketV2,
  findRaydiumBucketSignerPda,
  findLpMintPda,
  RAYDIUM_CP_SWAP_PROGRAM_ID_MAINNET,
} from '@metaplex-foundation/genesis';
import { publicKey } from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';

const umi = createUmi('https://api.mainnet-beta.solana.com').use(genesis());

const genesisAccount = publicKey('YOUR_GENESIS_ACCOUNT_PUBKEY');

// 1. Derive the Raydium bucket PDA
const [raydiumBucketPda] = findRaydiumCpmmBucketV2Pda(umi, {
  genesisAccount,
  bucketIndex: 0,
});

// 2. Fetch the bucket account
const raydiumBucket = await fetchRaydiumCpmmBucketV2(umi, raydiumBucketPda);
console.log('LP token balance:', raydiumBucket.lpTokenBalance);

// 3. Burned? The BurnLp extension is set and every LP token was burned
if (raydiumBucket.extensions.burnLp.__option === 'Some') {
  console.log('LP policy: burned at graduation');
  console.log('LP tokens burned:', raydiumBucket.lpTokensBurned);
  // Expected after graduation: lpTokensBurned === lpTokenBalance
}

// 4. Program-locked? The lock schedule never opens
const lpLockSchedule = raydiumBucket.extensions.lpLockSchedule;
if (lpLockSchedule.__option === 'Some') {
  console.log('LP policy: program-locked');
  console.log('LP lock start condition:', lpLockSchedule.value.startCondition.__kind);
  console.log('LP lock cliff condition:', lpLockSchedule.value.cliffCondition.__kind);
  // Expected output: both "Never"

  // 5. Derive where the locked LP tokens are held
  const [bucketSignerPda] = findRaydiumBucketSignerPda(umi, {
    bucket: raydiumBucketPda,
  });
  const [lpMint] = findLpMintPda(umi, RAYDIUM_CP_SWAP_PROGRAM_ID_MAINNET, raydiumBucket.poolState);
  const [bucketSignerAta] = findAssociatedTokenPda(umi, {
    mint: lpMint,
    owner: bucketSignerPda,
  });

  console.log('Bucket signer (LP token owner):', bucketSignerPda);
  console.log('LP mint:', lpMint);
  console.log('Bucket signer ATA (holds LP tokens):', bucketSignerAta);
}
```

### バーンされた LP ポジションの期待される出力

グラデュエーション時に LP をバーンしたボンディングカーブでは、残高が一致して出力されます：

```
LP token balance: 123456789
LP policy: burned at graduation
LP tokens burned: 123456789
```

`lpTokensBurned` が `lpTokenBalance` と等しいことは、LP ポジション全体がグラデュエーション時に破棄されたことを証明します。

### プログラムロックされた LP ポジションの期待される出力

LP をプログラムロックしたボンディングカーブでは、`Never` 条件が出力されます：

```
LP token balance: 123456789
LP policy: program-locked
LP lock start condition: Never
LP lock cliff condition: Never
Bucket signer (LP token owner): <PDA address>
LP mint: <LP mint address>
Bucket signer ATA (holds LP tokens): <ATA address>
```

`startCondition.__kind` の値が `Never` であることはベスティングが開始されないことを確認し、`cliffCondition` の `Never` はクリフリリースがないことを確認します。これらを合わせて、LP トークンが引き出せないことを証明します。

## RaydiumCpmmBucketV2 アカウントフィールド

LP の結果を表す `RaydiumCpmmBucketV2` アカウントのフィールドは次のとおりです：

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `lpTokenBalance` | `bigint` | グラデュエーション時にバケットへミントされた LP トークンの数 |
| `lpTokensBurned` | `bigint` | 累計バーン済み LP トークン — グラデュエーション時に LP がバーンされた場合は `lpTokenBalance` と等しい |
| `lpClaimAuthority` | `Option<PublicKey>` | LP トークンを請求またはバーンできる権限 — 権限が設定されていない場合は `None` |
| `lpTokensClaimed` | `bigint` | 累計請求済み LP トークン（バーンされた場合や完全にロックされている場合はゼロ） |
| `bucketSigner` | `PublicKey` | プログラムロックされた LP トークンを保持する ATA を所有する PDA |
| `extensions.burnLp` | `Option<BurnLp>` | グラデュエーションで LP ポジションをバーンする場合は `Some` |
| `extensions.lpLockSchedule` | `Option<ClaimSchedule>` | LP トークンのベスティングスケジュール — プログラムロックでは `startCondition` が `Never` |
| `poolState` | `PublicKey` | Raydium CPMM プール状態アカウントのアドレス（LP ミントではない — LP ミントを取得するにはプール状態を読み取ります） |

### ClaimSchedule フィールド

`lpLockSchedule` 拡張は以下のフィールドを持つ `ClaimSchedule` です：

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `startCondition` | `Condition` | 請求が開始できるタイミング — プログラムロックの場合は `{ __kind: 'Never' }` |
| `duration` | `bigint` | ベスティング期間（秒）（開始が `Never` の場合は無関係） |
| `period` | `bigint` | ベスティング期間の間隔（開始が `Never` の場合は無関係） |
| `cliffCondition` | `Condition` | ベスティングのクリフ条件 — LP ロックの場合も `{ __kind: 'Never' }` |
| `cliffAmountBps` | `number` | クリフアンロックパーセンテージ（ベーシスポイント）（開始が `Never` の場合は無関係） |

{% callout type="note" %}
`duration`、`period`、`cliffAmountBps` フィールドは `ClaimSchedule` 構造体に存在しますが、`startCondition` と `cliffCondition` の両方が `Never` の場合、機能的には無関係です。ベスティングもクリフリリースも開始できません。
{% /callout %}

## 注意事項

- バーンのデフォルトは、2026年10月29日以降に Genesis API または metaplex.com で作成されたボンディングカーブに適用されます。それより前に作成されたボンディングカーブはプログラムロックのままです。結果はバケット作成時に固定され、グラデュエーション後に変更することはできません。
- Genesis API では、`burnLp` はボンディングカーブのローンチにのみ適用されます。Launch Pool とプレセールの `RaydiumLP` ファンドフローはこれを受け付けません。
- `burnLp` と `lpLockSchedule` を同じバケットに設定することはできません（`BurnLpConflictsWithLpLockSchedule`、263）。
- バーンの場合、バケット署名者の LP ATA は作成されないため、ATA が存在しないのは想定どおりで、エラーではありません。

## FAQ

### グラデュエーション時に LP トークンはバーンされますか、それともロックされますか？

Raydium CPMM バケットによって異なります。バケットに `BurnLp` 拡張がある場合、LP ポジション全体がグラデュエーション時にバーンされます。Genesis API または metaplex.com で作成されたボンディングカーブは、2026年10月29日以降、デフォルトでこれを設定します。それ以外の場合、LP トークンはバケット署名者 PDA が保持し、`Never` 条件のロックスケジュールによってプログラムロックされます。

### グラデュエーション済みボンディングカーブの LP トークンを引き出せるウォレットはありますか？

いいえ、どちらの結果でも引き出せません。バーンされた LP トークンはもう存在しません。プログラムロックされた LP トークンは、`startCondition` と `cliffCondition` が `Never` の `lpLockSchedule` の下にあり、リリースできる命令や権限はありません。

### LP トークンがどうなったかをオンチェーンでどのように検証できますか？

Genesis SDK で `RaydiumCpmmBucketV2` アカウントを取得します。`extensions.burnLp` が `Some` で `lpTokensBurned` が `lpTokenBalance` と等しければ、LP はバーンされています。`extensions.lpLockSchedule` が `Some` で `startCondition` と `cliffCondition` の両方が `Never` であれば、LP はプログラムロックされています。コード例全体は[オンチェーンでの LP トークンの検証](#verifying-lp-tokens-onchain)を参照してください。

### LP トークンをバーンすることとプログラムロックすることの違いは何ですか？

バーンは SPL Token の burn 命令でトークンを破棄し、流通から永続的に削除します。プログラムロックは、ベスティングを `Never` に設定した PDA にトークンを転送します。トークンはオンチェーンに残りますが、どのウォレットも引き出せません。どちらも流動性を永続的にします。

## 用語集

| 用語 | 定義 |
|------|------------|
| **Graduation** | ボンディングカーブが完売したときにトリガーされる自動プロセス — 蓄積された SOL とトークンを Raydium CPMM プールに移行 |
| **LP Token** | Raydium CPMM プールのシェアを表す流動性プロバイダートークン |
| **BurnLp** | グラデュエーション時に LP ポジション全体をバーンする Raydium CPMM バケット拡張 |
| **Program-Locked** | 引き出し経路のない PDA 所有アカウントに保持されたトークン — アクセス不可だがオンチェーンで検証可能 |
| **Bucket Signer PDA** | プログラムロックされた LP トークンを保持する ATA を所有するプログラム派生アドレス；秘密鍵を持たない |
| **ClaimSchedule** | 開始条件、期間、間隔、クリフを持つベスティング設定 — Raydium バケットで LP トークンのリリースルールを定義するために使用 |
| **Condition: Never** | 決して満たされない条件バリアント — `lpLockSchedule` の `startCondition` と `cliffCondition` の両方として使用され、LP トークンの請求を防止 |
| **RaydiumCpmmBucketV2** | Raydium プール参照、LP トークン残高、バーン済み LP 数、LP ポリシーを含むグラデュエーション後の状態を保存する Genesis アカウント |
