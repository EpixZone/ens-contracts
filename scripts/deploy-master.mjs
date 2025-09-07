#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

console.log(`
🏗️  ENS Contracts Master Deployment Script
==========================================

This script deploys 100% of ENS contracts via Hardhat-compatible deployment
for both Epix Mainnet and Epix Testnet networks.

Features:
✅ Complete ENS infrastructure deployment
✅ Epix-specific permanent domain system  
✅ Network-aware configuration
✅ Dependency management
✅ Deployment verification
✅ Configuration file generation

`);

// Network selection
const networkArg = process.argv[2];
const availableNetworks = ['epix_testnet', 'epix_mainnet', 'both'];

if (!networkArg || !availableNetworks.includes(networkArg)) {
  console.log(`❌ Please specify a network:`);
  console.log(`   node deploy-master.mjs epix_testnet   # Deploy to Epix Testnet`);
  console.log(`   node deploy-master.mjs epix_mainnet   # Deploy to Epix Mainnet`);
  console.log(`   node deploy-master.mjs both           # Deploy to both networks`);
  process.exit(1);
}

async function deployToNetwork(networkName) {
  console.log(`\n🚀 Starting deployment to ${networkName}...`);
  console.log(`${'='.repeat(60)}`);
  
  try {
    // Import and run the deployment
    const { ContractDeployer } = await import('./deploy-all-contracts.mjs');
    const deployer = new ContractDeployer(networkName);
    const deployedContracts = await deployer.deployAll();
    const deploymentInfo = await deployer.saveDeploymentInfo(deployedContracts);
    
    console.log(`\n✅ ${networkName} deployment completed successfully!`);
    console.log(`📊 Deployed ${deployedContracts.length} contracts`);
    console.log(`💾 Deployment info saved`);
    
    return deploymentInfo;
    
  } catch (error) {
    console.error(`\n❌ ${networkName} deployment failed:`, error.message);
    throw error;
  }
}

async function setupEpixTLD(networkName, deploymentInfo) {
  console.log(`\n🌐 Setting up .epix TLD on ${networkName}...`);
  
  try {
    const network = deploymentInfo.networkConfig;
    const provider = new ethers.JsonRpcProvider(network.rpcUrl);
    const deployer = new ethers.Wallet(process.env.DEPLOYER_KEY, provider);
    
    // Get Root contract (existing on testnet, deployed on mainnet)
    const rootAddress = network.contracts.Root || deploymentInfo.contracts.Root;
    if (!rootAddress) {
      console.log(`⚠️  No Root contract found for ${networkName}, skipping TLD setup`);
      return;
    }
    
    // Connect to Root contract
    const rootArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/root/Root.sol/Root.json", "utf8"));
    const rootContract = new ethers.Contract(rootAddress, rootArtifact.abi, deployer);
    
    // Set .epix TLD owner to PermanentRegistrar
    const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));
    const rootNode = ethers.ZeroHash;
    const permanentRegistrarAddress = deploymentInfo.contracts.PermanentRegistrar;
    
    console.log(`   🏷️  Setting .epix TLD owner to: ${permanentRegistrarAddress}`);
    
    const tx = await rootContract.setSubnodeOwner(
      rootNode,
      epixLabel, 
      permanentRegistrarAddress
    );
    
    console.log(`   📤 Transaction: ${tx.hash}`);
    await tx.wait();
    console.log(`   ✅ .epix TLD setup complete!`);
    
  } catch (error) {
    console.log(`   ⚠️  TLD setup failed: ${error.message}`);
  }
}

async function generateWebConfig(deploymentInfo) {
  const webConfig = {
    network: deploymentInfo.network,
    chainId: deploymentInfo.networkConfig.chainId,
    rpcUrl: deploymentInfo.networkConfig.rpcUrl,
    explorer: deploymentInfo.networkConfig.explorer,
    contracts: deploymentInfo.contracts,
    features: {
      permanentDomains: true,
      profileManagement: true,
      reverseDNS: true,
      domainPrice: "10000 EPIX"
    },
    endpoints: {
      registration: `/register`,
      profile: `/profile`,
      reverse: `/reverse`
    }
  };
  
  const filename = `web-config-${deploymentInfo.network}.json`;
  fs.writeFileSync(filename, JSON.stringify(webConfig, null, 2));
  console.log(`   📄 Web config saved to: ${filename}`);
  
  return webConfig;
}

async function main() {
  const deploymentResults = [];
  
  try {
    if (networkArg === 'both') {
      // Deploy to both networks
      for (const network of ['epix_testnet', 'epix_mainnet']) {
        const result = await deployToNetwork(network);
        await setupEpixTLD(network, result);
        await generateWebConfig(result);
        deploymentResults.push(result);
      }
    } else {
      // Deploy to single network
      const result = await deployToNetwork(networkArg);
      await setupEpixTLD(networkArg, result);
      await generateWebConfig(result);
      deploymentResults.push(result);
    }
    
    // Final summary
    console.log(`\n🎉 Master Deployment Complete!`);
    console.log(`${'='.repeat(60)}`);
    
    for (const result of deploymentResults) {
      console.log(`\n📋 ${result.networkConfig.name}:`);
      console.log(`   🌐 Chain ID: ${result.networkConfig.chainId}`);
      console.log(`   🔗 Explorer: ${result.networkConfig.explorer}`);
      console.log(`   📊 Contracts deployed: ${Object.keys(result.contracts).length}`);
      
      console.log(`\n   📦 Key Contracts:`);
      if (result.contracts.SimpleFixedPriceOracle) {
        console.log(`      💰 Price Oracle: ${result.contracts.SimpleFixedPriceOracle}`);
      }
      if (result.contracts.PermanentRegistrar) {
        console.log(`      🏛️  Registrar: ${result.contracts.PermanentRegistrar}`);
      }
      if (result.contracts.EpixProfileManager) {
        console.log(`      👤 Profile Manager: ${result.contracts.EpixProfileManager}`);
      }
      if (result.contracts.EpixReverseRegistrar) {
        console.log(`      🔄 Reverse Registrar: ${result.contracts.EpixReverseRegistrar}`);
      }
    }
    
    console.log(`\n🎯 Next Steps:`);
    console.log(`   1. Verify contracts on block explorers`);
    console.log(`   2. Test domain registration functionality`);
    console.log(`   3. Configure frontend applications`);
    console.log(`   4. Set up monitoring and alerts`);
    
  } catch (error) {
    console.error('\n💥 Master deployment failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
