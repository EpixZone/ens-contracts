#!/usr/bin/env node

import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

console.log(`
🏆 Premium Domain Management Script
===================================

This script helps you manage premium domain pricing for the PremiumPriceOracle.
`);

// Network configurations
const NETWORKS = {
  epix_testnet: {
    name: "Epix Testnet",
    rpcUrl: "https://evmrpc.testnet.epix.zone/",
    explorer: "https://testscan.epix.zone/"
  },
  epix_mainnet: {
    name: "Epix Mainnet", 
    rpcUrl: "https://evmrpc.epix.zone/",
    explorer: "https://scan.epix.zone/"
  }
};

// Premium domain lists
const PREMIUM_DOMAINS = {
  // Ultra premium (100k EPIX)
  ultra: [
    "ai", "crypto", "nft", "defi", "web3", "dao", "dex", "yield", "stake", "farm",
    "bitcoin", "ethereum", "solana", "polygon", "avalanche", "binance", "coinbase",
    "uniswap", "opensea", "metamask", "ledger", "trezor", "wallet", "exchange"
  ],
  
  // High premium (50k EPIX) 
  high: [
    "app", "api", "dev", "code", "tech", "data", "cloud", "game", "play", "win",
    "buy", "sell", "trade", "swap", "pool", "vault", "safe", "bank", "pay", "cash",
    "gold", "silver", "diamond", "rare", "epic", "legendary", "premium", "vip"
  ],
  
  // Medium premium (25k EPIX)
  medium: [
    "shop", "store", "market", "mall", "plaza", "center", "hub", "zone", "space",
    "world", "land", "city", "town", "home", "house", "office", "work", "job",
    "team", "group", "club", "guild", "community", "social", "network", "connect"
  ]
};

class PremiumDomainManager {
  constructor(networkName, contractAddress) {
    this.networkName = networkName;
    this.network = NETWORKS[networkName];
    this.contractAddress = contractAddress;
    this.provider = new ethers.JsonRpcProvider(this.network.rpcUrl);
    
    const privateKey = process.env.OWNER_KEY || process.env.DEPLOYER_KEY;
    if (!privateKey) {
      throw new Error("OWNER_KEY or DEPLOYER_KEY environment variable not set");
    }
    
    this.signer = new ethers.Wallet(privateKey, this.provider);
  }

  async init() {
    console.log(`🌐 Network: ${this.network.name}`);
    console.log(`📝 Manager: ${this.signer.address}`);
    console.log(`🏆 Contract: ${this.contractAddress}`);
    
    // Load contract
    const artifact = JSON.parse(fs.readFileSync("build/artifacts/contracts/permanent/PremiumPriceOracle.sol/PremiumPriceOracle.json", "utf8"));
    this.contract = new ethers.Contract(this.contractAddress, artifact.abi, this.signer);
    
    // Verify we're the owner
    const owner = await this.contract.owner();
    if (owner.toLowerCase() !== this.signer.address.toLowerCase()) {
      throw new Error(`Not the contract owner. Owner: ${owner}, Signer: ${this.signer.address}`);
    }
    
    console.log(`✅ Connected as contract owner\n`);
  }

  async setPremiumDomains(domains, isPremium = true) {
    console.log(`🏆 Setting ${domains.length} domains as ${isPremium ? 'premium' : 'regular'}...`);
    
    try {
      const tx = await this.contract.setPremiumDomains(domains, isPremium);
      console.log(`📤 Transaction: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ Transaction confirmed in block ${receipt.blockNumber}`);
      console.log(`⛽ Gas used: ${receipt.gasUsed.toString()}`);
      
      return receipt;
    } catch (error) {
      console.error(`❌ Failed to set premium domains:`, error.message);
      throw error;
    }
  }

  async setLengthPricing(lengthPricing) {
    console.log(`📏 Setting length-based pricing...`);
    
    const lengths = Object.keys(lengthPricing).map(Number);
    const multipliers = Object.values(lengthPricing);
    
    try {
      const tx = await this.contract.setLengthPricingBatch(lengths, multipliers);
      console.log(`📤 Transaction: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ Length pricing updated in block ${receipt.blockNumber}`);
      
      return receipt;
    } catch (error) {
      console.error(`❌ Failed to set length pricing:`, error.message);
      throw error;
    }
  }

  async checkDomainPricing(domains) {
    console.log(`🔍 Checking pricing for ${domains.length} domains...\n`);
    
    for (const domain of domains) {
      try {
        const priceResult = await this.contract.price(domain, 0, 0); // Duration doesn't matter for permanent domains
        const isPremium = await this.contract.isPremiumDomain(domain);
        const pricingInfo = await this.contract.getPricingInfo(domain);

        console.log(`📋 ${domain}:`);
        console.log(`   💰 Price: ${ethers.formatEther(priceResult.base)} EPIX (permanent)`);
        console.log(`   🏆 Premium: ${isPremium ? 'Yes' : 'No'}`);
        console.log(`   📏 Length: ${pricingInfo.nameLength.toString()} chars`);
        console.log(`   📊 Multiplier: ${Number(pricingInfo.lengthMultiplier) / 100}%`);
        console.log(``);
      } catch (error) {
        console.log(`❌ ${domain}: Error - ${error.message}`);
      }
    }
  }

  async getCurrentSettings() {
    console.log(`⚙️  Current Oracle Settings:`);
    console.log(`${'─'.repeat(40)}`);
    
    const basePrice = await this.contract.basePrice();
    const premiumPrice = await this.contract.premiumPrice();
    
    console.log(`💰 Base Price: ${ethers.formatEther(basePrice)} EPIX`);
    console.log(`🏆 Premium Price: ${ethers.formatEther(premiumPrice)} EPIX`);
    
    console.log(`\n📏 Length-based Pricing:`);
    for (let i = 1; i <= 10; i++) {
      const multiplier = await this.contract.getLengthMultiplier(i);
      const percentage = (Number(multiplier) / 100).toFixed(0);
      console.log(`   ${i} chars: ${percentage}% (${Number(multiplier) / 10000}x)`);
    }
    console.log(``);
  }
}

async function main() {
  const command = process.argv[2];
  const networkName = process.argv[3] || 'epix_testnet';
  const contractAddress = process.argv[4];
  
  if (!command || !contractAddress) {
    console.log(`❌ Usage:`);
    console.log(`   node manage-premium-domains.mjs setup <network> <contract_address>`);
    console.log(`   node manage-premium-domains.mjs check <network> <contract_address>`);
    console.log(`   node manage-premium-domains.mjs pricing <network> <contract_address>`);
    console.log(``);
    console.log(`Examples:`);
    console.log(`   node manage-premium-domains.mjs setup epix_testnet 0x1234...`);
    console.log(`   node manage-premium-domains.mjs check epix_testnet 0x1234...`);
    process.exit(1);
  }
  
  try {
    const manager = new PremiumDomainManager(networkName, contractAddress);
    await manager.init();
    
    switch (command) {
      case 'setup':
        console.log(`🚀 Setting up premium domains and pricing...\n`);
        
        // Set ultra premium domains
        await manager.setPremiumDomains(PREMIUM_DOMAINS.ultra, true);
        
        // Set custom length pricing
        const lengthPricing = {
          1: 100000,  // 10x for 1 char
          2: 100000,  // 10x for 2 chars  
          3: 50000,   // 5x for 3 chars
          4: 20000,   // 2x for 4 chars
          5: 10000,   // 1x for 5+ chars
        };
        
        await manager.setLengthPricing(lengthPricing);
        
        console.log(`🎉 Premium domain setup complete!`);
        break;
        
      case 'check':
        const testDomains = ['ai', 'crypto', 'test', 'hello', 'a', 'ab', 'abc'];
        await manager.checkDomainPricing(testDomains);
        break;
        
      case 'pricing':
        await manager.getCurrentSettings();
        break;
        
      default:
        console.log(`❌ Unknown command: ${command}`);
        process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Operation failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
