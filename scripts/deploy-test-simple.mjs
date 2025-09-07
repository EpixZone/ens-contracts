#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function main() {
  console.log("🚀 Testing Simple Deployment on Epix Testnet...\n");

  // Connect to Epix testnet
  const provider = new ethers.JsonRpcProvider("https://evmrpc.testnet.epix.zone/");
  const privateKey = process.env.DEPLOYER_KEY;
  
  if (!privateKey) {
    console.error("❌ DEPLOYER_KEY environment variable not set");
    process.exit(1);
  }
  
  const deployer = new ethers.Wallet(privateKey, provider);
  console.log(`📝 Deploying with account: ${deployer.address}`);
  
  try {
    const balance = await provider.getBalance(deployer.address);
    console.log(`💰 Account balance: ${ethers.formatEther(balance)} EPIX\n`);
    
    if (balance === 0n) {
      console.error("❌ Deployer account has no EPIX balance");
      process.exit(1);
    }
    
    // Test: Deploy SimpleFixedPriceOracle
    console.log("1️⃣ Testing SimpleFixedPriceOracle deployment...");
    
    // Read the contract artifact
    const artifactPath = "build/build/build/artifacts/contracts/permanent/SimpleFixedPriceOracle.sol/SimpleFixedPriceOracle.json";
    if (!fs.existsSync(artifactPath)) {
      console.error(`❌ Contract artifact not found: ${artifactPath}`);
      console.log("💡 Run 'npx hardhat compile' first");
      process.exit(1);
    }
    
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const contractFactory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, deployer);
    
    // Deploy with 10,000 EPIX price
    const price = ethers.parseEther("10000");
    console.log(`   💰 Setting price to: ${ethers.formatEther(price)} EPIX`);
    
    const contract = await contractFactory.deploy(price);
    await contract.waitForDeployment();
    
    const address = await contract.getAddress();
    console.log(`   ✅ Deployed to: ${address}`);
    
    // Test the contract
    const basePrice = await contract.basePrice();
    console.log(`   🧪 Base price: ${ethers.formatEther(basePrice)} EPIX`);
    
    console.log("\n🎉 Simple deployment test successful!");
    console.log(`🔗 View on explorer: https://testscan.epix.zone/address/${address}`);
    
  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    process.exit(1);
  }
}

main().catch(console.error);
