import { ethers } from "ethers";

async function testEmojiDomains() {
  console.log("🧪 Testing Emoji Domain Registration...\n");

  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  
  // Contract address
  const REGISTRAR_ADDRESS = "0xD7DAe424b82B877711573D10c03D59627c8B81AD";
  
  // ABI for testing
  const registrarABI = [
    'function available(string calldata label) external view returns (bool)',
    'function getPrice(string calldata label) external view returns (uint256)',
    'function ownerOf(string calldata label) external view returns (address)',
    'function register(string calldata label, address owner) external payable'
  ];

  const contract = new ethers.Contract(REGISTRAR_ADDRESS, registrarABI, provider);

  // Test various emoji and special character domains
  const testDomains = [
    "😀",           // Single emoji
    "🚀🌟",         // Multiple emojis
    "hello😀",      // Mixed alphanumeric + emoji
    "test-123",     // Hyphens (should be allowed by UI)
    "test_123",     // Underscores (not allowed by UI)
    "test.123",     // Dots (not allowed by UI)
    "test 123",     // Spaces (not allowed by UI)
    "café",         // Accented characters
    "тест",         // Cyrillic characters
    "测试",         // Chinese characters
    "🏠.eth",       // Emoji with dots
    "",             // Empty string
    "ab",           // Too short (less than 3 chars)
    "a".repeat(100) // Very long domain
  ];

  console.log("📋 Testing domain validation in contract vs UI:\n");

  for (const domain of testDomains) {
    console.log(`🏷️  Testing: "${domain}" (length: ${domain.length})`);
    
    // Test UI validation (replicate the regex from HTML)
    const uiValidation = /^[a-z0-9-]+$/.test(domain) && domain.length >= 3;
    console.log(`   UI Validation: ${uiValidation ? "✅ PASS" : "❌ FAIL"}`);
    
    try {
      // Test contract availability check
      const available = await contract.available(domain);
      console.log(`   Contract available(): ${available ? "✅ Available" : "❌ Not available"}`);
      
      // Test contract price calculation
      try {
        const price = await contract.getPrice(domain);
        console.log(`   Contract getPrice(): ✅ ${ethers.formatEther(price)} EPIX`);
      } catch (priceError) {
        console.log(`   Contract getPrice(): ❌ ${priceError.message}`);
      }
      
      // Test if domain is already registered
      try {
        const owner = await contract.ownerOf(domain);
        if (owner !== "0x0000000000000000000000000000000000000000") {
          console.log(`   Already registered to: ${owner}`);
        }
      } catch (ownerError) {
        console.log(`   Owner check failed: ${ownerError.message}`);
      }
      
    } catch (error) {
      console.log(`   Contract error: ❌ ${error.message}`);
    }
    
    console.log(); // Empty line for readability
  }

  // Summary of findings
  console.log("📊 SUMMARY:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("🔍 Contract-level validation:");
  console.log("   • Only checks: bytes(label).length >= 3");
  console.log("   • Does NOT validate character types");
  console.log("   • Does NOT restrict emojis, unicode, or special characters");
  console.log("   • Accepts ANY string ≥ 3 bytes long");
  console.log();
  console.log("🖥️  UI-level validation:");
  console.log("   • Regex: /^[a-z0-9-]+$/");
  console.log("   • Only allows: lowercase letters, numbers, hyphens");
  console.log("   • Minimum 3 characters");
  console.log("   • Blocks: emojis, unicode, spaces, dots, underscores");
  console.log();
  console.log("⚠️  SECURITY IMPLICATION:");
  console.log("   • Someone CAN bypass UI and register emoji domains directly!");
  console.log("   • Contract will accept: 😀.epix, 🚀🌟.epix, café.epix, etc.");
  console.log("   • This could lead to confusing or malicious domains");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

// Run the test
testEmojiDomains().catch(console.error);
