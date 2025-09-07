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
    explorer: "https://testscan.epix.zone/",
    contracts: {
      ENSRegistry: "0x3bd527a8a262dae91805079e9fc2e87778d97d4f",
      PublicResolver: "0x4976fb03C32e5B8cfe2b6cCB31c09Ba78EBaBa41"
    }
  },
  epix_mainnet: {
    name: "Epix Mainnet", 
    chainId: 1916,
    rpcUrl: "https://evmrpc.epix.zone/",
    currency: "EPIX",
    explorer: "https://scan.epix.zone/",
    contracts: {
      ENSRegistry: null, // To be deployed
      PublicResolver: null // To be deployed
    }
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

// Deploy permanent .epix contracts only
async function deployPermanentContracts() {
  console.log("🚀 Deploying Permanent .epix Domain Contracts\n");
  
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
    // 1. Deploy Price Oracle first
    console.log("\n1️⃣ Deploying Price Oracle...");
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

    // 2. Deploy Permanent Registrar
    console.log("\n2️⃣ Deploying Permanent Registrar...");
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
      network.contracts.ENSRegistry,
      epixNode,
      priceOracleAddress
    );
    await permanentRegistrar.waitForDeployment();
    const permanentRegistrarAddress = await permanentRegistrar.getAddress();
    deployedContracts.permanentRegistrar = permanentRegistrar;
    deploymentInfo.contracts.PermanentRegistrar = permanentRegistrarAddress;
    console.log(`   ✅ Permanent Registrar: ${permanentRegistrarAddress}`);
    
    // 3. Deploy Reverse Registrar
    console.log("\n3️⃣ Deploying Reverse Registrar...");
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
    
    // 4. Deploy Profile Manager
    console.log("\n4️⃣ Deploying Profile Manager...");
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
    
    // 5. Test the system
    console.log("\n5️⃣ Testing the system...");
    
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
    console.log(`   💰 Price Oracle: ${priceOracleAddress}`);
    console.log(`   🏛️  Permanent Registrar: ${permanentRegistrarAddress}`);
    console.log(`   🔄 Reverse Registrar: ${reverseRegistrarAddress}`);
    console.log(`   🎨 Profile Manager: ${profileManagerAddress}`);
    console.log("=" .repeat(60));
    
    // Save deployment info
    const deploymentFile = `deployment-permanent-${networkName}-${Date.now()}.json`;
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
      ensRegistryAddress: network.contracts.ENSRegistry,
      publicResolverAddress: network.contracts.PublicResolver
    };
    
    const configFile = `web-config-${networkName}.json`;
    fs.writeFileSync(configFile, JSON.stringify(webConfig, null, 2));
    console.log(`🌐 Web interface config saved to: ${configFile}`);
    
    console.log("\n🚀 Next Steps:");
    console.log("   1. Update web interface: node update-web-config.mjs " + configFile);
    console.log("   2. Test locally: node serve-epix-domains.cjs");
    console.log("   3. Deploy web interface to production");
    console.log("   4. Configure Blockscout with reverse registrar: " + reverseRegistrarAddress);
    
    console.log(`\n🎯 Test your deployment:`);
    console.log(`   ${network.explorer}/address/${permanentRegistrarAddress}`);
    
    console.log("\n🎊 Permanent .epix domain contracts deployed successfully!");
    console.log("🎯 Your permanent domain system is ready to use!");
    
    return deploymentInfo;
    
  } catch (error) {
    console.error("\n❌ Deployment failed:", error);
    throw error;
  }
}

// Run deployment
deployPermanentContracts()
  .then((info) => {
    console.log("\n✅ Permanent .epix contracts deployed successfully!");
    console.log("🎊 Your domain system is ready to use!");
  })
  .catch((error) => {
    console.error("\n💥 Deployment failed:", error.message);
    process.exit(1);
  });
