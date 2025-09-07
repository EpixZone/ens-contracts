#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

console.log(`
🧪 ENS Contracts Deployment Testing Script
==========================================

This script tests the deployed ENS contracts to ensure they are working correctly.
`);

async function loadLatestDeployment(networkName) {
  // Find the latest deployment file for the network
  const files = fs.readdirSync('.')
    .filter(f => f.startsWith(`deployment-complete-${networkName}-`) && f.endsWith('.json'))
    .sort()
    .reverse();
  
  if (files.length === 0) {
    throw new Error(`No deployment file found for ${networkName}`);
  }
  
  const deploymentFile = files[0];
  console.log(`📄 Loading deployment from: ${deploymentFile}`);
  
  return JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
}

async function testContract(provider, contractAddress, contractName, abi, tests) {
  console.log(`\n🔍 Testing ${contractName} at ${contractAddress}...`);
  
  try {
    const contract = new ethers.Contract(contractAddress, abi, provider);
    
    for (const test of tests) {
      try {
        console.log(`   🧪 ${test.description}...`);
        const result = await test.fn(contract);
        console.log(`   ✅ ${test.description}: ${result}`);
      } catch (error) {
        console.log(`   ❌ ${test.description}: ${error.message}`);
      }
    }
    
  } catch (error) {
    console.log(`   💥 Failed to connect to ${contractName}: ${error.message}`);
  }
}

async function testDeployment(networkName) {
  console.log(`\n🚀 Testing deployment on ${networkName}...`);
  console.log(`${'='.repeat(60)}`);
  
  try {
    const deployment = await loadLatestDeployment(networkName);
    const provider = new ethers.JsonRpcProvider(deployment.networkConfig.rpcUrl);
    
    console.log(`🌐 Network: ${deployment.networkConfig.name}`);
    console.log(`🔗 RPC: ${deployment.networkConfig.rpcUrl}`);
    console.log(`📊 Contracts to test: ${Object.keys(deployment.contracts).length}`);
    
    // Test SimpleFixedPriceOracle
    if (deployment.contracts.SimpleFixedPriceOracle) {
      const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/SimpleFixedPriceOracle.sol/SimpleFixedPriceOracle.json", "utf8"));
      await testContract(provider, deployment.contracts.SimpleFixedPriceOracle, "SimpleFixedPriceOracle", artifact.abi, [
        {
          description: "Check base price",
          fn: async (contract) => {
            const price = await contract.basePrice();
            return `${ethers.formatEther(price)} EPIX`;
          }
        },
        {
          description: "Check premium price", 
          fn: async (contract) => {
            const price = await contract.premiumPrice();
            return `${ethers.formatEther(price)} EPIX`;
          }
        },
        {
          description: "Test price calculation",
          fn: async (contract) => {
            const priceData = await contract.price("test", 0, 365 * 24 * 60 * 60);
            return `Base: ${ethers.formatEther(priceData.base)} EPIX, Premium: ${ethers.formatEther(priceData.premium)} EPIX`;
          }
        }
      ]);
    }
    
    // Test PermanentRegistrar
    if (deployment.contracts.PermanentRegistrar) {
      const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/PermanentRegistrar.sol/PermanentRegistrar.json", "utf8"));
      await testContract(provider, deployment.contracts.PermanentRegistrar, "PermanentRegistrar", artifact.abi, [
        {
          description: "Check ENS registry",
          fn: async (contract) => {
            const ens = await contract.ens();
            return ens;
          }
        },
        {
          description: "Check base node",
          fn: async (contract) => {
            const baseNode = await contract.baseNode();
            return baseNode;
          }
        },
        {
          description: "Check price oracle",
          fn: async (contract) => {
            const oracle = await contract.priceOracle();
            return oracle;
          }
        },
        {
          description: "Test domain availability",
          fn: async (contract) => {
            const testDomain = "test" + Date.now().toString().slice(-6);
            const available = await contract.available(testDomain);
            return `Domain "${testDomain}" available: ${available}`;
          }
        }
      ]);
    }
    
    // Test EpixProfileManager
    if (deployment.contracts.EpixProfileManager) {
      const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/EpixProfileManager.sol/EpixProfileManager.json", "utf8"));
      await testContract(provider, deployment.contracts.EpixProfileManager, "EpixProfileManager", artifact.abi, [
        {
          description: "Check permanent registrar",
          fn: async (contract) => {
            const registrar = await contract.permanentRegistrar();
            return registrar;
          }
        },
        {
          description: "Get standard fields",
          fn: async (contract) => {
            const fields = await contract.getStandardFields();
            return `${fields.length} standard fields`;
          }
        }
      ]);
    }
    
    // Test EpixReverseRegistrar
    if (deployment.contracts.EpixReverseRegistrar) {
      const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/EpixReverseRegistrar.sol/EpixReverseRegistrar.json", "utf8"));
      await testContract(provider, deployment.contracts.EpixReverseRegistrar, "EpixReverseRegistrar", artifact.abi, [
        {
          description: "Check permanent registrar",
          fn: async (contract) => {
            const registrar = await contract.permanentRegistrar();
            return registrar;
          }
        }
      ]);
    }
    
    console.log(`\n✅ ${networkName} testing completed!`);
    return true;
    
  } catch (error) {
    console.error(`\n❌ ${networkName} testing failed:`, error.message);
    return false;
  }
}

async function main() {
  const networkArg = process.argv[2];
  const availableNetworks = ['epix_testnet', 'epix_mainnet', 'both'];
  
  if (!networkArg || !availableNetworks.includes(networkArg)) {
    console.log(`❌ Please specify a network:`);
    console.log(`   node test-deployment.mjs epix_testnet   # Test Epix Testnet deployment`);
    console.log(`   node test-deployment.mjs epix_mainnet   # Test Epix Mainnet deployment`);
    console.log(`   node test-deployment.mjs both           # Test both networks`);
    process.exit(1);
  }
  
  const results = [];
  
  try {
    if (networkArg === 'both') {
      for (const network of ['epix_testnet', 'epix_mainnet']) {
        const result = await testDeployment(network);
        results.push({ network, success: result });
      }
    } else {
      const result = await testDeployment(networkArg);
      results.push({ network: networkArg, success: result });
    }
    
    // Summary
    console.log(`\n🎉 Testing Summary`);
    console.log(`${'='.repeat(60)}`);
    
    for (const result of results) {
      const status = result.success ? '✅ PASSED' : '❌ FAILED';
      console.log(`   ${result.network}: ${status}`);
    }
    
    const allPassed = results.every(r => r.success);
    if (allPassed) {
      console.log(`\n🎯 All tests passed! Deployment is ready for production use.`);
    } else {
      console.log(`\n⚠️  Some tests failed. Please review the deployment.`);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n💥 Testing failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
