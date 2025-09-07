#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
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
    contracts: {} // Start fresh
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

// Essential contracts for premium pricing system
const DEPLOYMENT_PLAN = [
  // Core ENS Infrastructure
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
  
  // Price Oracles
  {
    name: "SimpleFixedPriceOracle",
    path: "contracts/permanent/SimpleFixedPriceOracle.sol:SimpleFixedPriceOracle",
    args: [ethers.parseEther("10000")], // 10,000 EPIX base price
    description: "Simple fixed price oracle"
  },
  {
    name: "PremiumPriceOracle",
    path: "contracts/permanent/PremiumPriceOracle.sol:PremiumPriceOracle",
    args: [ethers.parseEther("10000"), ethers.parseEther("100000")], // Base: 10k, Premium: 100k EPIX
    description: "Premium price oracle with length-based and custom premium pricing"
  },
  
  // Permanent System with Simple Oracle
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

class PremiumSystemDeployer {
  constructor(networkName) {
    this.networkName = networkName;
    this.network = NETWORKS[networkName];
    this.deployedContracts = { ...this.network.contracts };
    this.provider = new ethers.JsonRpcProvider(this.network.rpcUrl);
    
    // Add special constants
    this.deployedContracts.EPIX_BASE_NODE = ethers.namehash('epix');
    
    const privateKey = process.env.DEPLOYER_KEY;
    if (!privateKey) {
      throw new Error("DEPLOYER_KEY environment variable not set");
    }
    
    this.deployer = new ethers.Wallet(privateKey, this.provider);
  }

  async init() {
    console.log(`🚀 Initializing Premium System deployment on ${this.network.name}...`);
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
        constructorArgs: resolvedArgs,
        originalArgs: args,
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
    
    console.log(`🎯 Starting Premium System deployment...\n`);
    
    for (const contractConfig of DEPLOYMENT_PLAN) {
      const result = await this.deployContract(contractConfig);
      deployedContracts.push(result);
    }
    
    return deployedContracts;
  }

  async saveDeploymentInfo(deployedContracts) {
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: this.networkName,
      networkConfig: this.network,
      deployer: this.deployer.address,
      contracts: this.deployedContracts,
      deploymentDetails: this.deploymentDetails || {},
      deploymentType: "PREMIUM_PRICING_SYSTEM",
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
    const filename = `${deploymentsDir}/deployment-premium-${timestamp}.json`;
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));

    // Create a latest deployment symlink/copy for easy access
    const latestFilename = `${deploymentsDir}/latest-premium.json`;
    fs.writeFileSync(latestFilename, JSON.stringify(deploymentInfo, null, 2));

    console.log(`💾 Deployment info saved to: ${filename}`);
    console.log(`🔗 Latest premium deployment: ${latestFilename}`);
    return deploymentInfo;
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
🏆 Premium Pricing System Deployment
====================================

This deploys the essential ENS infrastructure plus premium pricing system.
Network: ${NETWORKS[networkName].name}
`);
  
  try {
    const deployer = new PremiumSystemDeployer(networkName);
    const deployedContracts = await deployer.deployAll();
    const deploymentInfo = await deployer.saveDeploymentInfo(deployedContracts);
    
    console.log(`\n🎉 Premium system deployment completed successfully!`);
    console.log(`📊 Deployed ${deployedContracts.length} contracts on ${deployer.network.name}`);
    
    console.log(`\n🏆 Premium Pricing Features:`);
    console.log(`   💰 Simple Oracle: ${deploymentInfo.contracts.SimpleFixedPriceOracle}`);
    console.log(`   🏆 Premium Oracle: ${deploymentInfo.contracts.PremiumPriceOracle}`);
    console.log(`   🏛️  Simple Registrar: ${deploymentInfo.contracts.PermanentRegistrar}`);
    console.log(`   🏛️  Premium Registrar: ${deploymentInfo.contracts.PremiumPermanentRegistrar}`);
    
    console.log(`\n🎯 Next Steps:`);
    console.log(`   1. Set up premium domains: node manage-premium-domains.mjs setup ${networkName} ${deploymentInfo.contracts.PremiumPriceOracle}`);
    console.log(`   2. Test pricing: node manage-premium-domains.mjs check ${networkName} ${deploymentInfo.contracts.PremiumPriceOracle}`);
    console.log(`   3. Configure .epix TLD to use premium registrar`);
    
  } catch (error) {
    console.error('\n❌ Deployment failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
