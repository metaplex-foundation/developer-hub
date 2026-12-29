curl -X POST https://api.metaplex.com/v1/creator-rewards/claim \
  -H "Content-Type: application/json" \
  -d '{
    "wallet": "CREATOR_FEE_WALLET_ADDRESS_HERE",
    "genesisAccount": "GENESIS_ACCOUNT_ADDRESS_HERE",
    "network": "solana-mainnet"
  }'
