import { execute } from '@rocketh'
import { keccak256, toBytes, zeroHash } from 'viem'

export default execute(
  async ({
    get,
    namedAccounts: { deployer },
    network,
  }) => {
    console.log(`🌐 Setting up .epix TLD with enhanced features on ${network.name}...`)
    console.log(`📝 Deployer: ${deployer}`)
    console.log(`✨ Features: 1-char domains, emojis, unicode, premium pricing`)

    // Get permanent registrar deployment
    const permanentRegistrar = await get('PermanentRegistrar')
    console.log(`🏛️  Enhanced Permanent Registrar: ${permanentRegistrar.address}`)

  // Try to get Root from deployments first, then fallback to network-specific addresses
  let rootAddress: string
  try {
    const root = await get('Root')
    rootAddress = root.address
    console.log(`🌍 Root contract: ${rootAddress} (from deployment)`)
  } catch (error) {
    // Fallback to network-specific Root contract addresses
    const networkRoots = {
      epix_testnet: "0x61cfd018bef396843be5761655a6f327ecc29dbc",
      epix: "0x61cfd018bef396843be5761655a6f327ecc29dbc", // Legacy testnet alias
    }

    rootAddress = networkRoots[network.name as keyof typeof networkRoots]

    if (!rootAddress) {
      console.log(`⚠️  Root contract not found in deployments and no fallback configured for ${network.name}`)
      console.log(`   This is expected for fresh deployments where Root will be deployed separately`)
      return
    }

    console.log(`🌍 Root contract: ${rootAddress} (from network config)`)
  }

    console.log(`🏷️  EPIX label hash: ${keccak256(toBytes('epix'))}`)
    console.log(`� Root contract: ${rootAddress}`)
    console.log(`🏛️  Registrar will be set as .epix TLD owner`)

    console.log(`🤖 TLD setup information prepared for final automation step`)
    console.log(`   Root contract: ${rootAddress}`)
    console.log(`   Required call: setSubnodeOwner(0x0, ${keccak256(toBytes('epix'))}, ${permanentRegistrar.address})`)

    console.log(`✅ Enhanced .epix TLD configuration prepared!`)
  },
  {
    id: 'setup_epix_tld',
    tags: ['SetupEpixTLD', 'permanent', 'setup'],
    dependencies: ['PermanentRegistrar'],
    runAtTheEnd: true,
  }
)
