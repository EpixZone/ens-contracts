import fs from 'fs';
import path from 'path';

async function updateHtmlStandalone() {
  console.log("🌐 Standalone HTML Configuration Update...\n");

  // Get contract addresses from command line arguments or use defaults
  const args = process.argv.slice(2);
  
  if (args.length < 4) {
    console.log("❌ Please provide all contract addresses:");
    console.log("Usage: node update-html-standalone.mjs <registrar> <reverse> <profile> <priceOracle>");
    console.log("\nExample:");
    console.log("node update-html-standalone.mjs \\");
    console.log("  0x36b072ffd52495fa68ec7140f494c710bd49a1e7 \\");
    console.log("  0x8465d6241916d530a2e10d342a0b61706cf705b2 \\");
    console.log("  0x272c8bed6a68952db13e763fc816cfc8482d513f \\");
    console.log("  0x617a86cd6cdfc060a21dc8e25649a49ac36fda12");
    return;
  }

  const [registrarAddress, reverseAddress, profileAddress, priceOracleAddress] = args;

  // Validate addresses
  const isValidAddress = (addr) => /^0x[a-fA-F0-9]{40}$/.test(addr);
  
  if (!isValidAddress(registrarAddress) || 
      !isValidAddress(reverseAddress) || 
      !isValidAddress(profileAddress) || 
      !isValidAddress(priceOracleAddress)) {
    console.log("❌ One or more addresses are invalid!");
    return;
  }

  console.log("📋 Contract addresses to update:");
  console.log(`   🏛️  Registrar: ${registrarAddress}`);
  console.log(`   🔄 Reverse: ${reverseAddress}`);
  console.log(`   👤 Profile: ${profileAddress}`);
  console.log(`   💰 Price Oracle: ${priceOracleAddress}`);

  try {
    // Path to HTML file
    const htmlFilePath = path.join(process.cwd(), 'epix-domains.html');
    
    if (!fs.existsSync(htmlFilePath)) {
      console.log(`❌ HTML file not found: ${htmlFilePath}`);
      return;
    }

    // Read HTML file
    let htmlContent = fs.readFileSync(htmlFilePath, 'utf8');
    console.log(`📄 Loaded HTML file: epix-domains.html`);

    // Create backup
    const backupFile = `${htmlFilePath}.backup.${Date.now()}`;
    fs.writeFileSync(backupFile, htmlContent);
    console.log(`💾 Created backup: ${path.basename(backupFile)}`);

    // Update testnet contract addresses
    console.log(`🎯 Updating testnet configuration...`);

    // Update registrar address
    const oldRegistrarPattern = /registrarAddress:\s*['"][^'"]*['"]/;
    if (oldRegistrarPattern.test(htmlContent)) {
      htmlContent = htmlContent.replace(oldRegistrarPattern, `registrarAddress: '${registrarAddress}'`);
      console.log(`   ✅ Updated registrar address`);
    } else {
      console.log(`   ⚠️  Could not find registrar address pattern`);
    }

    // Update reverse registrar address
    const oldReversePattern = /reverseRegistrarAddress:\s*['"][^'"]*['"]/;
    if (oldReversePattern.test(htmlContent)) {
      htmlContent = htmlContent.replace(oldReversePattern, `reverseRegistrarAddress: '${reverseAddress}'`);
      console.log(`   ✅ Updated reverse registrar address`);
    } else {
      console.log(`   ⚠️  Could not find reverse registrar address pattern`);
    }

    // Update profile manager address
    const oldProfilePattern = /profileManagerAddress:\s*['"][^'"]*['"]/;
    if (oldProfilePattern.test(htmlContent)) {
      htmlContent = htmlContent.replace(oldProfilePattern, `profileManagerAddress: '${profileAddress}'`);
      console.log(`   ✅ Updated profile manager address`);
    } else {
      console.log(`   ⚠️  Could not find profile manager address pattern`);
    }

    // Update price oracle address
    const oldPricePattern = /priceOracleAddress:\s*['"][^'"]*['"]/;
    if (oldPricePattern.test(htmlContent)) {
      htmlContent = htmlContent.replace(oldPricePattern, `priceOracleAddress: '${priceOracleAddress}'`);
      console.log(`   ✅ Updated price oracle address`);
    } else {
      console.log(`   ⚠️  Could not find price oracle address pattern`);
    }

    // Write updated HTML
    fs.writeFileSync(htmlFilePath, htmlContent);
    console.log(`✅ Updated HTML file: epix-domains.html`);

    // Generate summary config file
    const webConfig = {
      timestamp: new Date().toISOString(),
      network: "epix_testnet",
      chainId: 1917,
      rpcUrl: "https://evmrpc.testnet.epix.zone/",
      contracts: {
        registrarAddress,
        reverseRegistrarAddress: reverseAddress,
        profileManagerAddress: profileAddress,
        priceOracleAddress
      },
      features: {
        oneCharacterDomains: true,
        emojiDomains: true,
        unicodeDomains: true,
        premiumPricing: true,
        permanentOwnership: true
      }
    };

    const configFile = `web-config-standalone-${Date.now()}.json`;
    fs.writeFileSync(configFile, JSON.stringify(webConfig, null, 2));
    console.log(`📋 Generated config file: ${configFile}`);

    console.log(`\n🎉 Standalone HTML Update Complete!`);
    console.log(`✅ epix-domains.html updated with provided addresses`);
    console.log(`✅ Backup created for safety`);
    console.log(`✅ Config file generated`);
    
    console.log(`\n🚀 Ready to test!`);
    console.log(`   1. Open epix-domains.html in your browser`);
    console.log(`   2. Connect wallet to Epix testnet`);
    console.log(`   3. Test domain registration with updated contracts`);

  } catch (error) {
    console.error(`❌ Error updating HTML:`, error);
  }
}

// Run the update
updateHtmlStandalone().catch(console.error);
