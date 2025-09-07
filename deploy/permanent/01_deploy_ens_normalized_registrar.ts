import { execute, artifacts } from '@rocketh'
import { namehash } from 'viem'

export default execute(
  async ({
    deploy,
    namedAccounts: { deployer },
    network,
    get,
  }) => {
    console.log(`🏛️  Deploying ENS-Normalized PermanentRegistrar on ${network.name}...`)
    console.log(`📝 Deployer: ${deployer}`)
    console.log(`✨ Features: ENS normalization, confusable detection, security validation`)

    // Get price oracle deployment
    const priceOracle = await get('PremiumPriceOracle')
    console.log(`💰 Price Oracle: ${priceOracle.address}`)

    // Get ENS Registry deployment (should be deployed as part of complete system)
    let ensRegistryAddress: string
    try {
      const ensRegistry = await get('ENSRegistry')
      ensRegistryAddress = ensRegistry.address
      console.log(`🏛️  ENS Registry: ${ensRegistryAddress} (from deployment)`)
    } catch (error) {
      // Fallback to network-specific addresses for existing networks
      const networkRegistries = {
        epix_testnet: "0x4e5e0552879c274b17aeb680d064c0ceafcfe4c0",
        epix: "0x4e5e0552879c274b17aeb680d064c0ceafcfe4c0", // Legacy testnet alias
      }
      
      ensRegistryAddress = networkRegistries[network.name as keyof typeof networkRegistries]
      
      if (!ensRegistryAddress) {
        throw new Error(`ENS Registry not found in deployments and no fallback configured for network: ${network.name}`)
      }
      
      console.log(`🏛️  ENS Registry: ${ensRegistryAddress} (from network config)`)
    }

    // Calculate the .epix base node hash
    const epixBaseNode = namehash('epix')
    console.log(`🌐 .epix base node: ${epixBaseNode}`)

    const deployment = await deploy('PermanentRegistrar', {
      account: deployer,
      artifact: artifacts.ENSNormalizedPermanentRegistrar,
      args: [ensRegistryAddress, epixBaseNode, priceOracle.address],
    })

    console.log(`✅ ENS-Normalized PermanentRegistrar deployed to: ${deployment.address}`)
    console.log(`🔒 ENS normalization and security features enabled`)
    console.log(`🤖 Enhanced features will be tested automatically in final automation step`)
    
    return deployment
  },
  {
    id: 'deploy_permanent_registrar',
    tags: ['PermanentRegistrar', 'ENSNormalizedRegistrar', 'permanent'],
    dependencies: ['PremiumPriceOracle'],
  }
)
