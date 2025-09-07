import { ethers } from "ethers";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function configureFreshPricing() {
  console.log("💰 Configuring Fresh Premium Pricing...\n");

  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  
  // Get deployer wallet
  const privateKey = process.env.DEPLOYER_KEY;
  if (!privateKey) {
    throw new Error("DEPLOYER_KEY not found in environment variables");
  }
  
  const deployer = new ethers.Wallet(privateKey, provider);
  console.log(`📝 Deployer: ${deployer.address}`);
  
  // New PremiumPriceOracle address from latest deployment
  const PRICE_ORACLE_ADDRESS = "0xa7dea491edf6b11876f5ad3a05eec1bfdff719ac";
  
  // Price Oracle ABI
  const priceOracleABI = [
    'function setLengthPricing(uint256 length, uint256 multiplier) external',
    'function setLengthPricingBatch(uint256[] calldata lengths, uint256[] calldata multipliers) external',
    'function getLengthMultiplier(uint256 length) external view returns (uint256)',
    'function basePrice() external view returns (uint256)',
    'function owner() external view returns (address)',
    'function lengthPricing(uint256) external view returns (uint256)'
  ];

  const priceOracle = new ethers.Contract(PRICE_ORACLE_ADDRESS, priceOracleABI, deployer);

  try {
    // Check current owner
    const owner = await priceOracle.owner();
    console.log(`🔑 Price Oracle Owner: ${owner}`);
    
    if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("❌ You are not the owner of the price oracle!");
      return;
    }

    // Get current base price
    const basePrice = await priceOracle.basePrice();
    console.log(`💎 Current base price: ${ethers.formatEther(basePrice)} EPIX`);

    // Configure new pricing structure
    const newPricing = [
      { length: 1, multiplier: 100000000 }, // 100,000,000 EPIX / 10,000 EPIX = 10,000x
      { length: 2, multiplier: 1000000 },   // 1,000,000 EPIX / 10,000 EPIX = 100x
      { length: 3, multiplier: 500000 },    // 500,000 EPIX / 10,000 EPIX = 50x
      { length: 4, multiplier: 100000 },    // 100,000 EPIX / 10,000 EPIX = 10x
      { length: 5, multiplier: 10000 }      // 10,000 EPIX / 10,000 EPIX = 1x
    ];

    console.log("\n🎯 Configuring pricing structure:");
    newPricing.forEach(({ length, multiplier }) => {
      const multiplierFloat = multiplier / 10000;
      const finalPriceBigInt = (basePrice * BigInt(multiplier)) / 10000n;
      console.log(`   ${length} char: ${multiplierFloat}x = ${ethers.formatEther(finalPriceBigInt)} EPIX`);
    });

    // Update pricing using batch function
    console.log("\n📤 Updating pricing...");
    
    const lengths = newPricing.map(p => p.length);
    const multipliers = newPricing.map(p => p.multiplier);
    
    const tx = await priceOracle.setLengthPricingBatch(lengths, multipliers);
    console.log(`   Transaction sent: ${tx.hash}`);
    
    const receipt = await tx.wait();
    console.log(`   ✅ Transaction confirmed in block ${receipt.blockNumber}`);
    
    // Verify the changes
    console.log("\n✅ Verifying new pricing:");
    for (const { length } of newPricing) {
      const multiplier = await priceOracle.lengthPricing(length);
      const multiplierFloat = Number(multiplier) / 10000;
      const finalPriceBigInt = (basePrice * multiplier) / 10000n;
      console.log(`   ${length} char: ${multiplierFloat}x = ${ethers.formatEther(finalPriceBigInt)} EPIX`);
    }

    console.log("\n🎉 Fresh pricing configuration complete!");
    console.log("\n📋 Summary:");
    console.log("   • 1-character domains: 100,000,000 EPIX");
    console.log("   • 2-character domains: 1,000,000 EPIX");
    console.log("   • 3-character domains: 500,000 EPIX");
    console.log("   • 4-character domains: 100,000 EPIX");
    console.log("   • 5+ character domains: 10,000 EPIX");
    console.log("   • All domains support emojis and unicode!");

  } catch (error) {
    console.error("❌ Error configuring pricing:", error);
  }
}

// Run the configuration
configureFreshPricing().catch(console.error);
