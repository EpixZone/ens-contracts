import { ethers } from "ethers";

async function main() {
  console.log("🚀 Deploying Permanent .epix Domain Registration System...\n");

  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  const privateKey = process.env.DEPLOYER_KEY;
  const deployer = new ethers.Wallet(privateKey, provider);
  console.log(`📝 Deploying with account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await provider.getBalance(deployer.address))} EPIX\n`);
  
  // Existing contract addresses
  const ENS_REGISTRY = "0x3bd527a8a262dae91805079e9fc2e87778d97d4f";
  const ROOT_CONTRACT = "0x61cfd018bef396843be5761655a6f327ecc29dbc";
  
  // Fixed price: 10,000 EPIX
  const PERMANENT_PRICE = ethers.parseEther("10000");
  console.log(`💎 Permanent ownership price: ${ethers.formatEther(PERMANENT_PRICE)} EPIX\n`);
  
  try {
    // 1. Deploy SimpleFixedPriceOracle
    console.log("1️⃣ Deploying SimpleFixedPriceOracle...");
    
    const SimpleFixedPriceOracle = await hre.ethers.getContractFactory("SimpleFixedPriceOracle");
    const priceOracle = await SimpleFixedPriceOracle.deploy(PERMANENT_PRICE);
    await priceOracle.waitForDeployment();
    
    const priceOracleAddress = await priceOracle.getAddress();
    console.log(`   ✅ SimpleFixedPriceOracle deployed to: ${priceOracleAddress}`);
    console.log(`   📋 Fixed price: ${hre.ethers.formatEther(PERMANENT_PRICE)} EPIX`);
    
    // 2. Deploy PermanentRegistrar
    console.log("\n2️⃣ Deploying PermanentRegistrar...");
    
    const epixNode = hre.ethers.namehash('epix');
    console.log(`   📋 .epix namehash: ${epixNode}`);
    
    const PermanentRegistrar = await hre.ethers.getContractFactory("PermanentRegistrar");
    const registrar = await PermanentRegistrar.deploy(
      ENS_REGISTRY,
      epixNode,
      priceOracleAddress
    );
    await registrar.waitForDeployment();
    
    const registrarAddress = await registrar.getAddress();
    console.log(`   ✅ PermanentRegistrar deployed to: ${registrarAddress}`);
    console.log(`   📋 ENS Registry: ${ENS_REGISTRY}`);
    console.log(`   📋 Base Node: ${epixNode}`);
    console.log(`   📋 Price Oracle: ${priceOracleAddress}`);
    
    // 3. Setup .epix TLD in Root contract
    console.log("\n3️⃣ Setting up .epix TLD...");
    
    const rootContract = await hre.ethers.getContractAt("Root", ROOT_CONTRACT);
    const epixLabel = hre.ethers.keccak256(hre.ethers.toUtf8Bytes('epix'));
    const rootNode = '0x0000000000000000000000000000000000000000000000000000000000000000';
    
    console.log(`   📋 Root contract: ${ROOT_CONTRACT}`);
    console.log(`   📋 EPIX label hash: ${epixLabel}`);
    console.log(`   📋 Setting .epix owner to: ${registrarAddress}`);
    
    try {
      const tx = await rootContract.setSubnodeOwner(rootNode, epixLabel, registrarAddress);
      console.log(`   ⏳ Transaction sent: ${tx.hash}`);
      await tx.wait();
      console.log(`   ✅ .epix TLD setup complete!`);
    } catch (error) {
      console.log(`   ⚠️  TLD setup failed: ${error.message}`);
      console.log(`   📋 You may need to manually set the .epix TLD owner`);
    }
    
    // 4. Test the deployment
    console.log("\n4️⃣ Testing deployment...");
    
    // Test price oracle
    const testPrice = await priceOracle.price("test", 0, 365 * 24 * 60 * 60);
    console.log(`   ✅ Price for 'test': ${hre.ethers.formatEther(testPrice.base)} EPIX`);
    
    // Test registrar availability check
    const isAvailable = await registrar.available("test");
    console.log(`   ✅ 'test' is available: ${isAvailable}`);
    
    const registrationPrice = await registrar.getPrice("test");
    console.log(`   ✅ Registration price: ${hre.ethers.formatEther(registrationPrice)} EPIX`);
    
    // 5. Summary
    console.log("\n🎉 Permanent .epix Registration System Deployed Successfully!");
    console.log("\n📋 Contract Addresses:");
    console.log(`   🏪 Price Oracle: ${priceOracleAddress}`);
    console.log(`   🏛️  Registrar: ${registrarAddress}`);
    console.log(`   🌐 ENS Registry: ${ENS_REGISTRY}`);
    console.log(`   👑 Root Contract: ${ROOT_CONTRACT}`);
    
    console.log("\n🎯 System Features:");
    console.log("   ✅ One-time payment: 10,000 EPIX");
    console.log("   ✅ Permanent ownership (no renewals)");
    console.log("   ✅ Transferable domains");
    console.log("   ✅ Simple registration process");
    
    console.log("\n📝 How to Register a Domain:");
    console.log("   1. Check availability: registrar.available('myname')");
    console.log("   2. Get price: registrar.getPrice('myname')");
    console.log("   3. Register: registrar.register('myname', userAddress, {value: 10000 EPIX})");
    console.log("   4. Own myname.epix forever!");
    
    console.log("\n🔗 Block Explorer Links:");
    console.log(`   Price Oracle: https://testscan.epix.zone/address/${priceOracleAddress}`);
    console.log(`   Registrar: https://testscan.epix.zone/address/${registrarAddress}`);
    
    // Save deployment info
    const deploymentInfo = {
      network: "epix",
      chainId: 1917,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      contracts: {
        SimpleFixedPriceOracle: priceOracleAddress,
        PermanentRegistrar: registrarAddress,
        ENSRegistry: ENS_REGISTRY,
        Root: ROOT_CONTRACT
      },
      config: {
        permanentPrice: hre.ethers.formatEther(PERMANENT_PRICE) + " EPIX",
        tld: ".epix",
        baseNode: epixNode
      }
    };
    
    console.log("\n💾 Deployment Info:");
    console.log(JSON.stringify(deploymentInfo, null, 2));
    
    return deploymentInfo;
    
  } catch (error) {
    console.error("❌ Deployment failed:", error);
    throw error;
  }
}

// Run deployment
main()
  .then((deploymentInfo) => {
    console.log("\n✅ Deployment completed successfully!");
    console.log("🚀 .epix permanent domains are now live!");
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
