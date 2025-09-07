#!/usr/bin/env node

import fs from "fs";
import path from "path";

// Update web interface with deployed contract addresses
function updateWebInterface() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('❌ Please provide the web config file:');
    console.error('   node update-web-config.mjs web-config-epix_testnet.json');
    console.error('   node update-web-config.mjs web-config-epix_mainnet.json');
    process.exit(1);
  }
  
  const configFile = args[0];
  
  if (!fs.existsSync(configFile)) {
    console.error(`❌ Config file not found: ${configFile}`);
    process.exit(1);
  }
  
  console.log(`🔧 Updating web interface with config from: ${configFile}`);
  
  try {
    // Load config
    const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
    console.log(`📋 Network: Chain ID ${config.chainId}`);
    
    // Read current web interface
    const webInterfaceFile = 'epix-domains.html';
    if (!fs.existsSync(webInterfaceFile)) {
      console.error(`❌ Web interface file not found: ${webInterfaceFile}`);
      process.exit(1);
    }
    
    let webContent = fs.readFileSync(webInterfaceFile, 'utf8');
    
    // Update configuration object
    const configRegex = /const CONFIG = \{[\s\S]*?\};/;
    const newConfig = `const CONFIG = {
            chainId: ${config.chainId},
            rpcUrl: '${config.rpcUrl}',
            registrarAddress: '${config.registrarAddress}',
            reverseRegistrarAddress: '${config.reverseRegistrarAddress}',
            profileManagerAddress: '${config.profileManagerAddress}',
            registrarABI: [
                'function available(string calldata label) external view returns (bool)',
                'function getPrice(string calldata label) external view returns (uint256)',
                'function register(string calldata label, address owner) external payable',
                'function ownerOf(string calldata label) external view returns (address)',
                'function transfer(bytes32 labelHash, address newOwner) external',
                'function getRegistrationInfo(string calldata label) external view returns (address owner, uint256 registeredAt)'
            ],
            reverseRegistrarABI: [
                'function setName(string calldata name) external',
                'function nameForAddr(address addr) external view returns (string memory)',
                'function fullNameForAddr(address addr) external view returns (string memory)',
                'function isDomainOwner(address addr, string memory name) external view returns (bool)'
            ],
            profileManagerABI: [
                'function setProfileField(string domain, string field, string value) external',
                'function setProfileFields(string domain, string[] fields, string[] values) external',
                'function getProfileField(string domain, string field) external view returns (string)',
                'function getProfileFields(string domain, string[] fields) external view returns (string[])',
                'function getFullProfile(string domain) external view returns (string[], string[])',
                'function getStandardFields() external view returns (string[])',
                'function clearProfile(string domain) external'
            ]
        };`;
    
    if (configRegex.test(webContent)) {
      webContent = webContent.replace(configRegex, newConfig);
      console.log('✅ Updated CONFIG object');
    } else {
      console.error('❌ Could not find CONFIG object in web interface');
      process.exit(1);
    }
    
    // Write updated content
    fs.writeFileSync(webInterfaceFile, webContent);
    console.log(`✅ Updated ${webInterfaceFile}`);
    
    // Create a network-specific copy
    const networkName = configFile.replace('web-config-', '').replace('.json', '');
    const networkWebFile = `epix-domains-${networkName}.html`;
    fs.writeFileSync(networkWebFile, webContent);
    console.log(`✅ Created ${networkWebFile}`);
    
    console.log('\n🎉 Web interface updated successfully!');
    console.log(`📋 Contract addresses:`);
    console.log(`   🏛️  Registrar: ${config.registrarAddress}`);
    console.log(`   🔄 Reverse: ${config.reverseRegistrarAddress}`);
    console.log(`   🎨 Profile: ${config.profileManagerAddress}`);
    
    console.log('\n🌐 Files ready:');
    console.log(`   📄 ${webInterfaceFile} (updated)`);
    console.log(`   📄 ${networkWebFile} (network-specific copy)`);
    
    console.log('\n🚀 Next steps:');
    console.log('   1. Test the web interface locally');
    console.log('   2. Deploy to your web hosting platform');
    console.log('   3. Share with users to register .epix domains!');
    
  } catch (error) {
    console.error('❌ Error updating web interface:', error.message);
    process.exit(1);
  }
}

updateWebInterface();
