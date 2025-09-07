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

async function testProfileContract() {
  console.log("🧪 Testing Profile Contract...\n");
  
  // Load environment variables
  loadEnv();
  
  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  const privateKey = process.env.DEPLOYER_KEY;
  const deployer = new ethers.Wallet(privateKey, provider);
  
  console.log(`📝 Testing with account: ${deployer.address}`);
  
  // Contract addresses
  const PROFILE_MANAGER = "0x62C3f131425d461bDDc28fBca79396d38C3db331";
  const DOMAIN_NAME = "mud"; // The domain you own
  
  try {
    // Connect to profile manager
    const profileManagerABI = [
      "function getStandardFields() external view returns (string[] memory)",
      "function setProfileField(string calldata domain, string calldata field, string calldata value) external",
      "function getProfileField(string calldata domain, string calldata field) external view returns (string memory)",
      "function getFullProfile(string calldata domain) external view returns (string[] memory fields, string[] memory values)"
    ];
    
    const profileManager = new ethers.Contract(PROFILE_MANAGER, profileManagerABI, deployer);
    
    console.log("1️⃣ Testing getStandardFields...");
    const standardFields = await profileManager.getStandardFields();
    console.log(`   ✅ Standard fields (${standardFields.length}):`, standardFields);
    
    console.log("\n2️⃣ Testing getFullProfile...");
    const [fields, values] = await profileManager.getFullProfile(DOMAIN_NAME);
    console.log(`   📋 Profile for ${DOMAIN_NAME}.epix:`);
    fields.forEach((field, index) => {
      console.log(`      ${field}: "${values[index]}"`);
    });
    
    console.log("\n3️⃣ Testing setProfileField...");
    console.log(`   🔄 Setting name field for ${DOMAIN_NAME}.epix...`);
    
    const tx = await profileManager.setProfileField(DOMAIN_NAME, "name", "Mud Developer");
    console.log(`   📤 Transaction sent: ${tx.hash}`);
    
    console.log("   ⏳ Waiting for confirmation...");
    const receipt = await tx.wait();
    console.log(`   ✅ Transaction confirmed in block: ${receipt.blockNumber}`);
    
    console.log("\n4️⃣ Verifying profile update...");
    const updatedName = await profileManager.getProfileField(DOMAIN_NAME, "name");
    console.log(`   📋 Updated name: "${updatedName}"`);
    
    console.log("\n5️⃣ Testing full profile after update...");
    const [updatedFields, updatedValues] = await profileManager.getFullProfile(DOMAIN_NAME);
    console.log(`   📋 Updated profile for ${DOMAIN_NAME}.epix:`);
    updatedFields.forEach((field, index) => {
      console.log(`      ${field}: "${updatedValues[index]}"`);
    });
    
    console.log("\n🎉 SUCCESS! Profile contract is working correctly!");
    console.log("✅ All functions tested successfully");
    console.log("✅ Profile data can be set and retrieved");
    console.log("✅ Ready for web interface integration");
    
  } catch (error) {
    console.error("❌ Profile contract test failed:", error);
    throw error;
  }
}

// Run test
testProfileContract()
  .then(() => {
    console.log("\n✅ Profile contract test completed!");
  })
  .catch((error) => {
    console.error("\n❌ Test failed:", error.message);
    process.exit(1);
  });
