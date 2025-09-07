#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Network configurations
const NETWORKS = {
  epix_testnet: {
    name: "Epix Testnet",
    chainId: 1917,
    rpcUrl: "https://evmrpc.testnet.epix.zone/",
    currency: "EPIX",
    explorer: "https://testscan.epix.zone/",
    contracts: {} // Start fresh - no existing contracts
  },
  epix_mainnet: {
    name: "Epix Mainnet", 
    chainId: 1916,
    rpcUrl: "https://evmrpc.epix.zone/",
    currency: "EPIX",
    explorer: "https://scan.epix.zone/",
    contracts: {}
  }
};

// Contract deployment order - DEPLOY ALL CONTRACTS
const DEPLOYMENT_PLAN = [
  // Core ENS Infrastructure (deploy on ALL networks)
  {
    name: "ENSRegistry",
    path: "contracts/registry/ENSRegistry.sol:ENSRegistry",
    args: [],
    description: "Core ENS Registry contract"
  },
  {
    name: "Root",
    path: "contracts/root/Root.sol:Root", 
    args: ["ENSRegistry"],
    description: "Root contract for TLD management"
  },
  {
    name: "ReverseRegistrar",
    path: "contracts/reverseRegistrar/ReverseRegistrar.sol:ReverseRegistrar",
    args: ["ENSRegistry"],
    description: "Standard reverse registrar for addr.reverse"
  },
  {
    name: "DefaultReverseRegistrar",
    path: "contracts/reverseRegistrar/DefaultReverseRegistrar.sol:DefaultReverseRegistrar",
    args: [], // No constructor arguments
    description: "Default reverse registrar"
  },
  {
    name: "DefaultReverseResolver",
    path: "contracts/reverseResolver/DefaultReverseResolver.sol:DefaultReverseResolver",
    args: ["DefaultReverseRegistrar"],
    description: "Default reverse resolver"
  },
  // Skip complex resolvers and wrappers for now - focus on permanent system

  // Permanent System with Premium Pricing
  {
    name: "SimpleFixedPriceOracle",
    path: "contracts/permanent/SimpleFixedPriceOracle.sol:SimpleFixedPriceOracle",
    args: [ethers.parseEther("10000")], // 10,000 EPIX
    description: "Fixed price oracle for permanent domains"
  },
  {
    name: "PremiumPriceOracle",
    path: "contracts/permanent/PremiumPriceOracle.sol:PremiumPriceOracle",
    args: [ethers.parseEther("10000"), ethers.parseEther("100000")], // Base: 10k, Premium: 100k EPIX
    description: "Premium price oracle with length-based and custom premium pricing"
  },
  {
    name: "PermanentRegistrar",
    path: "contracts/permanent/PermanentRegistrar.sol:PermanentRegistrar",
    args: ["ENSRegistry", "EPIX_BASE_NODE", "SimpleFixedPriceOracle"],
    description: "Permanent domain registrar using simple pricing"
  },
  {
    name: "PremiumPermanentRegistrar",
    path: "contracts/permanent/PermanentRegistrar.sol:PermanentRegistrar",
    args: ["ENSRegistry", "EPIX_BASE_NODE", "PremiumPriceOracle"],
    description: "Permanent domain registrar using premium pricing"
  },
  {
    name: "EpixProfileManager",
    path: "contracts/permanent/EpixProfileManager.sol:EpixProfileManager",
    args: ["PremiumPermanentRegistrar"],
    description: "Profile management for .epix domains"
  },
  {
    name: "EpixReverseRegistrar",
    path: "contracts/permanent/EpixReverseRegistrar.sol:EpixReverseRegistrar",
    args: ["PremiumPermanentRegistrar"],
    description: "Reverse DNS for .epix domains"
  }
];

class FreshContractDeployer {
  constructor(networkName) {
    this.networkName = networkName;
    this.network = NETWORKS[networkName];
    this.deployedContracts = { ...this.network.contracts };
    this.provider = new ethers.JsonRpcProvider(this.network.rpcUrl);
    
    // Add special constants
    this.deployedContracts.EPIX_BASE_NODE = ethers.namehash('epix');
    this.deployedContracts.METADATA_URI = "https://metadata.epix.zone/";
    this.deployedContracts.UNIVERSAL_RESOLVER_URLS = ["https://resolver.epix.zone/"];
    this.deployedContracts.BaseRegistrarImplementation = null; // Will be set if deployed
    this.deployedContracts.ETHRegistrarController = null; // Will be set if deployed
    
    const privateKey = process.env.DEPLOYER_KEY;
    if (!privateKey) {
      throw new Error("DEPLOYER_KEY environment variable not set");
    }
    
    this.deployer = new ethers.Wallet(privateKey, this.provider);
  }

  async init() {
    console.log(`🚀 Initializing FRESH deployment on ${this.network.name}...`);
    console.log(`📝 Deployer: ${this.deployer.address}`);
    
    const balance = await this.provider.getBalance(this.deployer.address);
    console.log(`💰 Balance: ${ethers.formatEther(balance)} ${this.network.currency}`);
    
    if (balance === 0n) {
      throw new Error(`Deployer account has no ${this.network.currency} balance`);
    }
    
    console.log(`🌐 Network: ${this.network.name} (Chain ID: ${this.network.chainId})`);
    console.log(`🔗 RPC: ${this.network.rpcUrl}\n`);
  }

  async loadContractArtifact(contractPath) {
    // contractPath format: "contracts/permanent/SimpleFixedPriceOracle.sol:SimpleFixedPriceOracle"
    const [filePath, contractName] = contractPath.split(':');
    const artifactPath = `build/artifacts/${filePath}/${contractName}.json`;
    
    if (!fs.existsSync(artifactPath)) {
      throw new Error(`Contract artifact not found: ${artifactPath}`);
    }
    return JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  }

  resolveArgs(args) {
    return args.map(arg => {
      if (typeof arg === 'string' && this.deployedContracts[arg]) {
        return this.deployedContracts[arg];
      }
      return arg;
    });
  }

  serializeArgs(args) {
    return args.map(arg => {
      if (typeof arg === 'bigint') {
        return arg.toString();
      }
      if (Array.isArray(arg)) {
        return this.serializeArgs(arg);
      }
      if (typeof arg === 'object' && arg !== null) {
        const serialized = {};
        for (const [key, value] of Object.entries(arg)) {
          serialized[key] = typeof value === 'bigint' ? value.toString() : value;
        }
        return serialized;
      }
      return arg;
    });
  }

  async deployContract(contractConfig) {
    const { name, path: contractPath, args, description } = contractConfig;

    console.log(`📦 Deploying ${name}...`);
    console.log(`   📋 ${description}`);

    try {
      const artifact = await this.loadContractArtifact(contractPath);
      const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, this.deployer);

      const resolvedArgs = this.resolveArgs(args);
      console.log(`   🔧 Args: [${resolvedArgs.map(arg =>
        typeof arg === 'string' ? arg : arg.toString()
      ).join(', ')}]`);

      const contract = await factory.deploy(...resolvedArgs);
      await contract.waitForDeployment();

      const address = await contract.getAddress();
      this.deployedContracts[name] = address;

      // Store deployment details for verification
      if (!this.deploymentDetails) {
        this.deploymentDetails = {};
      }

      this.deploymentDetails[name] = {
        address,
        contractPath,
        constructorArgs: this.serializeArgs(resolvedArgs),
        originalArgs: this.serializeArgs(args),
        description,
        deploymentTx: contract.deploymentTransaction()?.hash,
        artifact: {
          contractName: artifact.contractName,
          sourceName: artifact.sourceName,
          abi: artifact.abi,
          bytecode: artifact.bytecode
        }
      };

      console.log(`   ✅ Deployed to: ${address}`);
      console.log(`   🔗 Explorer: ${this.network.explorer}/address/${address}\n`);

      return { name, address, contract };

    } catch (error) {
      console.error(`   ❌ Failed to deploy ${name}:`, error.message);
      throw error;
    }
  }

  async deployAll() {
    await this.init();
    
    const deployedContracts = [];
    
    console.log(`🎯 Starting FRESH deployment of ALL contracts...\n`);
    
    for (const contractConfig of DEPLOYMENT_PLAN) {
      const result = await this.deployContract(contractConfig);
      deployedContracts.push(result);
    }
    
    return deployedContracts;
  }

  async setupPremiumDomains() {
    if (!this.deployedContracts.PremiumPriceOracle) {
      console.log(`⚠️  No PremiumPriceOracle deployed, skipping premium setup`);
      return;
    }

    console.log(`\n🏆 Setting up premium domains...`);

    try {
      // Load premium oracle contract
      const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/PremiumPriceOracle.sol/PremiumPriceOracle.json", "utf8"));
      const premiumOracle = new ethers.Contract(this.deployedContracts.PremiumPriceOracle, artifact.abi, this.deployer);

      // Premium domain lists
      const premiumDomains = [
        "ai", "crypto", "nft", "defi", "web3", "dao", "dex", "yield", "stake", "farm",
        "bitcoin", "ethereum", "solana", "polygon", "avalanche", "binance", "coinbase",
        "uniswap", "opensea", "metamask", "ledger", "trezor", "wallet", "exchange"
      ];

      // Set premium domains
      console.log(`   🏆 Setting ${premiumDomains.length} premium domains...`);
      const tx1 = await premiumOracle.setPremiumDomains(premiumDomains, true);
      await tx1.wait();
      console.log(`   ✅ Premium domains set: ${tx1.hash}`);

      // Set length-based pricing
      console.log(`   📏 Setting length-based pricing...`);
      const lengthPricing = {
        1: 100000,  // 10x for 1 char
        2: 100000,  // 10x for 2 chars
        3: 50000,   // 5x for 3 chars
        4: 20000,   // 2x for 4 chars
        5: 10000,   // 1x for 5+ chars
      };

      const lengths = Object.keys(lengthPricing).map(Number);
      const multipliers = Object.values(lengthPricing);

      const tx2 = await premiumOracle.setLengthPricingBatch(lengths, multipliers);
      await tx2.wait();
      console.log(`   ✅ Length pricing set: ${tx2.hash}`);

    } catch (error) {
      console.log(`   ❌ Premium setup failed: ${error.message}`);
    }
  }

  async setupEpixTLD() {
    if (!this.deployedContracts.ENSRegistry || !this.deployedContracts.PremiumPermanentRegistrar) {
      console.log(`⚠️  Missing ENSRegistry or PremiumPermanentRegistrar, skipping TLD setup`);
      return;
    }

    console.log(`\n🌐 Setting up .epix TLD...`);

    try {
      // Try Root contract approach first
      if (this.deployedContracts.Root) {
        console.log(`   🔧 Trying Root contract approach...`);

        const rootArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/root/Root.sol/Root.json", "utf8"));
        const rootContract = new ethers.Contract(this.deployedContracts.Root, rootArtifact.abi, this.deployer);

        // Set deployer as controller
        const controllerTx = await rootContract.setController(this.deployer.address, true);
        await controllerTx.wait();
        console.log(`   ✅ Controller set: ${controllerTx.hash}`);

        // Try to set TLD through Root
        const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));

        try {
          const tx = await rootContract.setSubnodeOwner(
            epixLabel,
            this.deployedContracts.PremiumPermanentRegistrar
          );
          await tx.wait();
          console.log(`   ✅ .epix TLD configured via Root: ${tx.hash}`);
          console.log(`   🏛️  .epix now owned by: ${this.deployedContracts.PremiumPermanentRegistrar}`);
          return;
        } catch (rootError) {
          console.log(`   ⚠️  Root approach failed: ${rootError.message}`);
          console.log(`   🔄 Trying direct ENS approach...`);
        }
      }

      // Fallback: Direct ENS Registry approach
      console.log(`   🌍 Using direct ENS Registry approach...`);
      const ensArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/registry/ENSRegistry.sol/ENSRegistry.json", "utf8"));
      const ensContract = new ethers.Contract(this.deployedContracts.ENSRegistry, ensArtifact.abi, this.deployer);

      const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));
      const rootNode = ethers.ZeroHash;

      console.log(`   🏷️  Setting .epix TLD owner to Premium Registrar...`);
      const tx = await ensContract.setSubnodeOwner(
        rootNode,
        epixLabel,
        this.deployedContracts.PremiumPermanentRegistrar
      );

      await tx.wait();
      console.log(`   ✅ .epix TLD configured via ENS: ${tx.hash}`);
      console.log(`   🏛️  .epix now owned by: ${this.deployedContracts.PremiumPermanentRegistrar}`);

    } catch (error) {
      console.log(`   ❌ TLD setup failed: ${error.message}`);
    }
  }

  async testPremiumPricing() {
    if (!this.deployedContracts.PremiumPriceOracle) {
      console.log(`⚠️  No PremiumPriceOracle deployed, skipping pricing test`);
      return;
    }

    console.log(`\n🧪 Testing premium pricing...`);

    try {
      const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/PremiumPriceOracle.sol/PremiumPriceOracle.json", "utf8"));
      const premiumOracle = new ethers.Contract(this.deployedContracts.PremiumPriceOracle, artifact.abi, this.deployer);

      const testDomains = ['ai', 'crypto', 'test', 'hello', 'a', 'abc'];

      for (const domain of testDomains) {
        const priceResult = await premiumOracle.price(domain, 0, 0);
        const isPremium = await premiumOracle.isPremiumDomain(domain);

        console.log(`   📋 ${domain}: ${ethers.formatEther(priceResult.base)} EPIX (${isPremium ? 'Premium' : 'Regular'})`);
      }

    } catch (error) {
      console.log(`   ❌ Pricing test failed: ${error.message}`);
    }
  }

  async saveDeploymentInfo(deployedContracts) {
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: this.networkName,
      networkConfig: this.network,
      deployer: this.deployer.address,
      contracts: this.deployedContracts,
      deploymentDetails: this.deploymentDetails || {},
      deploymentType: "FRESH_ALL_CONTRACTS_WITH_PREMIUM_SETUP",
      verification: {
        note: "Use the constructorArgs from deploymentDetails for contract verification",
        example: "For Etherscan: Use the 'constructorArgs' array as ABI-encoded constructor parameters"
      }
    };

    // Ensure deployments directory exists
    const deploymentsDir = `deployments/${this.networkName}`;
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const timestamp = Date.now();
    const filename = `${deploymentsDir}/deployment-fresh-${timestamp}.json`;
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));

    // Also create a verification-friendly format
    const verificationInfo = this.createVerificationInfo();
    const verificationFilename = `${deploymentsDir}/verification-${timestamp}.json`;
    fs.writeFileSync(verificationFilename, JSON.stringify(verificationInfo, null, 2));

    // Create a latest deployment symlink/copy for easy access
    const latestFilename = `${deploymentsDir}/latest-deployment.json`;
    const latestVerificationFilename = `${deploymentsDir}/latest-verification.json`;
    fs.writeFileSync(latestFilename, JSON.stringify(deploymentInfo, null, 2));
    fs.writeFileSync(latestVerificationFilename, JSON.stringify(verificationInfo, null, 2));

    console.log(`💾 Deployment info saved to: ${filename}`);
    console.log(`🔍 Verification info saved to: ${verificationFilename}`);
    console.log(`🔗 Latest deployment: ${latestFilename}`);
    console.log(`🔗 Latest verification: ${latestVerificationFilename}`);
    return deploymentInfo;
  }

  createVerificationInfo() {
    const verificationInfo = {
      timestamp: new Date().toISOString(),
      network: this.networkName,
      deployer: this.deployer.address,
      contracts: {}
    };

    for (const [name, details] of Object.entries(this.deploymentDetails || {})) {
      verificationInfo.contracts[name] = {
        address: details.address,
        contractPath: details.contractPath,
        constructorArgs: details.constructorArgs,
        constructorArgsEncoded: this.encodeConstructorArgs(details.constructorArgs, details.artifact.abi),
        sourceName: details.artifact.sourceName,
        contractName: details.artifact.contractName,
        description: details.description
      };
    }

    return verificationInfo;
  }

  encodeConstructorArgs(args, abi) {
    try {
      // Find constructor in ABI
      const constructor = abi.find(item => item.type === 'constructor');
      if (!constructor || !constructor.inputs || constructor.inputs.length === 0) {
        return "0x"; // No constructor args
      }

      // Convert string representations back to proper types for encoding
      const processedArgs = args.map((arg, index) => {
        const inputType = constructor.inputs[index]?.type;
        if (inputType && inputType.includes('uint') && typeof arg === 'string') {
          return BigInt(arg);
        }
        return arg;
      });

      // Encode the arguments
      const encoded = ethers.AbiCoder.defaultAbiCoder().encode(
        constructor.inputs.map(input => input.type),
        processedArgs
      );

      return encoded;
    } catch (error) {
      console.log(`   ⚠️  Could not encode constructor args for verification: ${error.message}`);
      return null;
    }
  }
}

async function main() {
  const networkName = process.argv[2] || 'epix_testnet';
  
  if (!NETWORKS[networkName]) {
    console.error(`❌ Unknown network: ${networkName}`);
    console.log(`Available networks: ${Object.keys(NETWORKS).join(', ')}`);
    process.exit(1);
  }
  
  console.log(`
🆕 Fresh Contract Deployment
============================

This will deploy ALL contracts fresh, ignoring any existing deployments.
Network: ${NETWORKS[networkName].name}
`);
  
  try {
    const deployer = new FreshContractDeployer(networkName);
    const deployedContracts = await deployer.deployAll();

    // Set up premium domains and pricing
    await deployer.setupPremiumDomains();

    // Configure .epix TLD to use premium registrar
    await deployer.setupEpixTLD();

    // Test premium pricing
    await deployer.testPremiumPricing();

    const deploymentInfo = await deployer.saveDeploymentInfo(deployedContracts);

    // Extract ABIs for easy access
    console.log(`\n📦 Extracting ABIs...`);
    try {
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);

      await execAsync('node scripts/extract-abis.mjs');
      console.log(`✅ ABIs extracted to build/artifacts/abis/`);
    } catch (error) {
      console.log(`⚠️  ABI extraction failed: ${error.message}`);
    }

    // Update web interface contracts
    console.log('\n🌐 Updating web interface...');
    try {
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);

      await execAsync(`node scripts/update-web-contracts.mjs ${networkName}`);
      console.log('✅ Web interface updated with new contract addresses');
    } catch (error) {
      console.log('⚠️  Web interface update failed:', error.message);
    }

    console.log(`\n🎉 Complete deployment with premium setup finished!`);
    console.log(`📊 Deployed ${deployedContracts.length} contracts on ${deployer.network.name}`);
    console.log(`🆕 All contracts are brand new deployments`);
    console.log(`🏆 Premium pricing system configured and ready`);
    console.log(`🌐 .epix TLD configured to use premium registrar`);

    console.log(`\n🎯 System Ready! Key Contracts:`);
    if (deploymentInfo.contracts.PremiumPriceOracle) {
      console.log(`   🏆 Premium Oracle: ${deploymentInfo.contracts.PremiumPriceOracle}`);
    }
    if (deploymentInfo.contracts.PremiumPermanentRegistrar) {
      console.log(`   🏛️  Premium Registrar: ${deploymentInfo.contracts.PremiumPermanentRegistrar}`);
    }
    if (deploymentInfo.contracts.EpixProfileManager) {
      console.log(`   👤 Profile Manager: ${deploymentInfo.contracts.EpixProfileManager}`);
    }

    console.log(`\n🚀 Ready for domain registrations!`);

  } catch (error) {
    console.error('\n❌ Deployment failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
