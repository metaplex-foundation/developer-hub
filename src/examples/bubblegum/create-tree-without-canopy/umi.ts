// [IMPORTS]
import { createTreeV2, mplBubblegum } from '@metaplex-foundation/mpl-bubblegum'
import { generateSigner } from '@metaplex-foundation/umi'
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
// [/IMPORTS]

// [SETUP]
const umi = createUmi('https://api.devnet.solana.com').use(mplBubblegum())

const merkleTree = generateSigner(umi)
// [/SETUP]

// [MAIN]
const builder = await createTreeV2(umi, {
  merkleTree,
  maxDepth: 30,
  maxBufferSize: 512,
  canopyDepth: 0, // 30 proof nodes per transaction: use V1 transactions
})

await builder.sendAndConfirm(umi)
// [/MAIN]

// [OUTPUT]
// Depth-30 tree created with no canopy
// [/OUTPUT]
