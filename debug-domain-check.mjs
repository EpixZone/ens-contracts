import { ethers } from "ethers";

async function debugDomainCheck() {
  console.log("🔍 Debugging domain availability check...\n");

  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  
  // Contract addresses from the HTML file
  const REGISTRAR_ADDRESS = "0xD7DAe424b82B877711573D10c03D59627c8B81AD";
  
  // ABI for the available function
  const registrarABI = [
    'function available(string calldata label) external view returns (bool)',
    'function getPrice(string calldata label) external view returns (uint256)',
    'function ownerOf(string calldata label) external view returns (address)',
    'function getRegistrationInfo(string calldata label) external view returns (address owner, uint256 registeredAt)'
  ];

  try {
    console.log(`📋 Testing contract at: ${REGISTRAR_ADDRESS}`);
    console.log(`🌐 RPC URL: https://evmrpc.testnet.epix.zone/`);
    
    // Check if contract exists
    const code = await provider.getCode(REGISTRAR_ADDRESS);
    console.log(`📄 Contract code length: ${code.length} characters`);
    
    if (code === "0x") {
      console.log("❌ No contract found at this address!");
      return;
    }
    
    console.log("✅ Contract exists at the address");
    
    // Create contract instance
    const contract = new ethers.Contract(REGISTRAR_ADDRESS, registrarABI, provider);
    
    // Test domain
    const testDomain = "test123";
    console.log(`\n🏷️ Testing domain: ${testDomain}`);
    
    // Test 1: Check availability
    console.log("\n1️⃣ Testing available() function...");
    try {
      const available = await contract.available(testDomain);
      console.log(`   ✅ available("${testDomain}") = ${available}`);
    } catch (error) {
      console.log(`   ❌ available() failed: ${error.message}`);
      console.log(`   📋 Error code: ${error.code}`);
      console.log(`   📋 Error data: ${error.data}`);
      
      // Try to get more details about the error
      if (error.data) {
        console.log(`   📋 Raw error data: ${error.data}`);
      }
    }
    
    // Test 2: Check getPrice
    console.log("\n2️⃣ Testing getPrice() function...");
    try {
      const price = await contract.getPrice(testDomain);
      console.log(`   ✅ getPrice("${testDomain}") = ${ethers.formatEther(price)} EPIX`);
    } catch (error) {
      console.log(`   ❌ getPrice() failed: ${error.message}`);
    }
    
    // Test 3: Check ownerOf
    console.log("\n3️⃣ Testing ownerOf() function...");
    try {
      const owner = await contract.ownerOf(testDomain);
      console.log(`   ✅ ownerOf("${testDomain}") = ${owner}`);
    } catch (error) {
      console.log(`   ❌ ownerOf() failed: ${error.message}`);
    }
    
    // Test 4: Check getRegistrationInfo
    console.log("\n4️⃣ Testing getRegistrationInfo() function...");
    try {
      const [owner, registeredAt] = await contract.getRegistrationInfo(testDomain);
      console.log(`   ✅ getRegistrationInfo("${testDomain}") = owner: ${owner}, registeredAt: ${registeredAt}`);
    } catch (error) {
      console.log(`   ❌ getRegistrationInfo() failed: ${error.message}`);
    }
    
    // Test 5: Try with a different domain
    const testDomain2 = "hello";
    console.log(`\n5️⃣ Testing with different domain: ${testDomain2}`);
    try {
      const available = await contract.available(testDomain2);
      console.log(`   ✅ available("${testDomain2}") = ${available}`);
    } catch (error) {
      console.log(`   ❌ available("${testDomain2}") failed: ${error.message}`);
    }
    
    // Test 6: Try calling with static call to get more details
    console.log("\n6️⃣ Testing with staticCall...");
    try {
      const result = await provider.call({
        to: REGISTRAR_ADDRESS,
        data: contract.interface.encodeFunctionData("available", [testDomain])
      });
      console.log(`   📋 Raw call result: ${result}`);
      
      if (result === "0x") {
        console.log("   ❌ Function returned empty data - this is the problem!");
      } else {
        const decoded = contract.interface.decodeFunctionResult("available", result);
        console.log(`   ✅ Decoded result: ${decoded[0]}`);
      }
    } catch (error) {
      console.log(`   ❌ Static call failed: ${error.message}`);
    }
    
  } catch (error) {
    console.error("❌ Debug failed:", error);
  }
}

// Run the debug
debugDomainCheck().catch(console.error);
