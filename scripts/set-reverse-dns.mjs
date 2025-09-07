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

async function setReverseDNS() {
  console.log("🔄 Setting Reverse DNS for .epix Domain...\n");
  
  // Load environment variables
  loadEnv();
  
  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  const privateKey = process.env.DEPLOYER_KEY;
  const deployer = new ethers.Wallet(privateKey, provider);
  
  console.log(`📝 Setting reverse DNS for: ${deployer.address}`);
  
  // Contract addresses
  const REVERSE_REGISTRAR = "0xf5Bf21a3Eaf88BF3970aD7f35A1482630b52CaDa";
  const DOMAIN_NAME = "test3023"; // The domain you registered
  
  try {
    // Connect to reverse registrar
    const reverseRegistrarABI = [
      "function setName(string calldata name) external",
      "function nameForAddr(address addr) external view returns (string memory)",
      "function fullNameForAddr(address addr) external view returns (string memory)",
      "function isDomainOwner(address addr, string memory name) external view returns (bool)"
    ];
    
    const reverseRegistrar = new ethers.Contract(REVERSE_REGISTRAR, reverseRegistrarABI, deployer);
    
    // Check current reverse DNS
    console.log("1️⃣ Checking current reverse DNS...");
    const currentName = await reverseRegistrar.nameForAddr(deployer.address);
    const currentFullName = await reverseRegistrar.fullNameForAddr(deployer.address);
    
    console.log(`   📋 Current name: "${currentName}"`);
    console.log(`   📋 Current full name: "${currentFullName}"`);
    
    // Verify domain ownership
    console.log("\n2️⃣ Verifying domain ownership...");
    const ownsTestDomain = await reverseRegistrar.isDomainOwner(deployer.address, DOMAIN_NAME);
    console.log(`   📋 Owns ${DOMAIN_NAME}.epix: ${ownsTestDomain}`);
    
    if (!ownsTestDomain) {
      console.log("❌ You don't own this domain. Cannot set reverse DNS.");
      return;
    }
    
    // Set reverse DNS
    console.log("\n3️⃣ Setting reverse DNS...");
    console.log(`   🔄 Setting reverse DNS to: ${DOMAIN_NAME}.epix`);
    
    const tx = await reverseRegistrar.setName(DOMAIN_NAME);
    console.log(`   📤 Transaction sent: ${tx.hash}`);
    
    console.log("   ⏳ Waiting for confirmation...");
    const receipt = await tx.wait();
    console.log(`   ✅ Transaction confirmed in block: ${receipt.blockNumber}`);
    
    // Verify the change
    console.log("\n4️⃣ Verifying reverse DNS setup...");
    const newName = await reverseRegistrar.nameForAddr(deployer.address);
    const newFullName = await reverseRegistrar.fullNameForAddr(deployer.address);
    
    console.log(`   📋 New name: "${newName}"`);
    console.log(`   📋 New full name: "${newFullName}"`);
    
    if (newName === DOMAIN_NAME) {
      console.log("\n🎉 SUCCESS! Reverse DNS set successfully!");
      console.log(`✅ Your address ${deployer.address} now resolves to: ${newFullName}`);
      console.log("\n🔍 What this means:");
      console.log("   • Blockscout will show 'test3023.epix' instead of your address");
      console.log("   • Other dApps can display your domain name");
      console.log("   • Your address has a human-readable name");
      
      console.log("\n🌐 Check it out:");
      console.log(`   Blockscout: https://testscan.epix.zone/address/${deployer.address}`);
      console.log("   (It may take a few minutes for Blockscout to update)");
      
    } else {
      console.log("❌ Reverse DNS setup failed - name not set correctly");
    }
    
  } catch (error) {
    console.error("❌ Reverse DNS setup failed:", error);
    
    if (error.message.includes("Not domain owner")) {
      console.log("💡 Make sure you own the domain you're trying to set");
    } else if (error.message.includes("Name cannot be empty")) {
      console.log("💡 Domain name cannot be empty");
    }
    
    throw error;
  }
}

// Run reverse DNS setup
setReverseDNS()
  .then(() => {
    console.log("\n✅ Reverse DNS setup completed!");
    console.log("🎯 Blockscout should now show your domain name instead of address!");
  })
  .catch((error) => {
    console.error("\n❌ Reverse DNS setup failed:", error.message);
    process.exit(1);
  });
