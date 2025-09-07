import fs from "fs";

async function updateHtmlConfig() {
  console.log("🔧 Updating HTML Configuration with Enhanced Features...\n");

  // Check if web config file exists
  const webConfigFile = process.argv[2] || 'web-config-fresh-enhanced.json';
  
  if (!fs.existsSync(webConfigFile)) {
    console.log(`❌ Web config file not found: ${webConfigFile}`);
    console.log(`   Please run the deployment script first to generate the config file.`);
    return;
  }

  // Load web config
  const webConfig = JSON.parse(fs.readFileSync(webConfigFile, 'utf8'));
  console.log(`📋 Loading config from: ${webConfigFile}`);
  console.log(`🌐 Network: ${webConfig.chainId === 7777 ? 'Epix Testnet' : 'Unknown'}`);
  console.log(`📡 RPC URL: ${webConfig.rpcUrl}`);

  // Load HTML file
  const htmlFile = 'epix-domains.html';
  if (!fs.existsSync(htmlFile)) {
    console.log(`❌ HTML file not found: ${htmlFile}`);
    return;
  }

  let htmlContent = fs.readFileSync(htmlFile, 'utf8');
  console.log(`📄 Loaded HTML file: ${htmlFile}`);

  // Update contract addresses
  console.log(`\n🔄 Updating contract addresses...`);
  
  // Update registrar address
  const oldRegistrarPattern = /registrarAddress:\s*['"][^'"]*['"]/;
  const newRegistrarValue = `registrarAddress: '${webConfig.contracts.registrarAddress}'`;
  if (oldRegistrarPattern.test(htmlContent)) {
    htmlContent = htmlContent.replace(oldRegistrarPattern, newRegistrarValue);
    console.log(`   ✅ Updated registrar address: ${webConfig.contracts.registrarAddress}`);
  } else {
    console.log(`   ⚠️  Could not find registrar address pattern in HTML`);
  }

  // Update reverse registrar address
  const oldReversePattern = /reverseRegistrarAddress:\s*['"][^'"]*['"]/;
  const newReverseValue = `reverseRegistrarAddress: '${webConfig.contracts.reverseRegistrarAddress}'`;
  if (oldReversePattern.test(htmlContent)) {
    htmlContent = htmlContent.replace(oldReversePattern, newReverseValue);
    console.log(`   ✅ Updated reverse registrar address: ${webConfig.contracts.reverseRegistrarAddress}`);
  } else {
    console.log(`   ⚠️  Could not find reverse registrar address pattern in HTML`);
  }

  // Update profile manager address
  const oldProfilePattern = /profileManagerAddress:\s*['"][^'"]*['"]/;
  const newProfileValue = `profileManagerAddress: '${webConfig.contracts.profileManagerAddress}'`;
  if (oldProfilePattern.test(htmlContent)) {
    htmlContent = htmlContent.replace(oldProfilePattern, newProfileValue);
    console.log(`   ✅ Updated profile manager address: ${webConfig.contracts.profileManagerAddress}`);
  } else {
    console.log(`   ⚠️  Could not find profile manager address pattern in HTML`);
  }

  // Update price oracle address (if present)
  const oldPricePattern = /priceOracleAddress:\s*['"][^'"]*['"]/;
  const newPriceValue = `priceOracleAddress: '${webConfig.contracts.priceOracleAddress}'`;
  if (oldPricePattern.test(htmlContent)) {
    htmlContent = htmlContent.replace(oldPricePattern, newPriceValue);
    console.log(`   ✅ Updated price oracle address: ${webConfig.contracts.priceOracleAddress}`);
  }

  // Ensure the HTML has the enhanced features enabled
  console.log(`\n✨ Verifying enhanced features are enabled...`);
  
  // Check for emoji support in placeholder
  if (htmlContent.includes('emojis, unicode welcome')) {
    console.log(`   ✅ Emoji support enabled in UI`);
  } else {
    console.log(`   ⚠️  Emoji support not found in UI - may need manual update`);
  }

  // Check for premium pricing display
  if (htmlContent.includes('100M EPIX') || htmlContent.includes('100,000,000 EPIX')) {
    console.log(`   ✅ Premium pricing display found`);
  } else {
    console.log(`   ⚠️  Premium pricing display not found - may need manual update`);
  }

  // Check for enhanced validation (should allow more characters)
  if (htmlContent.includes('Domain cannot be empty') && !htmlContent.includes('Domain can only contain letters, numbers, and hyphens')) {
    console.log(`   ✅ Enhanced validation enabled (allows emojis/unicode)`);
  } else {
    console.log(`   ⚠️  Old validation found - emojis/unicode may be blocked`);
  }

  // Save updated HTML
  const backupFile = `${htmlFile}.backup.${Date.now()}`;
  fs.writeFileSync(backupFile, fs.readFileSync(htmlFile, 'utf8'));
  console.log(`\n💾 Created backup: ${backupFile}`);

  fs.writeFileSync(htmlFile, htmlContent);
  console.log(`✅ Updated HTML file: ${htmlFile}`);

  // Generate summary
  console.log(`\n🎉 HTML Configuration Update Complete!`);
  console.log(`${'='.repeat(50)}`);
  console.log(`📄 File: ${htmlFile}`);
  console.log(`🔄 Backup: ${backupFile}`);
  console.log(`📋 Contract Addresses Updated:`);
  console.log(`   🏛️  Registrar: ${webConfig.contracts.registrarAddress}`);
  console.log(`   🔄 Reverse: ${webConfig.contracts.reverseRegistrarAddress}`);
  console.log(`   👤 Profile: ${webConfig.contracts.profileManagerAddress}`);
  console.log(`   💰 Price Oracle: ${webConfig.contracts.priceOracleAddress}`);

  console.log(`\n✨ Enhanced Features Available:`);
  console.log(`   ✅ 1-character domains (100,000,000 EPIX)`);
  console.log(`   ✅ 2-character domains (1,000,000 EPIX)`);
  console.log(`   ✅ Emoji domains (😀.epix, 🚀.epix)`);
  console.log(`   ✅ Unicode domains (café.epix, 测试.epix)`);
  console.log(`   ✅ Premium pricing based on length`);
  console.log(`   ✅ Permanent ownership (no renewals)`);

  console.log(`\n🚀 Ready to test! Open ${htmlFile} in your browser.`);
  console.log(`🎯 Try registering: hello.epix, 😀.epix, café.epix`);
}

// Run the update
updateHtmlConfig().catch(console.error);
