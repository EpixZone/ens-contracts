import { ethers } from "ethers";

async function debugAllContracts() {
  console.log("🔍 Debugging All Contract Issues...\n");

  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  
  // Contract addresses from the HTML file
  const contracts = {
    registrar: "0xD7DAe424b82B877711573D10c03D59627c8B81AD",
    reverseRegistrar: "0x82235Ca65f927D6B64Ed33DC96A0625c7E502286", 
    profileManager: "0x621D2f20639f13dD1e62954df82A31F674110982",
    priceOracle: "0x838eBE023B7f322d6B8e28a511a4Ce4B52Ac175a"
  };

  // Test address
  const testAddress = "0x8C519eD925f3e65Cd9233CB57D1d1d4BCE994603";
  const testDomain = "test123";

  console.log("📋 Contract Addresses:");
  Object.entries(contracts).forEach(([name, address]) => {
    console.log(`   ${name}: ${address}`);
  });
  console.log();

  // Test 1: Check if contracts exist
  console.log("1️⃣ Checking contract existence...");
  for (const [name, address] of Object.entries(contracts)) {
    try {
      const code = await provider.getCode(address);
      console.log(`   ${name}: ${code === "0x" ? "❌ No contract" : "✅ Contract exists"} (${code.length} chars)`);
    } catch (error) {
      console.log(`   ${name}: ❌ Error checking: ${error.message}`);
    }
  }
  console.log();

  // Test 2: Test Permanent Registrar
  console.log("2️⃣ Testing Permanent Registrar...");
  try {
    const registrarABI = [
      'function available(string calldata label) external view returns (bool)',
      'function getPrice(string calldata label) external view returns (uint256)',
      'function ownerOf(string calldata label) external view returns (address)',
      'function getRegistrationInfo(string calldata label) external view returns (address owner, uint256 registeredAt)'
    ];
    
    const registrar = new ethers.Contract(contracts.registrar, registrarABI, provider);
    
    // Test available function with raw call first
    console.log("   Testing available() with raw call...");
    const availableCalldata = registrar.interface.encodeFunctionData("available", [testDomain]);
    const rawResult = await provider.call({
      to: contracts.registrar,
      data: availableCalldata
    });
    console.log(`   Raw result: ${rawResult}`);
    
    if (rawResult === "0x") {
      console.log("   ❌ Function returned empty data - contract might be reverting");
    } else {
      const decoded = registrar.interface.decodeFunctionResult("available", rawResult);
      console.log(`   ✅ Decoded result: ${decoded[0]}`);
      
      // Test other functions
      const available = await registrar.available(testDomain);
      console.log(`   available("${testDomain}"): ${available}`);
      
      const price = await registrar.getPrice(testDomain);
      console.log(`   getPrice("${testDomain}"): ${ethers.formatEther(price)} EPIX`);
    }
  } catch (error) {
    console.log(`   ❌ Registrar test failed: ${error.message}`);
  }
  console.log();

  // Test 3: Test Profile Manager
  console.log("3️⃣ Testing Profile Manager...");
  try {
    const profileABI = [
      'function getStandardFields() external view returns (string[])',
      'function getProfileField(string domain, string field) external view returns (string)',
      'function getFullProfile(string domain) external view returns (string[], string[])',
      'function permanentRegistrar() external view returns (address)'
    ];
    
    const profileManager = new ethers.Contract(contracts.profileManager, profileABI, provider);
    
    // Test getStandardFields with raw call first
    console.log("   Testing getStandardFields() with raw call...");
    const fieldsCalldata = profileManager.interface.encodeFunctionData("getStandardFields", []);
    const rawFieldsResult = await provider.call({
      to: contracts.profileManager,
      data: fieldsCalldata
    });
    console.log(`   Raw result: ${rawFieldsResult}`);
    
    if (rawFieldsResult === "0x") {
      console.log("   ❌ Function returned empty data - contract might be reverting");
      
      // Check if contract is properly initialized
      try {
        const registrarAddr = await profileManager.permanentRegistrar();
        console.log(`   Permanent registrar address: ${registrarAddr}`);
      } catch (regError) {
        console.log(`   ❌ Error getting permanent registrar: ${regError.message}`);
      }
    } else {
      const decoded = profileManager.interface.decodeFunctionResult("getStandardFields", rawFieldsResult);
      console.log(`   ✅ Decoded result: ${decoded[0]}`);
      
      const standardFields = await profileManager.getStandardFields();
      console.log(`   Standard fields: ${standardFields}`);
    }
  } catch (error) {
    console.log(`   ❌ Profile manager test failed: ${error.message}`);
  }
  console.log();

  // Test 4: Test Reverse Registrar
  console.log("4️⃣ Testing Reverse Registrar...");
  try {
    const reverseABI = [
      'function nameForAddr(address addr) external view returns (string)',
      'function fullNameForAddr(address addr) external view returns (string)',
      'function permanentRegistrar() external view returns (address)'
    ];
    
    const reverseRegistrar = new ethers.Contract(contracts.reverseRegistrar, reverseABI, provider);
    
    // Test fullNameForAddr with raw call first
    console.log("   Testing fullNameForAddr() with raw call...");
    const nameCalldata = reverseRegistrar.interface.encodeFunctionData("fullNameForAddr", [testAddress]);
    const rawNameResult = await provider.call({
      to: contracts.reverseRegistrar,
      data: nameCalldata
    });
    console.log(`   Raw result: ${rawNameResult}`);
    
    if (rawNameResult === "0x") {
      console.log("   ❌ Function returned empty data - contract might be reverting");
      
      // Check if contract is properly initialized
      try {
        const registrarAddr = await reverseRegistrar.permanentRegistrar();
        console.log(`   Permanent registrar address: ${registrarAddr}`);
      } catch (regError) {
        console.log(`   ❌ Error getting permanent registrar: ${regError.message}`);
      }
    } else {
      const decoded = reverseRegistrar.interface.decodeFunctionResult("fullNameForAddr", rawNameResult);
      console.log(`   ✅ Decoded result: "${decoded[0]}"`);
      
      const fullName = await reverseRegistrar.fullNameForAddr(testAddress);
      console.log(`   Full name for ${testAddress}: "${fullName}"`);
      
      const name = await reverseRegistrar.nameForAddr(testAddress);
      console.log(`   Name for ${testAddress}: "${name}"`);
    }
  } catch (error) {
    console.log(`   ❌ Reverse registrar test failed: ${error.message}`);
  }
  console.log();

  // Test 5: Network connectivity
  console.log("5️⃣ Testing network connectivity...");
  try {
    const blockNumber = await provider.getBlockNumber();
    console.log(`   ✅ Current block number: ${blockNumber}`);
    
    const network = await provider.getNetwork();
    console.log(`   ✅ Network: ${network.name} (chainId: ${network.chainId})`);
  } catch (error) {
    console.log(`   ❌ Network test failed: ${error.message}`);
  }
}

// Run the debug
debugAllContracts().catch(console.error);
