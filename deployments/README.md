# ENS Contracts Deployments

This directory contains deployment records for ENS contracts across different networks.

## Directory Structure

```
deployments/
├── epix_testnet/           # Epix Testnet deployments
├── epix_mainnet/           # Epix Mainnet deployments (when deployed)
├── mainnet/                # Ethereum Mainnet deployments
├── sepolia/                # Sepolia testnet deployments
└── [other networks]/       # Other network deployments
```

## File Types

### Deployment Files
- **`deployment-[type]-[timestamp].json`**: Complete deployment record with all contract addresses and details
- **`latest-deployment.json`**: Symlink/copy of the most recent deployment for easy access
- **`latest-[type].json`**: Latest deployment of specific type (e.g., `latest-premium.json`)

### Verification Files
- **`verification-[timestamp].json`**: Contract verification data with constructor parameters
- **`latest-verification.json`**: Most recent verification data

## Usage

### Check Deployment Status
```bash
# All networks
node deployment-status.mjs

# Specific network
node deployment-status.mjs epix_testnet
```

### Deploy New Contracts
```bash
# Fresh deployment with premium pricing
node deploy-all-fresh.mjs epix_testnet

# Premium system only
node deploy-premium-system.mjs epix_testnet
```

### Access Latest Deployment
```javascript
// Load latest deployment for a network
import fs from 'fs';
const deployment = JSON.parse(fs.readFileSync('deployments/epix_testnet/latest-deployment.json', 'utf8'));

// Get contract addresses
const premiumRegistrar = deployment.contracts.PremiumPermanentRegistrar;
const premiumOracle = deployment.contracts.PremiumPriceOracle;
```

### Contract Verification
Each deployment includes verification data with:
- Constructor arguments (human-readable)
- ABI-encoded constructor parameters (for block explorers)
- Source file paths
- Contract names

Example for Etherscan verification:
```javascript
const verification = JSON.parse(fs.readFileSync('deployments/epix_testnet/latest-verification.json', 'utf8'));
const contract = verification.contracts.PremiumPriceOracle;

// Use these values for verification:
// Address: contract.address
// Constructor Args: contract.constructorArgsEncoded
// Source: contract.contractPath
```

## Network Information

### Epix Testnet
- **Chain ID**: 1917
- **RPC**: https://evmrpc.testnet.epix.zone/
- **Explorer**: https://testscan.epix.zone/
- **Currency**: EPIX

### Epix Mainnet
- **Chain ID**: 1916
- **RPC**: https://evmrpc.epix.zone/
- **Explorer**: https://scan.epix.zone/
- **Currency**: EPIX

## Key Contracts

### Core ENS
- **ENSRegistry**: Core ENS registry contract
- **Root**: Root contract for TLD management

### Premium Pricing System
- **PremiumPriceOracle**: Premium pricing with length-based and custom domain pricing
- **PremiumPermanentRegistrar**: Domain registrar using premium pricing
- **EpixProfileManager**: Profile management for .epix domains
- **EpixReverseRegistrar**: Reverse DNS for .epix domains

### Pricing Structure
- **Premium domains** (ai, crypto, nft, etc.): 100,000 EPIX
- **1-2 characters**: 100,000 EPIX
- **3 characters**: 50,000 EPIX
- **4 characters**: 20,000 EPIX
- **5+ characters**: 10,000 EPIX

All prices are for **permanent ownership** - no renewals needed.

## Maintenance

Deployment files are automatically organized by network and include:
- Complete contract deployment details
- Constructor parameters for verification
- Network configuration
- Deployment timestamps
- Explorer links

For questions or issues, refer to the main project documentation.
