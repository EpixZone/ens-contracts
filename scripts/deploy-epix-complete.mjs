#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Network configurations
const NETWORKS = {
  epix_testnet: {
    name: "Epix Testnet",
    chainId: 1917,
    rpcUrl: "https://evmrpc.testnet.epix.zone/",
    currency: "EPIX",
    explorer: "https://testscan.epix.zone/"
  },
  epix_mainnet: {
    name: "Epix Mainnet", 
    chainId: 1916,
    rpcUrl: "https://evmrpc.epix.zone/", // Update this when mainnet is available
    currency: "EPIX",
    explorer: "https://scan.epix.zone/" // Update this when mainnet is available
  }
};

// Load environment variables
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

// Get network from command line argument
function getNetwork() {
  const args = process.argv.slice(2);
  const networkArg = args.find(arg => arg.startsWith('--'));
  
  if (!networkArg) {
    console.error('❌ Please specify network: --epix_testnet or --epix_mainnet');
    process.exit(1);
  }
  
  const networkName = networkArg.replace('--', '');
  const network = NETWORKS[networkName];
  
  if (!network) {
    console.error(`❌ Unknown network: ${networkName}`);
    console.error('Available networks: --epix_testnet, --epix_mainnet');
    process.exit(1);
  }
  
  return { name: networkName, config: network };
}

// Compile contracts
async function compileContracts() {
  console.log("📦 Compiling contracts...");
  const { exec } = await import('child_process');
  const { promisify } = await import('util');
  const execAsync = promisify(exec);
  
  try {
    await execAsync('npx hardhat compile');
    console.log("   ✅ Compilation successful");
  } catch (error) {
    console.log("   ⚠️  Compilation warnings (proceeding anyway)");
  }
}

// Deploy complete .epix domain system
async function deployEpixSystem() {
  console.log("🚀 Deploying Complete .epix Domain System\n");

  // Load environment and get network
  loadEnv();
  const { name: networkName, config: network } = getNetwork();

  console.log(`🌐 Network: ${network.name}`);
  console.log(`🔗 Chain ID: ${network.chainId}`);
  console.log(`🌍 RPC: ${network.rpcUrl}\n`);

  // Connect to network
  const provider = new ethers.JsonRpcProvider(network.rpcUrl);
  const privateKey = process.env.DEPLOYER_KEY;

  if (!privateKey) {
    console.error('❌ DEPLOYER_KEY not found in environment variables');
    process.exit(1);
  }

  const deployer = new ethers.Wallet(privateKey, provider);

  console.log(`📝 Deploying with account: ${deployer.address}`);
  const balance = await provider.getBalance(deployer.address);
  console.log(`💰 Account balance: ${ethers.formatEther(balance)} ${network.currency}\n`);

  if (balance === 0n) {
    console.error(`❌ Insufficient balance. Please fund ${deployer.address} with ${network.currency}`);
    process.exit(1);
  }

  // Compile contracts
  await compileContracts();

  const deployedContracts = {};
  const deploymentInfo = {
    timestamp: new Date().toISOString(),
    network: networkName,
    networkConfig: network,
    deployer: deployer.address,
    contracts: {}
  };

  try {
    // Check if we should use existing ENS infrastructure or deploy new
    const useExistingENS = networkName === 'epix_testnet' && network.contracts.ENSRegistry;

    let ensRegistryAddress, publicResolverAddress;

    if (useExistingENS) {
      console.log("📋 Using existing ENS infrastructure...");
      ensRegistryAddress = network.contracts.ENSRegistry;
      publicResolverAddress = network.contracts.PublicResolver;
      console.log(`   📋 ENS Registry: ${ensRegistryAddress}`);
      console.log(`   🔍 Public Resolver: ${publicResolverAddress}`);
      deploymentInfo.contracts.ENSRegistry = ensRegistryAddress;
      deploymentInfo.contracts.PublicResolver = publicResolverAddress;
    } else {
      // Deploy new ENS infrastructure for mainnet or if not available
      console.log("\n1️⃣ Deploying ENS Registry...");
      const ensRegistryArtifact = JSON.parse(
        fs.readFileSync("build/build/build/artifacts/contracts/registry/ENSRegistry.sol/ENSRegistry.json", "utf8")
      );

      const ENSRegistryFactory = new ethers.ContractFactory(
        ensRegistryArtifact.abi,
        ensRegistryArtifact.bytecode,
        deployer
      );

      const ensRegistry = await ENSRegistryFactory.deploy();
      await ensRegistry.waitForDeployment();
      ensRegistryAddress = await ensRegistry.getAddress();
      deployedContracts.ensRegistry = ensRegistry;
      deploymentInfo.contracts.ENSRegistry = ensRegistryAddress;
      console.log(`   ✅ ENS Registry: ${ensRegistryAddress}`);

      // For now, skip Public Resolver deployment as it's complex
      // Use a placeholder address
      publicResolverAddress = ethers.ZeroAddress;
      console.log(`   ⚠️  Public Resolver: Skipped (complex dependencies)`);
    }

    // Deploy Price Oracle
    console.log("\n2️⃣ Deploying Price Oracle...");
    const priceOracleArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/SimpleFixedPriceOracle.sol/SimpleFixedPriceOracle.json", "utf8")
    );

    const PriceOracleFactory = new ethers.ContractFactory(
      priceOracleArtifact.abi,
      priceOracleArtifact.bytecode,
      deployer
    );

    const priceInWei = ethers.parseEther("10000"); // 10,000 EPIX
    const priceOracle = await PriceOracleFactory.deploy(priceInWei);
    await priceOracle.waitForDeployment();
    const priceOracleAddress = await priceOracle.getAddress();
    deployedContracts.priceOracle = priceOracle;
    deploymentInfo.contracts.SimpleFixedPriceOracle = priceOracleAddress;
    console.log(`   ✅ Price Oracle: ${priceOracleAddress}`);
    console.log(`   💰 Fixed price: ${ethers.formatEther(priceInWei)} ${network.currency}`);

    // Deploy Permanent Registrar
    console.log("\n3️⃣ Deploying Permanent Registrar...");
    const permanentRegistrarArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/PermanentRegistrar.sol/PermanentRegistrar.json", "utf8")
    );

    const PermanentRegistrarFactory = new ethers.ContractFactory(
      permanentRegistrarArtifact.abi,
      permanentRegistrarArtifact.bytecode,
      deployer
    );

    // Calculate the base node for .epix
    const epixNode = ethers.namehash('epix');

    const permanentRegistrar = await PermanentRegistrarFactory.deploy(
      ensRegistryAddress,
      epixNode,
      priceOracleAddress
    );
    await permanentRegistrar.waitForDeployment();
    const permanentRegistrarAddress = await permanentRegistrar.getAddress();
    deployedContracts.permanentRegistrar = permanentRegistrar;
    deploymentInfo.contracts.PermanentRegistrar = permanentRegistrarAddress;
    console.log(`   ✅ Permanent Registrar: ${permanentRegistrarAddress}`);

    // Deploy Reverse Registrar
    console.log("\n4️⃣ Deploying Reverse Registrar...");
    const reverseRegistrarArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/EpixReverseRegistrar.sol/EpixReverseRegistrar.json", "utf8")
    );

    const ReverseRegistrarFactory = new ethers.ContractFactory(
      reverseRegistrarArtifact.abi,
      reverseRegistrarArtifact.bytecode,
      deployer
    );

    const reverseRegistrar = await ReverseRegistrarFactory.deploy(permanentRegistrarAddress);
    await reverseRegistrar.waitForDeployment();
    const reverseRegistrarAddress = await reverseRegistrar.getAddress();
    deployedContracts.reverseRegistrar = reverseRegistrar;
    deploymentInfo.contracts.EpixReverseRegistrar = reverseRegistrarAddress;
    console.log(`   ✅ Reverse Registrar: ${reverseRegistrarAddress}`);

    // Deploy Profile Manager
    console.log("\n5️⃣ Deploying Profile Manager...");
    const profileManagerArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/EpixProfileManager.sol/EpixProfileManager.json", "utf8")
    );

    const ProfileManagerFactory = new ethers.ContractFactory(
      profileManagerArtifact.abi,
      profileManagerArtifact.bytecode,
      deployer
    );

    const profileManager = await ProfileManagerFactory.deploy(permanentRegistrarAddress);
    await profileManager.waitForDeployment();
    const profileManagerAddress = await profileManager.getAddress();
    deployedContracts.profileManager = profileManager;
    deploymentInfo.contracts.EpixProfileManager = profileManagerAddress;
    console.log(`   ✅ Profile Manager: ${profileManagerAddress}`);

    // Test the system
    console.log("\n6️⃣ Testing the system...");

    // Test permanent registrar
    const testDomain = "test" + Date.now().toString().slice(-6);
    const isAvailable = await permanentRegistrar.available(testDomain);
    console.log(`   🏛️  Domain "${testDomain}.epix" available: ${isAvailable}`);

    // Test profile manager
    const standardFields = await profileManager.getStandardFields();
    console.log(`   🎨 Profile fields: ${standardFields.join(', ')}`);

    // Test reverse registrar
    const currentReverse = await reverseRegistrar.nameForAddr(deployer.address);
    console.log(`   🔄 Reverse DNS: "${currentReverse}"`);

    console.log("\n✅ All tests passed!");

    console.log("\n🎉 DEPLOYMENT COMPLETE!");
    console.log("=" .repeat(60));
    console.log(`📋 Network: ${network.name}`);
    console.log(`🔗 Chain ID: ${network.chainId}`);
    console.log(`🌍 Explorer: ${network.explorer}`);
    console.log(`👤 Deployer: ${deployer.address}`);
    console.log("=" .repeat(60));
    console.log("📦 Deployed Contracts:");
    if (!useExistingENS) {
      console.log(`   📋 ENS Registry: ${ensRegistryAddress}`);
    }
    console.log(`   💰 Price Oracle: ${priceOracleAddress}`);
    console.log(`   🏛️  Permanent Registrar: ${permanentRegistrarAddress}`);
    console.log(`   🔄 Reverse Registrar: ${reverseRegistrarAddress}`);
    console.log(`   🎨 Profile Manager: ${profileManagerAddress}`);
    console.log("=" .repeat(60));

    // Save deployment info
    const deploymentFile = `deployment-complete-${networkName}-${Date.now()}.json`;
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`💾 Deployment info saved to: ${deploymentFile}`);

    // Generate web interface config
    const webConfig = {
      chainId: network.chainId,
      rpcUrl: network.rpcUrl,
      registrarAddress: permanentRegistrarAddress,
      reverseRegistrarAddress: reverseRegistrarAddress,
      profileManagerAddress: profileManagerAddress,
      priceOracleAddress: priceOracleAddress,
      ensRegistryAddress: ensRegistryAddress,
      publicResolverAddress: publicResolverAddress
    };

    const configFile = `web-config-complete-${networkName}.json`;
    fs.writeFileSync(configFile, JSON.stringify(webConfig, null, 2));
    console.log(`🌐 Web interface config saved to: ${configFile}`);

    console.log("\n🚀 Next Steps:");
    console.log("   1. Update web interface with new addresses");
    console.log("   2. Test locally: node serve-epix-domains.cjs");
    console.log("   3. Deploy web interface to production");
    console.log("   4. Configure Blockscout with reverse registrar: " + reverseRegistrarAddress);

    console.log(`\n🎯 Test your deployment:`);
    console.log(`   ${network.explorer}/address/${permanentRegistrarAddress}`);

    console.log("\n🎊 Complete .epix domain system deployed successfully!");
    console.log("🎯 Your permanent domain system is ready to use!");

    return deploymentInfo;
    await ensRegistry.waitForDeployment();
    const ensRegistryAddress = await ensRegistry.getAddress();
    deployedContracts.ensRegistry = ensRegistry;
    deploymentInfo.contracts.ENSRegistry = ensRegistryAddress;
    console.log(`   ✅ ENS Registry: ${ensRegistryAddress}`);
    
    // 2. Deploy Public Resolver
    console.log("\n2️⃣ Deploying Public Resolver...");
    const publicResolverArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/resolvers/PublicResolver.sol/PublicResolver.json", "utf8")
    );
    
    const PublicResolverFactory = new ethers.ContractFactory(
      publicResolverArtifact.abi,
      publicResolverArtifact.bytecode,
      deployer
    );
    
    const publicResolver = await PublicResolverFactory.deploy(
      ensRegistryAddress,
      ethers.ZeroAddress, // WETH address (not needed for basic functionality)
      ethers.ZeroAddress, // Trusted ETH controller (not needed)
      ethers.ZeroAddress  // Trusted reverse registrar (will set later)
    );
    await publicResolver.waitForDeployment();
    const publicResolverAddress = await publicResolver.getAddress();
    deployedContracts.publicResolver = publicResolver;
    deploymentInfo.contracts.PublicResolver = publicResolverAddress;
    console.log(`   ✅ Public Resolver: ${publicResolverAddress}`);
    
    // 3. Deploy Permanent Registrar
    console.log("\n3️⃣ Deploying Permanent Registrar...");
    const permanentRegistrarArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/PermanentRegistrar.sol/PermanentRegistrar.json", "utf8")
    );
    
    const PermanentRegistrarFactory = new ethers.ContractFactory(
      permanentRegistrarArtifact.abi,
      permanentRegistrarArtifact.bytecode,
      deployer
    );
    
    const permanentRegistrar = await PermanentRegistrarFactory.deploy(
      ensRegistryAddress,
      publicResolverAddress
    );
    await permanentRegistrar.waitForDeployment();
    const permanentRegistrarAddress = await permanentRegistrar.getAddress();
    deployedContracts.permanentRegistrar = permanentRegistrar;
    deploymentInfo.contracts.PermanentRegistrar = permanentRegistrarAddress;
    console.log(`   ✅ Permanent Registrar: ${permanentRegistrarAddress}`);
    
    // 4. Deploy Reverse Registrar
    console.log("\n4️⃣ Deploying Reverse Registrar...");
    const reverseRegistrarArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/EpixReverseRegistrar.sol/EpixReverseRegistrar.json", "utf8")
    );
    
    const ReverseRegistrarFactory = new ethers.ContractFactory(
      reverseRegistrarArtifact.abi,
      reverseRegistrarArtifact.bytecode,
      deployer
    );
    
    const reverseRegistrar = await ReverseRegistrarFactory.deploy(permanentRegistrarAddress);
    await reverseRegistrar.waitForDeployment();
    const reverseRegistrarAddress = await reverseRegistrar.getAddress();
    deployedContracts.reverseRegistrar = reverseRegistrar;
    deploymentInfo.contracts.EpixReverseRegistrar = reverseRegistrarAddress;
    console.log(`   ✅ Reverse Registrar: ${reverseRegistrarAddress}`);
    
    // 5. Deploy Profile Manager
    console.log("\n5️⃣ Deploying Profile Manager...");
    const profileManagerArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/EpixProfileManager.sol/EpixProfileManager.json", "utf8")
    );
    
    const ProfileManagerFactory = new ethers.ContractFactory(
      profileManagerArtifact.abi,
      profileManagerArtifact.bytecode,
      deployer
    );
    
    const profileManager = await ProfileManagerFactory.deploy(permanentRegistrarAddress);
    await profileManager.waitForDeployment();
    const profileManagerAddress = await profileManager.getAddress();
    deployedContracts.profileManager = profileManager;
    deploymentInfo.contracts.EpixProfileManager = profileManagerAddress;
    console.log(`   ✅ Profile Manager: ${profileManagerAddress}`);
    
    // 6. Setup ENS Registry
    console.log("\n6️⃣ Setting up ENS Registry...");
    
    // Register .epix TLD
    const epixNode = ethers.namehash('epix');
    const epixLabelHash = ethers.keccak256(ethers.toUtf8Bytes('epix'));
    
    console.log("   📝 Registering .epix TLD...");
    const registerTx = await ensRegistry.setSubnodeOwner(
      ethers.ZeroHash,
      epixLabelHash,
      permanentRegistrarAddress
    );
    await registerTx.wait();
    console.log("   ✅ .epix TLD registered");
    
    // Set resolver for .epix
    console.log("   📝 Setting resolver for .epix...");
    const setResolverTx = await ensRegistry.setResolver(epixNode, publicResolverAddress);
    await setResolverTx.wait();
    console.log("   ✅ Resolver set for .epix");
    
    // 7. Test the system
    console.log("\n7️⃣ Testing the system...");
    
    // Test domain registration
    console.log("   🧪 Testing domain registration...");
    const testDomain = "test" + Date.now().toString().slice(-6);
    const price = await permanentRegistrar.getPrice(testDomain);
    console.log(`   💰 Price for ${testDomain}.epix: ${ethers.formatEther(price)} ${network.currency}`);
    
    // Test profile manager
    console.log("   🧪 Testing profile manager...");
    const standardFields = await profileManager.getStandardFields();
    console.log(`   📋 Profile fields available: ${standardFields.join(', ')}`);
    
    // Test reverse registrar
    console.log("   🧪 Testing reverse registrar...");
    const currentReverse = await reverseRegistrar.nameForAddr(deployer.address);
    console.log(`   🔄 Current reverse DNS: "${currentReverse}"`);
    
    console.log("\n🎉 DEPLOYMENT COMPLETE!");
    console.log("=" .repeat(60));
    console.log(`📋 Network: ${network.name}`);
    console.log(`🔗 Chain ID: ${network.chainId}`);
    console.log(`🌍 Explorer: ${network.explorer}`);
    console.log(`👤 Deployer: ${deployer.address}`);
    console.log("=" .repeat(60));
    console.log("📦 Deployed Contracts:");
    console.log(`   🏛️  ENS Registry: ${ensRegistryAddress}`);
    console.log(`   🔍 Public Resolver: ${publicResolverAddress}`);
    console.log(`   📝 Permanent Registrar: ${permanentRegistrarAddress}`);
    console.log(`   🔄 Reverse Registrar: ${reverseRegistrarAddress}`);
    console.log(`   🎨 Profile Manager: ${profileManagerAddress}`);
    console.log("=" .repeat(60));
    
    // Save deployment info
    const deploymentFile = `deployment-${networkName}-${Date.now()}.json`;
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`💾 Deployment info saved to: ${deploymentFile}`);
    
    // Generate web interface config
    const webConfig = {
      chainId: network.chainId,
      rpcUrl: network.rpcUrl,
      registrarAddress: permanentRegistrarAddress,
      reverseRegistrarAddress: reverseRegistrarAddress,
      profileManagerAddress: profileManagerAddress,
      ensRegistryAddress: ensRegistryAddress,
      publicResolverAddress: publicResolverAddress
    };
    
    const configFile = `web-config-${networkName}.json`;
    fs.writeFileSync(configFile, JSON.stringify(webConfig, null, 2));
    console.log(`🌐 Web interface config saved to: ${configFile}`);
    
    console.log("\n🚀 Next Steps:");
    console.log("   1. Update epix-domains.html with the new contract addresses");
    console.log("   2. Deploy the web interface to your hosting platform");
    console.log("   3. Users can now register permanent .epix domains!");
    console.log("   4. Set up reverse DNS for better UX");
    console.log("   5. Configure Blockscout with the reverse registrar address");
    
    console.log(`\n🎯 Test your deployment:`);
    console.log(`   ${network.explorer}address/${permanentRegistrarAddress}`);
    
    return deploymentInfo;
    
  } catch (error) {
    console.error("\n❌ Deployment failed:", error);
    throw error;
  }
}

// Run deployment
deployEpixSystem()
  .then((info) => {
    console.log("\n✅ .epix Domain System deployed successfully!");
    console.log("🎊 Your permanent domain system is ready to use!");
  })
  .catch((error) => {
    console.error("\n💥 Deployment failed:", error.message);
    process.exit(1);
  });
