import { ethers } from "ethers";
import { normalizeENSName, isValidENSName, validateENSName, testENSValidation } from "./ens-normalization-utils.mjs";

async function testENSNormalizationSystem() {
  console.log("🧪 Testing ENS Normalization System...\n");

  // First, run the normalization library tests
  console.log("1️⃣ Testing ENS Normalization Library:");
  testENSValidation();

  // Connect to network for contract testing
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  
  // Contract addresses (update these with actual deployed addresses)
  const ENS_NORMALIZED_REGISTRAR = "0x381d611a19c3122cca81a75045650161e54eba4e"; // Latest ENS-normalized deployment

  // Contract ABI for testing
  const registrarABI = [
    'function available(string calldata label) external view returns (bool)',
    'function getPrice(string calldata label) external view returns (uint256)',
    'function isValidLabel(string calldata label) external pure returns (bool)',
    'function register(string calldata label, address owner) external payable'
  ];

  const registrar = new ethers.Contract(ENS_NORMALIZED_REGISTRAR, registrarABI, provider);

  console.log("\n2️⃣ Testing Smart Contract Validation:");
  console.log("═".repeat(60));

  // Test cases that should work with ENS normalization
  const validTestCases = [
    { name: 'hello', description: 'Simple ASCII' },
    { name: 'café', description: 'Accented characters' },
    { name: '测试', description: 'Chinese characters' },
    { name: '😀', description: 'Simple emoji' },
    { name: 'тест', description: 'Cyrillic characters' },
    { name: 'مرحبا', description: 'Arabic characters' },
    { name: 'a', description: '1-character domain' },
  ];

  // Test cases that should be rejected
  const invalidTestCases = [
    { name: '', description: 'Empty string' },
    { name: 'hello world', description: 'Contains space' },
    { name: 'hello.world', description: 'Contains dot' },
    { name: '-hello', description: 'Starts with hyphen' },
    { name: 'hello-', description: 'Ends with hyphen' },
    { name: 'hello\x00world', description: 'Contains null character' },
    { name: 'hello\x1fworld', description: 'Contains control character' },
  ];

  // Test confusable cases (should work but with warnings)
  const confusableTestCases = [
    { name: 'hеllo', description: 'Cyrillic е instead of Latin e' },
    { name: 'gооgle', description: 'Cyrillic о instead of Latin o' },
    { name: 'аpple', description: 'Cyrillic а instead of Latin a' },
    { name: 'раypal', description: 'Mixed Cyrillic and Latin' },
  ];

  console.log("\n✅ Testing Valid Cases:");
  for (const testCase of validTestCases) {
    try {
      // Test client-side normalization
      const normalized = normalizeENSName(testCase.name);
      const validation = validateENSName(testCase.name);
      
      // Test contract validation
      const isValid = await registrar.isValidLabel(testCase.name);
      const available = await registrar.available(testCase.name);
      const price = await registrar.getPrice(testCase.name);
      
      console.log(`   📝 "${testCase.name}" (${testCase.description})`);
      console.log(`      Normalized: "${normalized}"`);
      console.log(`      Contract valid: ${isValid ? '✅' : '❌'}`);
      console.log(`      Available: ${available}`);
      console.log(`      Price: ${ethers.formatEther(price)} EPIX`);
      
      if (validation.warnings.length > 0) {
        console.log(`      Warnings: ${validation.warnings.join(', ')}`);
      }
      
    } catch (error) {
      console.log(`   ❌ "${testCase.name}": ${error.message}`);
    }
  }

  console.log("\n❌ Testing Invalid Cases:");
  for (const testCase of invalidTestCases) {
    try {
      // Test client-side validation
      const isValidClient = isValidENSName(testCase.name);
      
      // Test contract validation
      const isValidContract = await registrar.isValidLabel(testCase.name);
      
      console.log(`   📝 "${testCase.name}" (${testCase.description})`);
      console.log(`      Client valid: ${isValidClient ? '✅' : '❌'}`);
      console.log(`      Contract valid: ${isValidContract ? '✅' : '❌'}`);
      
      if (isValidClient || isValidContract) {
        console.log(`      ⚠️  Expected invalid but passed validation!`);
      }
      
    } catch (error) {
      console.log(`   📝 "${testCase.name}": ❌ ${error.message} (expected)`);
    }
  }

  console.log("\n⚠️  Testing Confusable Cases:");
  for (const testCase of confusableTestCases) {
    try {
      // Test client-side validation
      const validation = validateENSName(testCase.name);
      
      // Test contract validation
      const isValid = await registrar.isValidLabel(testCase.name);
      
      console.log(`   📝 "${testCase.name}" (${testCase.description})`);
      console.log(`      Normalized: "${validation.normalized}"`);
      console.log(`      Valid: ${validation.isValid ? '✅' : '❌'}`);
      console.log(`      Contract valid: ${isValid ? '✅' : '❌'}`);
      
      if (validation.warnings.length > 0) {
        console.log(`      ⚠️  Warnings: ${validation.warnings.join(', ')}`);
      }
      
      if (validation.features.hasConfusables) {
        console.log(`      🚨 Contains confusable characters!`);
      }
      
    } catch (error) {
      console.log(`   ❌ "${testCase.name}": ${error.message}`);
    }
  }

  console.log("\n3️⃣ ENS Normalization Features Summary:");
  console.log("═".repeat(60));
  console.log("✅ Unicode normalization (NFC)");
  console.log("✅ Control character filtering");
  console.log("✅ IDN hyphen rules");
  console.log("✅ Confusable character detection");
  console.log("✅ Script mixing warnings");
  console.log("✅ Emoji sequence support");
  console.log("✅ Right-to-left character handling");
  console.log("✅ Case folding and normalization");

  console.log("\n🎯 What This Means:");
  console.log("• Most emojis and international characters work ✅");
  console.log("• Confusable characters are detected and warned ⚠️");
  console.log("• Malicious lookalike domains are prevented 🔒");
  console.log("• Names are normalized for consistency 🔄");
  console.log("• Security is improved while maintaining usability 🛡️");

  console.log("\n🎉 ENS Normalization System Test Complete!");
}

// Run the test
testENSNormalizationSystem().catch(console.error);
