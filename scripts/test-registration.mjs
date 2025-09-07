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

async function testRegistration() {
  console.log("🧪 Testing .epix domain registration...\n");
  
  // Load environment variables
  loadEnv();
  
  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  const privateKey = process.env.DEPLOYER_KEY;
  
  if (!privateKey) {
    throw new Error("DEPLOYER_KEY not found in environment variables");
  }
  
  const deployer = new ethers.Wallet(privateKey, provider);
  console.log(`📝 Testing with account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await provider.getBalance(deployer.address))} EPIX\n`);
  
  // Contract addresses
  const REGISTRAR_ADDRESS = "0x92BFD392A7B13A9bF9F7698316023F35F4d24150";
  
  try {
    // Connect to registrar
    const registrarABI = [
      "function available(string calldata label) external view returns (bool)",
      "function getPrice(string calldata label) external view returns (uint256)",
      "function register(string calldata label, address owner) external payable",
      "function ownerOf(string calldata label) external view returns (address)",
      "function getRegistrationInfo(string calldata label) external view returns (address owner, uint256 registeredAt)"
    ];
    
    const registrar = new ethers.Contract(REGISTRAR_ADDRESS, registrarABI, deployer);
    
    // Test domain
    const testDomain = "test123";
    console.log(`🏷️ Testing domain: ${testDomain}.epix`);
    
    // 1. Check availability
    console.log("\n1️⃣ Checking availability...");
    const isAvailable = await registrar.available(testDomain);
    console.log(`   ✅ '${testDomain}' is available: ${isAvailable}`);
    
    // 2. Get price
    console.log("\n2️⃣ Getting price...");
    const price = await registrar.getPrice(testDomain);
    console.log(`   ✅ Registration price: ${ethers.formatEther(price)} EPIX`);
    
    // 3. Check current owner (should be zero address)
    console.log("\n3️⃣ Checking current owner...");
    try {
      const currentOwner = await registrar.ownerOf(testDomain);
      console.log(`   📋 Current owner: ${currentOwner}`);
    } catch (error) {
      console.log(`   📋 Current owner: Not registered (${error.message.split('(')[0]})`);
    }
    
    if (isAvailable) {
      // 4. Attempt registration
      console.log("\n4️⃣ Attempting registration...");
      console.log(`   💰 Paying: ${ethers.formatEther(price)} EPIX`);
      console.log(`   👤 Owner: ${deployer.address}`);
      
      try {
        const tx = await registrar.register(testDomain, deployer.address, {
          value: price
        });
        
        console.log(`   📤 Transaction sent: ${tx.hash}`);
        console.log("   ⏳ Waiting for confirmation...");
        
        const receipt = await tx.wait();
        console.log(`   ✅ Registration confirmed in block: ${receipt.blockNumber}`);
        
        // 5. Verify registration
        console.log("\n5️⃣ Verifying registration...");
        const newOwner = await registrar.ownerOf(testDomain);
        console.log(`   ✅ New owner: ${newOwner}`);
        console.log(`   ✅ Registration successful: ${newOwner.toLowerCase() === deployer.address.toLowerCase()}`);
        
        // Get registration info
        const [owner, registeredAt] = await registrar.getRegistrationInfo(testDomain);
        const registrationDate = new Date(Number(registeredAt) * 1000);
        console.log(`   📅 Registered at: ${registrationDate.toISOString()}`);
        
        console.log("\n🎉 DOMAIN REGISTRATION SUCCESSFUL!");
        console.log(`✅ ${testDomain}.epix is now permanently owned by ${deployer.address}`);
        console.log("✅ No renewal needed - you own it forever!");
        
      } catch (regError) {
        console.log(`   ❌ Registration failed: ${regError.message}`);
        
        if (regError.message.includes("insufficient funds")) {
          console.log("   💡 Make sure you have enough EPIX for the registration");
        } else if (regError.message.includes("already registered")) {
          console.log("   💡 Domain is already registered");
        } else {
          console.log("   💡 Check if the TLD is properly set up");
        }
      }
    } else {
      console.log("\n⚠️  Domain is not available for registration");
      
      // Check who owns it
      try {
        const owner = await registrar.ownerOf(testDomain);
        console.log(`   📋 Current owner: ${owner}`);
      } catch (error) {
        console.log(`   📋 Owner check failed: ${error.message}`);
      }
    }
    
  } catch (error) {
    console.error("❌ Registration test failed:", error.message);
    throw error;
  }
}

// Run registration test
testRegistration()
  .then(() => {
    console.log("\n✅ Registration test completed!");
  })
  .catch((error) => {
    console.error("\n❌ Registration test failed:", error.message);
    process.exit(1);
  });
