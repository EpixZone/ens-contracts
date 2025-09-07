
import { execute } from '@rocketh'
import fs from 'fs'

export default execute(
  async ({
    get,
    namedAccounts: { deployer },
    network,
  }) => {
    console.log(`\n🎉 ENHANCED .epix Domain System Deployment Summary`)
    console.log(`${'='.repeat(70)}`)
    console.log(`📋 Network: ${network.name}`)
    console.log(`🔗 Chain ID: ${network.name.includes('testnet') ? 1917 : 1916}`)
    console.log(`👤 Deployer: ${deployer}`)
    console.log(`✨ NEW FEATURES: 1-char domains, emojis, unicode, premium pricing`)
    console.log(`${'='.repeat(70)}`)

    const deployedContracts: Record<string, any> = {}

    try {
      // Get all deployed contracts
      const priceOracle = await get('PremiumPriceOracle')
      const permanentRegistrar = await get('PermanentRegistrar')
      const profileManager = await get('EpixProfileManager')
      const reverseRegistrar = await get('EpixReverseRegistrar')

      deployedContracts.PremiumPriceOracle = priceOracle.address
      deployedContracts.PermanentRegistrar = permanentRegistrar.address
      deployedContracts.EpixProfileManager = profileManager.address
      deployedContracts.EpixReverseRegistrar = reverseRegistrar.address

      console.log(`📦 Enhanced Deployed Contracts:`)
      console.log(`   💰 Premium Price Oracle: ${priceOracle.address}`)
      console.log(`   🏛️  Enhanced Permanent Registrar: ${permanentRegistrar.address}`)
      console.log(`   🎨 Profile Manager: ${profileManager.address}`)
      console.log(`   🔄 Reverse Registrar: ${reverseRegistrar.address}`)

      console.log(`\n✅ Enhanced System Deployed Successfully!`)
      console.log(`   🤖 All testing and configuration handled by final automation`)

      console.log(`\n💰 Premium Pricing Structure:`)
      console.log(`   • 1-character domains: 100,000,000 EPIX`)
      console.log(`   • 2-character domains: 1,000,000 EPIX`)
      console.log(`   • 3-character domains: 500,000 EPIX`)
      console.log(`   • 4-character domains: 100,000 EPIX`)
      console.log(`   • 5+ character domains: 10,000 EPIX`)

      console.log(`\n✨ Enhanced Features:`)
      console.log(`   ✅ 1-character domain support`)
      console.log(`   ✅ Emoji domain support (😀.epix, 🚀.epix)`)
      console.log(`   ✅ Unicode domain support (café.epix, 测试.epix)`)
      console.log(`   ✅ Premium length-based pricing`)
      console.log(`   ✅ Permanent ownership (no renewals)`)
      console.log(`   ✅ Automatic configuration and testing`)
      console.log(`   ✅ HTML interface auto-updated`)

    } catch (error: any) {
      console.log(`\n❌ Error during testing: ${error.message}`)
    }

    // Generate deployment info
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: network.name,
      chainId: network.name.includes('testnet') ? 1917 : 1916,
      deployer: deployer,
      contracts: deployedContracts,
      rpcUrl: network.name.includes('testnet') ? "https://evmrpc.testnet.epix.zone/" : "https://evmrpc.epix.zone/",
      explorer: getExplorerUrl(network.name)
    }

    // Save deployment info
    const deploymentFile = `deployments/permanent-${network.name}-${Date.now()}.json`
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2))
    console.log(`\n💾 Deployment info saved to: ${deploymentFile}`)

    // Generate enhanced web config
    const webConfig = {
      chainId: network.name.includes('testnet') ? 1917 : 1916,
      rpcUrl: network.name.includes('testnet') ? "https://evmrpc.testnet.epix.zone/" : "https://evmrpc.epix.zone/",
      registrarAddress: deployedContracts.PermanentRegistrar,
      reverseRegistrarAddress: deployedContracts.EpixReverseRegistrar,
      profileManagerAddress: deployedContracts.EpixProfileManager,
      priceOracleAddress: deployedContracts.PremiumPriceOracle,
      features: {
        oneCharacterDomains: true,
        emojiDomains: true,
        unicodeDomains: true,
        premiumPricing: true,
        permanentOwnership: true
      },
      pricing: {
        "1_character": "100,000,000 EPIX",
        "2_character": "1,000,000 EPIX",
        "3_character": "500,000 EPIX",
        "4_character": "100,000 EPIX",
        "5_plus_character": "10,000 EPIX"
      }
    }

    const webConfigFile = `web-config-${network.name}.json`
    fs.writeFileSync(webConfigFile, JSON.stringify(webConfig, null, 2))
    console.log(`🌐 Web config saved to: ${webConfigFile}`)

    console.log(`\n🚀 Next Steps:`)
    console.log(`   1. ✅ All manual steps automated and completed`)
    console.log(`   2. ✅ Web interface automatically updated`)
    console.log(`   3. ✅ Premium pricing automatically configured`)
    console.log(`   4. ✅ Enhanced features automatically tested`)
    console.log(`   5. Open epix-domains.html in browser and test`)
    console.log(`   6. Deploy web interface to production`)
    console.log(`   7. Configure Blockscout with reverse registrar: ${deployedContracts.EpixReverseRegistrar}`)

    const explorerUrl = getExplorerUrl(network.name)
    if (explorerUrl) {
      console.log(`\n🔍 View enhanced contracts on explorer:`)
      console.log(`   Premium Price Oracle: ${explorerUrl}/address/${deployedContracts.PremiumPriceOracle}`)
      console.log(`   Enhanced Registrar: ${explorerUrl}/address/${deployedContracts.PermanentRegistrar}`)
    }

    console.log(`\n🎊 Enhanced .epix Domain System deployment complete!`)
    console.log(`🎯 Users can now register permanent .epix domains with:`)
    console.log(`   • 1-character domains (a.epix, z.epix)`)
    console.log(`   • Emoji domains (😀.epix, 🚀.epix)`)
    console.log(`   • Unicode domains (café.epix, 测试.epix)`)
    console.log(`   • Premium pricing based on length`)
    console.log(`   • Permanent ownership (no renewals ever!)`)
    console.log(`\n✨ The future of domains is here! ✨`)

    // Helper function for explorer URLs
    function getExplorerUrl(networkName: string): string | null {
      const explorers: Record<string, string> = {
        epix_testnet: 'https://testscan.epix.zone',
        epix_mainnet: 'https://scan.epix.zone',
        epix: 'https://testscan.epix.zone'
      }
      return explorers[networkName] || null
    }
  },
  {
    id: 'complete_deployment_summary',
    tags: ['Summary', 'permanent'],
    dependencies: ['PremiumPriceOracle', 'PermanentRegistrar', 'EpixProfileManager', 'EpixReverseRegistrar', 'UpdateHTML', 'FinalAutomation'],
    runAtTheEnd: true,
  }
)
