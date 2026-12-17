// [IMPORTS]
import { dasApi } from '@metaplex-foundation/digital-asset-standard-api'
import { getAssetWithProof, mplBubblegum, transferV2 } from '@metaplex-foundation/mpl-bubblegum'
import { keypairIdentity, publicKey } from '@metaplex-foundation/umi'
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
import { readFileSync } from 'fs'
// [/IMPORTS]

// [SETUP]
// getAssetWithProof calls getAsset and getAssetProof, so this needs a
// DAS-capable RPC. useV1 requires Umi 1.6.0 or later.
const umi = createUmi('YOUR_DAS_ENABLED_RPC_URL')
  .use(mplBubblegum())
  .use(dasApi())

// Load a funded keypair. The identity signs and pays for the transfer,
// and must be the cNFT's owner or its delegate.
const walletFile = '/path/to/your/keypair.json' // <-- UPDATE THIS PATH
const secretKey = JSON.parse(readFileSync(walletFile, 'utf-8'))
const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(secretKey))
umi.use(keypairIdentity(keypair))

const assetId = publicKey('YOUR_ASSET_ID')
const newLeafOwner = publicKey('NEW_OWNER_ADDRESS')

// truncateCanopy removes the proof nodes already stored in the canopy.
const assetWithProof = await getAssetWithProof(umi, assetId, {
  truncateCanopy: true,
})
// [/SETUP]

// [MAIN]
await transferV2(umi, {
  ...assetWithProof,
  authority: umi.identity,
  newLeafOwner,
  // If the cNFT is part of a collection, pass the core collection.
  //coreCollection: coreCollection.publicKey,
})
  .useV1()
  .sendAndConfirm(umi)
// [/MAIN]

// [OUTPUT]
// cNFT transferred to the new owner in a V1 transaction
// [/OUTPUT]
