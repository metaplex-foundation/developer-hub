// [IMPORTS]
import {
  findRaydiumBucketSignerPda,
  genesis,
  setClaimScheduleBucketV2Behaviors,
  triggerBehaviorsV2,
} from '@metaplex-foundation/genesis'
import {
  createTokenIfMissing,
  findAssociatedTokenPda,
  mplToolbox,
} from '@metaplex-foundation/mpl-toolbox'
import { keypairIdentity, publicKey } from '@metaplex-foundation/umi'
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
// [/IMPORTS]

// [SETUP]
const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplToolbox())
  .use(genesis())

// umi.use(keypairIdentity(yourKeypair))

const genesisAccount = publicKey('YOUR_GENESIS_ACCOUNT')
const baseMint = publicKey('YOUR_PROJECT_TOKEN_MINT')
const quoteMint = publicKey('So11111111111111111111111111111111111111112')
const vestingBucket = publicKey('CLAIM_SCHEDULE_BUCKET_PDA')
const destinationBucket = publicKey('UNLOCKED_BUCKET_PDA')
// The Raydium bucket that a TimeRelative start or cliff counts from.
const raydiumBucket = publicKey('RAYDIUM_BUCKET_PDA')
const [destinationQuoteTokenAccount] = findAssociatedTokenPda(umi, {
  owner: destinationBucket,
  mint: quoteMint,
})
// A Raydium bucket's quote token account belongs to its bucket signer.
const [raydiumBucketSigner] = findRaydiumBucketSignerPda(umi, {
  bucket: raydiumBucket,
})
const [raydiumQuoteTokenAccount] = findAssociatedTokenPda(umi, {
  owner: raydiumBucketSigner,
  mint: quoteMint,
})
// [/SETUP]

// [MAIN]
// Configure before finalizeV2.
await setClaimScheduleBucketV2Behaviors(umi, {
  genesisAccount,
  bucket: vestingBucket,
  authority: umi.identity,
  padding: Array(3).fill(0),
  endBehaviors: [
    {
      __kind: 'ReallocateBaseTokensOnCancel',
      processed: false,
      padding: Array(6).fill(0),
      destinationBucket,
    },
  ],
}).sendAndConfirm(umi)

// Run after finalization and after cancelClaimScheduleBucketV2 ends the bucket.
// The program reads the second account of each remaining pair as a token
// account, so it must exist. A claim from the Unlocked bucket closes its
// wrapped-SOL account, so create that account first. The Raydium signer's
// account is created the same way, in case it is missing.
// createTokenIfMissing does nothing when the account is already there.
//
// Pass the Raydium pair when the schedule's start or cliff is a TimeRelative
// condition on that bucket that has not been stamped yet. The launch must have
// graduated. For a schedule with fixed dates, leave out the pair and the
// second createTokenIfMissing.
await createTokenIfMissing(umi, {
  mint: quoteMint,
  owner: destinationBucket,
})
  .add(
    createTokenIfMissing(umi, {
      mint: quoteMint,
      owner: raydiumBucketSigner,
    })
  )
  .add(
    triggerBehaviorsV2(umi, {
      genesisAccount,
      primaryBucket: vestingBucket,
      baseMint,
      quoteMint,
    }).addRemainingAccounts([
      { pubkey: destinationBucket, isSigner: false, isWritable: true },
      {
        pubkey: destinationQuoteTokenAccount,
        isSigner: false,
        isWritable: true,
      },
      // Reference pair: the Raydium bucket, then its signer's quote account.
      // Neither signs, and the program only reads them.
      { pubkey: raydiumBucket, isSigner: false, isWritable: false },
      {
        pubkey: raydiumQuoteTokenAccount,
        isSigner: false,
        isWritable: false,
      },
    ])
  )
  .sendAndConfirm(umi)
// [/MAIN]

// [OUTPUT]
// The unvested remainder is moved to the destination UnlockedBucketV2 balance.
// [/OUTPUT]
