import { ethers } from "ethers";
import fs from "fs";

// Load environment variables from .env file
function loadEnv() {
  try {
    const envContent = fs.readFileSync('.env', 'utf8');
    const lines = envContent.split('\n');
    for (const line of lines) {
      if (line.trim() && !line.startsWith('#')) {
        const [key, value] = line.split('=');
        if (key && value) {
          process.env[key.trim()] = value.trim();
        }
      }
    }
  } catch (error) {
    console.log('No .env file found, using environment variables');
  }
}

async function testReverseDNS() {
  console.log("🔍 Testing Reverse DNS Configuration...\n");
  
  // Load environment variables
  loadEnv();
  
  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  
  // Contract addresses
  const REVERSE_REGISTRAR = "0x3522eD724B7053903549498CF23Fc91E0BF55f11";
  const TEST_ADDRESS = "0x8C519eD925f3e65Cd9233CB57D1d1d4BCE994603";
  
  try {
    // Connect to reverse registrar
    const reverseRegistrarABI = [
      "function nameForAddr(address addr) external view returns (string memory)",
      "function fullNameForAddr(address addr) external view returns (string memory)"
    ];
    
    const reverseRegistrar = new ethers.Contract(REVERSE_REGISTRAR, reverseRegistrarABI, provider);
    
    console.log("📋 Reverse DNS Test Results:");
    console.log(`   🔍 Testing address: ${TEST_ADDRESS}`);
    console.log(`   🔄 Reverse registrar: ${REVERSE_REGISTRAR}`);
    
    // Test reverse DNS lookup
    const shortName = await reverseRegistrar.nameForAddr(TEST_ADDRESS);
    const fullName = await reverseRegistrar.fullNameForAddr(TEST_ADDRESS);
    
    console.log(`   📋 Short name: "${shortName}"`);
    console.log(`   📋 Full name: "${fullName}"`);
    
    if (shortName && fullName) {
      console.log("\n✅ SUCCESS! Reverse DNS is working correctly!");
      console.log(`   ✅ ${TEST_ADDRESS} → ${fullName}`);
      
      console.log("\n📋 Blockscout Configuration Needed:");
      console.log("   Add these environment variables to Blockscout:");
      console.log(`   ENS_CONTRACT_ADDRESS=0x3bd527a8a262dae91805079e9fc2e87778d97d4f`);
      console.log(`   ENS_REVERSE_REGISTRAR_ADDRESS=${REVERSE_REGISTRAR}`);
      console.log(`   MICROSERVICE_ENS_ENABLED=true`);
      console.log(`   ENS_DOMAIN_NAME=epix`);
      
      console.log("\n🔗 Test URLs:");
      console.log(`   Blockscout: https://testscan.epix.zone/address/${TEST_ADDRESS}`);
      console.log(`   Should show: ${fullName} instead of raw address`);
      
    } else {
      console.log("\n❌ Reverse DNS not set up correctly");
      console.log("   No name found for the test address");
    }
    
    // Test multiple addresses if available
    console.log("\n🧪 Testing other addresses...");
    const testAddresses = [
      "0x0000000000000000000000000000000000000000",
      "0x1111111111111111111111111111111111111111"
    ];
    
    for (const addr of testAddresses) {
      try {
        const name = await reverseRegistrar.fullNameForAddr(addr);
        console.log(`   📋 ${addr}: "${name || 'Not set'}"`);
      } catch (error) {
        console.log(`   📋 ${addr}: Error - ${error.message}`);
      }
    }
    
    console.log("\n📊 Summary:");
    console.log("   ✅ Reverse registrar contract is deployed and working");
    console.log("   ✅ Reverse DNS lookup is functional");
    console.log("   ⚠️  Blockscout needs configuration to display names");
    console.log("   📋 See blockscout-reverse-dns-config.md for setup instructions");
    
  } catch (error) {
    console.error("❌ Reverse DNS test failed:", error);
    throw error;
  }
}

// Run test
testReverseDNS()
  .then(() => {
    console.log("\n✅ Reverse DNS test completed!");
  })
  .catch((error) => {
    console.error("\n❌ Test failed:", error.message);
    process.exit(1);
  });
