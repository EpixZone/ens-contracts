#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

console.log(`
🧪 TLD Setup Test Script
========================

This script tests the exact TLD setup transaction to identify the issue.
`);

async function testTLDSetup(networkName, rootAddress, registrarAddress) {
  console.log(`🌐 Testing TLD setup on ${networkName}...`);
  console.log(`🏛️  Root contract: ${rootAddress}`);
  console.log(`📝 Target registrar: ${registrarAddress}\n`);
  
  try {
    // Connect to network
    const networks = {
      epix_testnet: "https://evmrpc.testnet.epix.zone/",
      epix_mainnet: "https://evmrpc.epix.zone/"
    };
    
    const provider = new ethers.JsonRpcProvider(networks[networkName]);
    const deployer = new ethers.Wallet(process.env.DEPLOYER_KEY, provider);
    
    console.log(`👤 Deployer: ${deployer.address}`);
    const balance = await provider.getBalance(deployer.address);
    console.log(`💰 Balance: ${ethers.formatEther(balance)} EPIX\n`);
    
    // Load Root contract
    const rootArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/root/Root.sol/Root.json", "utf8"));
    const rootContract = new ethers.Contract(rootAddress, rootArtifact.abi, deployer);
    
    // Calculate epix label hash
    const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));
    console.log(`🏷️  EPIX label hash: ${epixLabel}`);
    
    // Test 1: Check if registrar address is a valid contract
    console.log(`🔍 Test 1: Validating target registrar...`);
    const registrarCode = await provider.getCode(registrarAddress);
    console.log(`   Has code: ${registrarCode !== '0x' ? '✅ YES' : '❌ NO'}`);
    
    if (registrarCode === '0x') {
      console.log(`   ❌ Target address is not a contract!`);
      return false;
    }
    
    // Test 2: Try to estimate gas for the transaction
    console.log(`\n⛽ Test 2: Gas estimation...`);
    try {
      const gasEstimate = await rootContract.setSubnodeOwner.estimateGas(epixLabel, registrarAddress);
      console.log(`   ✅ Gas estimate: ${gasEstimate.toString()}`);
    } catch (gasError) {
      console.log(`   ❌ Gas estimation failed: ${gasError.message}`);
      
      // Try to get more details about the revert
      console.log(`\n🔍 Investigating revert reason...`);
      try {
        // Try a static call to see what happens
        await rootContract.setSubnodeOwner.staticCall(epixLabel, registrarAddress);
        console.log(`   ✅ Static call succeeded - gas estimation issue`);
      } catch (staticError) {
        console.log(`   ❌ Static call failed: ${staticError.message}`);
        
        // Check specific conditions
        console.log(`\n🔍 Checking specific conditions...`);
        
        // Check if label is locked (again)
        const isLocked = await rootContract.locked(epixLabel);
        console.log(`   Label locked: ${isLocked ? '❌ YES' : '✅ NO'}`);
        
        // Check controller status
        const isController = await rootContract.controllers(deployer.address);
        console.log(`   Is controller: ${isController ? '✅ YES' : '❌ NO'}`);
        
        // Check if the registrar address is zero
        console.log(`   Target is zero address: ${registrarAddress === ethers.ZeroAddress ? '❌ YES' : '✅ NO'}`);
        
        return false;
      }
    }
    
    // Test 3: Try the actual transaction with a low gas limit to see what happens
    console.log(`\n🚀 Test 3: Attempting actual transaction...`);
    try {
      const tx = await rootContract.setSubnodeOwner(epixLabel, registrarAddress, {
        gasLimit: 100000 // Conservative gas limit
      });
      
      console.log(`   📤 Transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();
      console.log(`   ✅ Transaction confirmed in block ${receipt.blockNumber}`);
      console.log(`   ⛽ Gas used: ${receipt.gasUsed.toString()}`);
      
      return true;
      
    } catch (txError) {
      console.log(`   ❌ Transaction failed: ${txError.message}`);
      
      // Check if it's a gas issue
      if (txError.message.includes('gas')) {
        console.log(`   💡 Try increasing gas limit`);
      }
      
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Test failed: ${error.message}`);
    return false;
  }
}

async function testAlternativeApproach(networkName, rootAddress, registrarAddress) {
  console.log(`\n🔄 Testing alternative approach...`);
  
  try {
    const networks = {
      epix_testnet: "https://evmrpc.testnet.epix.zone/",
      epix_mainnet: "https://evmrpc.epix.zone/"
    };
    
    const provider = new ethers.JsonRpcProvider(networks[networkName]);
    const deployer = new ethers.Wallet(process.env.DEPLOYER_KEY, provider);
    
    // Try setting the TLD directly through ENS registry
    console.log(`🌍 Trying direct ENS registry approach...`);
    
    const rootArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/root/Root.sol/Root.json", "utf8"));
    const rootContract = new ethers.Contract(rootAddress, rootArtifact.abi, deployer);
    
    const ensAddress = await rootContract.ens();
    const ensArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/registry/ENSRegistry.sol/ENSRegistry.json", "utf8"));
    const ensContract = new ethers.Contract(ensAddress, ensArtifact.abi, deployer);
    
    const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));
    const rootNode = ethers.ZeroHash;
    
    console.log(`   📝 Setting subnode directly in ENS...`);
    const tx = await ensContract.setSubnodeOwner(rootNode, epixLabel, registrarAddress);
    await tx.wait();
    
    console.log(`   ✅ Direct ENS approach succeeded: ${tx.hash}`);
    return true;
    
  } catch (error) {
    console.log(`   ❌ Alternative approach failed: ${error.message}`);
    return false;
  }
}

async function main() {
  const networkName = process.argv[2] || 'epix_testnet';
  const rootAddress = process.argv[3];
  const registrarAddress = process.argv[4];
  
  if (!rootAddress || !registrarAddress) {
    console.log(`❌ Usage: node test-tld-setup.mjs <network> <root_address> <registrar_address>`);
    console.log(`Example: node test-tld-setup.mjs epix_testnet 0xF1136... 0x98d68...`);
    process.exit(1);
  }
  
  try {
    const success = await testTLDSetup(networkName, rootAddress, registrarAddress);
    
    if (!success) {
      console.log(`\n🔄 Primary approach failed, trying alternative...`);
      const altSuccess = await testAlternativeApproach(networkName, rootAddress, registrarAddress);
      
      if (altSuccess) {
        console.log(`\n🎉 Alternative approach worked! TLD setup complete.`);
      } else {
        console.log(`\n❌ Both approaches failed. Manual investigation needed.`);
      }
    } else {
      console.log(`\n🎉 TLD setup successful!`);
    }
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
