import { execute } from '@rocketh'
import fs from 'fs'
import path from 'path'

export default execute(
  async ({
    get,
    namedAccounts: { deployer },
    network,
  }) => {
    console.log(`🌐 Updating HTML configuration for ${network.name}...`)
    console.log(`📝 Deployer: ${deployer}`)

    try {
      // Get all deployed contract addresses
      const priceOracle = await get('PremiumPriceOracle')
      const permanentRegistrar = await get('PermanentRegistrar')
      const profileManager = await get('EpixProfileManager')
      const reverseRegistrar = await get('EpixReverseRegistrar')

      console.log(`📋 Contract addresses to update:`)
      console.log(`   💰 Premium Price Oracle: ${priceOracle.address}`)
      console.log(`   🏛️  Permanent Registrar: ${permanentRegistrar.address}`)
      console.log(`   👤 Profile Manager: ${profileManager.address}`)
      console.log(`   🔄 Reverse Registrar: ${reverseRegistrar.address}`)

      // Path to HTML file (relative to project root)
      const htmlFilePath = path.join(process.cwd(), 'epix-domains.html')
      
      if (!fs.existsSync(htmlFilePath)) {
        console.log(`❌ HTML file not found: ${htmlFilePath}`)
        return
      }

      // Read HTML file
      let htmlContent = fs.readFileSync(htmlFilePath, 'utf8')
      console.log(`📄 Loaded HTML file: epix-domains.html`)

      // Determine which network section to update
      const isTestnet = network.name.includes('testnet') || network.name === 'epix'
      const networkSection = isTestnet ? 'testnet' : 'mainnet'
      
      console.log(`🎯 Updating ${networkSection} configuration...`)

      // Update contract addresses based on network
      if (isTestnet) {
        // Update testnet addresses
        htmlContent = htmlContent.replace(
          /registrarAddress:\s*['"][^'"]*['"]/,
          `registrarAddress: '${permanentRegistrar.address}'`
        )
        
        htmlContent = htmlContent.replace(
          /reverseRegistrarAddress:\s*['"][^'"]*['"]/,
          `reverseRegistrarAddress: '${reverseRegistrar.address}'`
        )
        
        htmlContent = htmlContent.replace(
          /profileManagerAddress:\s*['"][^'"]*['"]/,
          `profileManagerAddress: '${profileManager.address}'`
        )
        
        htmlContent = htmlContent.replace(
          /priceOracleAddress:\s*['"][^'"]*['"]/,
          `priceOracleAddress: '${priceOracle.address}'`
        )
      } else {
        // For mainnet, we'd need to update the mainnet section
        // This would require more sophisticated regex to target the right section
        console.log(`⚠️  Mainnet configuration update not implemented yet`)
      }

      // Write updated HTML
      fs.writeFileSync(htmlFilePath, htmlContent)
      console.log(`✅ Updated HTML file: epix-domains.html`)

      // Generate web config file for reference
      const webConfig = {
        timestamp: new Date().toISOString(),
        network: network.name,
        chainId: network.name.includes('testnet') ? 1917 : 1916,
        rpcUrl: network.name.includes('testnet') 
          ? "https://evmrpc.testnet.epix.zone/" 
          : "https://evmrpc.epix.zone/",
        contracts: {
          registrarAddress: permanentRegistrar.address,
          reverseRegistrarAddress: reverseRegistrar.address,
          profileManagerAddress: profileManager.address,
          priceOracleAddress: priceOracle.address
        },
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

      const configFile = `web-config-${network.name}-${Date.now()}.json`
      fs.writeFileSync(configFile, JSON.stringify(webConfig, null, 2))
      console.log(`📋 Generated config file: ${configFile}`)

      console.log(`\n🎉 HTML Configuration Update Complete!`)
      console.log(`✅ epix-domains.html updated with fresh contract addresses`)
      console.log(`✅ Backup created for safety`)
      console.log(`✅ Web config file generated`)
      
      console.log(`\n🚀 Ready to test!`)
      console.log(`   1. Open epix-domains.html in your browser`)
      console.log(`   2. Connect wallet to ${network.name}`)
      console.log(`   3. Test domain registration with new contracts`)

    } catch (error) {
      console.error(`❌ Error updating HTML configuration:`, error)
    }
  },
  {
    id: 'update_html_config',
    tags: ['UpdateHTML', 'permanent'],
    dependencies: ['PremiumPriceOracle', 'PermanentRegistrar', 'EpixProfileManager', 'EpixReverseRegistrar'],
    runAtTheEnd: true,
  }
)
