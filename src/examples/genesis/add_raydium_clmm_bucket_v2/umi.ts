// [IMPORTS]
import {
  addRaydiumClmmBucketV2,
  buildClmmPositionPlan,
  clmmPositionsFromValueShares,
  CollectFeeOn,
  createTimeAbsoluteCondition,
  deriveRaydiumClmmPoolAccounts,
  findAvailableClmmPoolSeedIndex,
  findRaydiumClmmBucketV2Pda,
  findUnlockedBucketV2Pda,
  genesis,
  WRAPPED_SOL_MINT,
} from '@metaplex-foundation/genesis'
import { mplToolbox, setComputeUnitLimit } from '@metaplex-foundation/mpl-toolbox'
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
// A Raydium CLMM AmmConfig (fee tier + tick spacing), e.g. from
// https://api-v3.raydium.io/main/clmm-config
const ammConfig = publicKey('RAYDIUM_CLMM_AMM_CONFIG')
const positionNftOwner = publicKey('WALLET_THAT_RECEIVES_POSITION_NFTS')
const depositEnd = 1767225600n // Sale depositEndCondition time (Unix seconds)
// [/SETUP]

// [MAIN]
const [clmmBucket] = findRaydiumClmmBucketV2Pda(umi, { genesisAccount, bucketIndex: 0 })
const [treasuryBucket] = findUnlockedBucketV2Pda(umi, { genesisAccount, bucketIndex: 0 })

// Pool token ordering decides which token funds a band above or below the price.
const { isBaseMintToken0 } = deriveRaydiumClmmPoolAccounts(umi, baseMint, ammConfig, {
  quoteMint: WRAPPED_SOL_MINT,
})

// Author the liquidity shape as price ranges around the launch price plus a share
// of the pot's value. Positions open in this order, and the last one absorbs
// leftovers, so a straddling band goes last.
const plan = clmmPositionsFromValueShares(
  [
    { lowerPercent: 100, upperPercent: 400, valuePercent: 20 }, // above launch price: base only
    { lowerPercent: -80, upperPercent: -50, valuePercent: 20 }, // below launch price: quote only
    { lowerPercent: -50, upperPercent: 100, valuePercent: 60 }, // around launch price: both
  ],
  { isBaseMintToken0 }
)
console.log('Projected residue (bps of pot value):', plan.projection.residueBps)

// Pick an unused pool seed index for this mint pair + AmmConfig.
const { poolSeedIndex } = await findAvailableClmmPoolSeedIndex(umi, baseMint, ammConfig, {
  quoteMint: WRAPPED_SOL_MINT,
})

const { positionCount, positions } = buildClmmPositionPlan(plan)

await addRaydiumClmmBucketV2(umi, {
  genesisAccount,
  baseMint,
  quoteMint: WRAPPED_SOL_MINT,
  ammConfig,
  bucketIndex: 0,
  poolSeedIndex,

  // Base tokens reserved for the pool. Size it to the sale allocation
  // multiplied by the share of proceeds sent here.
  baseTokenAllocation: 120_000_000_000_000n, // 120,000 tokens at 9 decimals
  startCondition: createTimeAbsoluteCondition(depositEnd),

  positionNftOwner, // receives every position NFT, so it controls the liquidity
  positionCount,
  positions,

  collectFeeOn: CollectFeeOn.Input, // Raydium's default: fees in each swap's input token
  // dynamicFeeConfig: publicKey('RAYDIUM_DYNAMIC_FEE_CONFIG'), // optional: enable dynamic fees

  backendSigner: null,
  postponableStart: null,
  deferPoolCreationCost: false, // the payer pre-funds pool creation rent now
  endBehaviors: [
    { __kind: 'BaseTokenRollover', padding: Array(4).fill(0), destinationBucket: treasuryBucket, percentageBps: 10_000, processed: false },
    { __kind: 'ReallocateBaseTokensOnFailure', padding: Array(4).fill(0), destinationBucket: treasuryBucket, percentageBps: 10_000, processed: false },
  ],
})
  // The program simulates the position plan, so allow more compute
  .prepend(setComputeUnitLimit(umi, { units: 400_000 }))
  .sendAndConfirm(umi)

console.log('Raydium CLMM bucket:', clmmBucket)
console.log('Pool seed index:', poolSeedIndex)
// [/MAIN]

// [OUTPUT]
// Projected residue (bps of pot value): <RESIDUE_BPS>
// Raydium CLMM bucket: <RAYDIUM_CLMM_BUCKET_PDA>
// Pool seed index: <POOL_SEED_INDEX>
// [/OUTPUT]
