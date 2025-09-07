#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

console.log(`
🔍 TLD Setup Diagnostic Script
==============================

This script diagnoses why the .epix TLD setup is failing.
`);

async function diagnoseTLDIssue(networkName, rootAddress) {
  console.log(`🌐 Diagnosing TLD issue on ${networkName}...`);
  console.log(`🏛️  Root contract: ${rootAddress}\n`);
  
  try {
    // Connect to network
    const networks = {
      epix_testnet: "https://evmrpc.testnet.epix.zone/",
      epix_mainnet: "https://evmrpc.epix.zone/"
    };
    
    const provider = new ethers.JsonRpcProvider(networks[networkName]);
    const deployer = new ethers.Wallet(process.env.DEPLOYER_KEY, provider);
    
    // Load Root contract
    const rootArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/root/Root.sol/Root.json", "utf8"));
    const rootContract = new ethers.Contract(rootAddress, rootArtifact.abi, deployer);
    
    // Calculate epix label hash
    const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));
    console.log(`🏷️  EPIX label hash: ${epixLabel}`);
    
    // Check if epix label is locked
    console.log(`🔒 Checking if 'epix' label is locked...`);
    const isLocked = await rootContract.locked(epixLabel);
    console.log(`   Result: ${isLocked ? '🔒 LOCKED' : '🔓 UNLOCKED'}`);
    
    if (isLocked) {
      console.log(`   ❌ This is why TLD setup is failing!`);
    }
    
    // Check contract owner
    console.log(`\n👤 Checking Root contract ownership...`);
    const owner = await rootContract.owner();
    console.log(`   Owner: ${owner}`);
    console.log(`   Deployer: ${deployer.address}`);
    console.log(`   Is deployer owner? ${owner.toLowerCase() === deployer.address.toLowerCase() ? '✅ YES' : '❌ NO'}`);
    
    // Check if deployer is controller
    console.log(`\n🎛️  Checking controller status...`);
    const isController = await rootContract.controllers(deployer.address);
    console.log(`   Is deployer controller? ${isController ? '✅ YES' : '❌ NO'}`);
    
    // Check current owner of epix TLD in ENS
    console.log(`\n🌍 Checking current .epix TLD owner in ENS...`);
    const ensAddress = await rootContract.ens();
    console.log(`   ENS Registry: ${ensAddress}`);
    
    const ensArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/registry/ENSRegistry.sol/ENSRegistry.json", "utf8"));
    const ensContract = new ethers.Contract(ensAddress, ensArtifact.abi, provider);
    
    const epixNode = ethers.namehash('epix');
    const currentOwner = await ensContract.owner(epixNode);
    console.log(`   Current .epix owner: ${currentOwner}`);
    console.log(`   Is zero address? ${currentOwner === ethers.ZeroAddress ? '✅ YES (available)' : '❌ NO (already owned)'}`);
    
    // Provide solutions
    console.log(`\n💡 Solutions:`);
    
    if (isLocked) {
      if (owner.toLowerCase() === deployer.address.toLowerCase()) {
        console.log(`   1. ✅ You can unlock the 'epix' label as the owner`);
        console.log(`      Command: rootContract.unlock('${epixLabel}')`);
        console.log(`      Note: There's no unlock function in this contract!`);
        console.log(`   2. 🔄 Deploy a new Root contract without the lock`);
      } else {
        console.log(`   1. ❌ Cannot unlock - you're not the owner`);
        console.log(`   2. 🔄 Deploy a new Root contract`);
        console.log(`   3. 🤝 Contact the owner to unlock or transfer ownership`);
      }
    } else {
      console.log(`   1. ✅ Label is not locked - issue might be elsewhere`);
      console.log(`   2. 🔍 Check if you have controller permissions`);
      console.log(`   3. 🔍 Check if the target registrar address is valid`);
    }
    
    return {
      isLocked,
      isOwner: owner.toLowerCase() === deployer.address.toLowerCase(),
      isController,
      currentOwner,
      epixLabel
    };
    
  } catch (error) {
    console.error(`❌ Diagnostic failed: ${error.message}`);
    throw error;
  }
}

async function attemptUnlock(networkName, rootAddress, epixLabel) {
  console.log(`\n🔓 Attempting to unlock 'epix' label...`);
  
  try {
    const networks = {
      epix_testnet: "https://evmrpc.testnet.epix.zone/",
      epix_mainnet: "https://evmrpc.epix.zone/"
    };
    
    const provider = new ethers.JsonRpcProvider(networks[networkName]);
    const deployer = new ethers.Wallet(process.env.DEPLOYER_KEY, provider);
    
    const rootArtifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/root/Root.sol/Root.json", "utf8"));
    const rootContract = new ethers.Contract(rootAddress, rootArtifact.abi, deployer);
    
    // Check if there's an unlock function
    const hasUnlock = rootContract.interface.fragments.some(f => f.name === 'unlock');
    
    if (!hasUnlock) {
      console.log(`   ❌ No unlock function found in Root contract`);
      console.log(`   💡 This Root contract doesn't support unlocking once locked`);
      return false;
    }
    
    // Try to unlock
    const tx = await rootContract.unlock(epixLabel);
    await tx.wait();
    console.log(`   ✅ Successfully unlocked: ${tx.hash}`);
    return true;
    
  } catch (error) {
    console.log(`   ❌ Unlock failed: ${error.message}`);
    return false;
  }
}

async function main() {
  const networkName = process.argv[2] || 'epix_testnet';
  const rootAddress = process.argv[3];
  
  if (!rootAddress) {
    console.log(`❌ Usage: node diagnose-tld-issue.mjs <network> <root_address>`);
    console.log(`Example: node diagnose-tld-issue.mjs epix_testnet 0xF1136C3f99213161eA3e809e7f2bD03e8E598653`);
    process.exit(1);
  }
  
  try {
    const diagnosis = await diagnoseTLDIssue(networkName, rootAddress);
    
    if (diagnosis.isLocked && diagnosis.isOwner) {
      const unlocked = await attemptUnlock(networkName, rootAddress, diagnosis.epixLabel);
      
      if (unlocked) {
        console.log(`\n🎉 Label unlocked! You can now retry TLD setup.`);
      } else {
        console.log(`\n⚠️  Could not unlock. Consider deploying a new Root contract.`);
      }
    }
    
    console.log(`\n📋 Diagnosis Summary:`);
    console.log(`   🔒 Locked: ${diagnosis.isLocked ? 'YES' : 'NO'}`);
    console.log(`   👤 Is Owner: ${diagnosis.isOwner ? 'YES' : 'NO'}`);
    console.log(`   🎛️  Is Controller: ${diagnosis.isController ? 'YES' : 'NO'}`);
    console.log(`   🌍 Current Owner: ${diagnosis.currentOwner}`);
    
  } catch (error) {
    console.error('\n❌ Diagnosis failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
