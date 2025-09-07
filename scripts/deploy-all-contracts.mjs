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
    // Deploy fresh contracts (no existing contracts)
    contracts: {}
  },
  epix_mainnet: {
    name: "Epix Mainnet", 
    chainId: 1916,
    rpcUrl: "https://evmrpc.epix.zone/",
    currency: "EPIX",
    explorer: "https://scan.epix.zone/",
    // Will deploy all contracts including core infrastructure
    contracts: {}
  }
};

// Contract deployment order and configuration
const DEPLOYMENT_PLAN = [
  // Core ENS Infrastructure (only for mainnet, testnet already has these)
  {
    name: "ENSRegistry",
    path: "contracts/registry/ENSRegistry.sol:ENSRegistry",
    args: [],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Core ENS Registry contract"
  },
  {
    name: "PublicResolver", 
    path: "contracts/resolvers/PublicResolver.sol:PublicResolver",
    args: ["ENSRegistry", "NameWrapper", "ETHRegistrarController", "ReverseRegistrar"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Public resolver for ENS names"
  },
  {
    name: "Root",
    path: "contracts/root/Root.sol:Root",
    args: ["ENSRegistry"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Root contract for TLD management"
  },
  
  // Standard ENS Components (deploy on mainnet, optional on testnet)
  {
    name: "ReverseRegistrar",
    path: "contracts/reverseRegistrar/ReverseRegistrar.sol:ReverseRegistrar",
    args: ["ENSRegistry"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Standard reverse registrar for addr.reverse"
  },
  {
    name: "DefaultReverseRegistrar",
    path: "contracts/reverseRegistrar/DefaultReverseRegistrar.sol:DefaultReverseRegistrar",
    args: ["ENSRegistry"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Default reverse registrar"
  },
  {
    name: "DefaultReverseResolver",
    path: "contracts/reverseResolver/DefaultReverseResolver.sol:DefaultReverseResolver",
    args: ["ENSRegistry"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Default reverse resolver"
  },
  {
    name: "StaticMetadataService",
    path: "contracts/wrapper/StaticMetadataService.sol:StaticMetadataService",
    args: ["METADATA_URI"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Metadata service for name wrapper"
  },
  {
    name: "NameWrapper",
    path: "contracts/wrapper/NameWrapper.sol:NameWrapper",
    args: ["ENSRegistry", "BaseRegistrarImplementation", "StaticMetadataService"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Name wrapper for ENS names"
  },
  {
    name: "UniversalResolver",
    path: "contracts/universalResolver/UniversalResolver.sol:UniversalResolver",
    args: ["ENSRegistry", "UNIVERSAL_RESOLVER_URLS"],
    deployOnTestnet: true,  // Changed to deploy on testnet
    deployOnMainnet: true,
    description: "Universal resolver for ENS"
  },

  // Permanent System (deploy on both networks)
  {
    name: "SimpleFixedPriceOracle",
    path: "contracts/permanent/SimpleFixedPriceOracle.sol:SimpleFixedPriceOracle",
    args: [ethers.parseEther("10000")], // 10,000 EPIX
    deployOnTestnet: true,
    deployOnMainnet: true,
    description: "Fixed price oracle for permanent domains"
  },
  {
    name: "PremiumPriceOracle",
    path: "contracts/permanent/PremiumPriceOracle.sol:PremiumPriceOracle",
    args: [ethers.parseEther("10000"), ethers.parseEther("100000")], // Base: 10k EPIX, Premium: 100k EPIX
    deployOnTestnet: true,
    deployOnMainnet: true,
    description: "Premium price oracle with length-based and custom premium pricing"
  },
  {
    name: "PermanentRegistrar",
    path: "contracts/permanent/PermanentRegistrar.sol:PermanentRegistrar",
    args: ["ENSRegistry", "EPIX_BASE_NODE", "SimpleFixedPriceOracle"],
    deployOnTestnet: true,
    deployOnMainnet: true,
    description: "Permanent domain registrar for .epix TLD"
  },
  {
    name: "EpixProfileManager",
    path: "contracts/permanent/EpixProfileManager.sol:EpixProfileManager",
    args: ["PermanentRegistrar"],
    deployOnTestnet: true,
    deployOnMainnet: true,
    description: "Profile management for .epix domains"
  },
  {
    name: "EpixReverseRegistrar",
    path: "contracts/permanent/EpixReverseRegistrar.sol:EpixReverseRegistrar",
    args: ["PermanentRegistrar"],
    deployOnTestnet: true,
    deployOnMainnet: true,
    description: "Reverse DNS for .epix domains"
  }
];

class ContractDeployer {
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

    const privateKey = process.env.DEPLOYER_KEY;
    if (!privateKey) {
      throw new Error("DEPLOYER_KEY environment variable not set");
    }

    this.deployer = new ethers.Wallet(privateKey, this.provider);
  }

  async init() {
    console.log(`🚀 Initializing deployment on ${this.network.name}...`);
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
    
    const isTestnet = this.networkName === 'epix_testnet';
    const deployedContracts = [];
    
    console.log(`🎯 Starting deployment of ${isTestnet ? 'permanent system' : 'complete ENS infrastructure'}...\n`);
    
    for (const contractConfig of DEPLOYMENT_PLAN) {
      const shouldDeploy = isTestnet ? contractConfig.deployOnTestnet : contractConfig.deployOnMainnet;
      
      if (shouldDeploy) {
        const result = await this.deployContract(contractConfig);
        deployedContracts.push(result);
      } else {
        console.log(`⏭️  Skipping ${contractConfig.name} (using existing contract)\n`);
      }
    }
    
    return deployedContracts;
  }

  async saveDeploymentInfo(deployedContracts) {
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: this.networkName,
      networkConfig: this.network,
      deployer: this.deployer.address,
      contracts: this.deployedContracts
    };

    // Ensure deployments directory exists
    const deploymentsDir = `deployments/${this.networkName}`;
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const timestamp = Date.now();
    const filename = `${deploymentsDir}/deployment-complete-${timestamp}.json`;
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));

    // Create a latest deployment symlink/copy for easy access
    const latestFilename = `${deploymentsDir}/latest-complete.json`;
    fs.writeFileSync(latestFilename, JSON.stringify(deploymentInfo, null, 2));

    console.log(`💾 Deployment info saved to: ${filename}`);
    console.log(`🔗 Latest complete deployment: ${latestFilename}`);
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
  
  try {
    const deployer = new ContractDeployer(networkName);
    const deployedContracts = await deployer.deployAll();
    const deploymentInfo = await deployer.saveDeploymentInfo(deployedContracts);
    
    console.log(`\n🎉 Deployment completed successfully!`);
    console.log(`📊 Deployed ${deployedContracts.length} contracts on ${deployer.network.name}`);
    
  } catch (error) {
    console.error('\n❌ Deployment failed:', error.message);
    process.exit(1);
  }
}

// Export for use by other scripts
export { ContractDeployer };

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
