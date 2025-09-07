import { execute, artifacts } from '@rocketh'
import { parseEther, formatEther } from 'viem'

export default execute(
  async ({
    deploy,
    namedAccounts: { deployer },
    network,
  }) => {
    console.log(`🏷️  Deploying PremiumPriceOracle on ${network.name}...`)
    console.log(`📝 Deployer: ${deployer}`)

    // Network-specific pricing
    const basePriceInWei = parseEther("10000") // 10,000 EPIX base price
    const premiumPriceInWei = parseEther("100000") // 100,000 EPIX premium price

    console.log(`💰 Base price (5+ chars): ${formatEther(basePriceInWei)} EPIX`)
    console.log(`💰 Premium price: ${formatEther(premiumPriceInWei)} EPIX`)
    console.log(`💎 Premium pricing structure:`)
    console.log(`   • 1-character: 100,000,000 EPIX (10,000x multiplier)`)
    console.log(`   • 2-character: 1,000,000 EPIX (100x multiplier)`)
    console.log(`   • 3-character: 500,000 EPIX (50x multiplier)`)
    console.log(`   • 4-character: 100,000 EPIX (10x multiplier)`)
    console.log(`   • 5+ character: 10,000 EPIX (1x multiplier)`)

    const deployment = await deploy('PremiumPriceOracle', {
      account: deployer,
      artifact: artifacts.PremiumPriceOracle,
      args: [basePriceInWei, premiumPriceInWei],
    })

    console.log(`✅ PremiumPriceOracle deployed to: ${deployment.address}`)
    console.log(`🤖 Premium pricing will be configured automatically in final automation step`)

    return deployment
  },
  {
    id: 'deploy_premium_price_oracle',
    tags: ['PremiumPriceOracle', 'permanent'],
  }
)


