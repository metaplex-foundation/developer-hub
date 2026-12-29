// [IMPORTS]
import {
  buildClmmGraduationPlan,
  buildClmmPostGraduationCrank,
  checkClmmLaunchReadiness,
  fetchClmmGraduationContext,
  findAvailableClmmPoolSeedIndex,
  findRaydiumClmmBucketV2Pda,
  genesis,
} from '@metaplex-foundation/genesis'
import { createLutForTransactionBuilder, mplToolbox } from '@metaplex-foundation/mpl-toolbox'
import { keypairIdentity, publicKey, TransactionBuilder } from '@metaplex-foundation/umi'
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
// [/IMPORTS]

// [SETUP]
const umi = createUmi('https://api.mainnet-beta.solana.com')
  .use(mplToolbox())
  .use(genesis())

// umi.use(keypairIdentity(yourKeypair))

const genesisAccount = publicKey('YOUR_GENESIS_ACCOUNT')

// Graduation transactions are too large for legacy transactions:
// send them as v0 transactions with an address lookup table.
async function sendWithLookupTable(builder: TransactionBuilder) {
  const recentSlot = await umi.rpc.getSlot({ commitment: 'finalized' })
  const [lutBuilders, luts] = createLutForTransactionBuilder(umi, builder, recentSlot)
  for (const lutBuilder of lutBuilders) await lutBuilder.sendAndConfirm(umi)
  // A new lookup table can be used from the next slot on
  const extendedAt = await umi.rpc.getSlot({ commitment: 'confirmed' })
  while ((await umi.rpc.getSlot({ commitment: 'confirmed' })) <= extendedAt) {
    await new Promise((resolve) => setTimeout(resolve, 400))
  }
  await builder.setAddressLookupTables(luts).sendAndConfirm(umi)
}
// [/SETUP]

// [MAIN]
const [clmmBucket] = findRaydiumClmmBucketV2Pda(umi, { genesisAccount, bucketIndex: 0 })

// 1. Preflight: funding, AmmConfig, seed index, position plan and rent.
// Pass { env: 'devnet' } to the CLMM helpers on devnet.
const readiness = await checkClmmLaunchReadiness(umi, clmmBucket)
for (const check of readiness.checks) {
  if (!check.ok) console.log(`[${check.level}] ${check.name}: ${check.message}`)
}

// 2. If another pool took the configured seed index, repoint atomically.
let repointToSeedIndex: number | undefined
const seedCheck = readiness.checks.find((check) => check.name === 'pool-seed-index')
const ctx = await fetchClmmGraduationContext(umi, clmmBucket)
if (seedCheck && !seedCheck.ok) {
  const free = await findAvailableClmmPoolSeedIndex(umi, ctx.baseMint, ctx.bucket.ammConfig, {
    quoteMint: ctx.quoteMint,
  })
  repointToSeedIndex = free.poolSeedIndex
}

// Repointing fixes only the seed index: any other error-level check still blocks graduation.
const blocking = readiness.checks.filter(
  (check) => !check.ok && check.level === 'error' && check.name !== 'pool-seed-index'
)
if (blocking.length > 0) {
  throw new Error('CLMM bucket is not ready to graduate')
}

// 3. Graduate + first 2 positions in one transaction, then up to 3 opens per transaction.
const plan = buildClmmGraduationPlan(umi, ctx, { repointToSeedIndex })
for (const transaction of plan.transactions) {
  await sendWithLookupTable(transaction)
}

// 4. After the last position opens: roll over unused base tokens and sweep
// undeployed tokens to the position NFT owner.
const graduated = await fetchClmmGraduationContext(umi, clmmBucket)
const crank = await buildClmmPostGraduationCrank(umi, graduated)
await crank.sendAndConfirm(umi)

console.log('Pool:', graduated.pool.poolState)
console.log('Positions opened:', graduated.bucket.positionsOpened, '/', graduated.bucket.positionCount)
console.log('Graduated at:', graduated.bucket.graduateCondition.triggeredTimestamp)
// [/MAIN]

// [OUTPUT]
// Pool: <RAYDIUM_CLMM_POOL_STATE>
// Positions opened: 3 / 3
// Graduated at: { __option: 'Some', value: 1767229200n }
// [/OUTPUT]
