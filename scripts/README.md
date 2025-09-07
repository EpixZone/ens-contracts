# ENS Contracts Scripts

This directory contains all deployment and management scripts for ENS contracts.

## 🚀 Quick Start

**Most Common Commands:**
```bash
# Fresh deployment with premium pricing
node scripts/deploy-all-fresh.mjs epix_testnet

# Check deployment status
node scripts/deployment-status.mjs epix_testnet

# Manage premium domains
node scripts/manage-premium-domains.mjs setup epix_testnet [oracle_address]
```

**⭐ = Recommended/Most Used Scripts**

## 📋 Script Categories

- **🚀 Deployment Scripts** - Deploy contracts to networks
- **📊 Management & Status** - Check and manage deployments
- **🔧 Utility Scripts** - Extract ABIs, organize files
- **🔍 Diagnostic Scripts** - Troubleshoot issues
- **🧪 Testing Scripts** - Test contract functionality

## 🚀 Deployment Scripts

### Main Deployment Scripts

**`deploy-all-fresh.mjs`** - Complete fresh deployment with premium pricing ⭐
```bash
node scripts/deploy-all-fresh.mjs epix_testnet
node scripts/deploy-all-fresh.mjs epix_mainnet
```
- Deploys all ENS contracts from scratch
- Sets up premium pricing system automatically
- Configures .epix TLD
- Tests premium pricing
- Saves to `deployments/network/`

**`deploy-premium-system.mjs`** - Premium pricing system only ⭐
```bash
node scripts/deploy-premium-system.mjs epix_testnet
```
- Deploys core ENS + premium pricing contracts
- Lighter deployment for premium system only

**`deploy-all-contracts.mjs`** - Complete ENS deployment (legacy)
```bash
node scripts/deploy-all-contracts.mjs epix_testnet
```
- Deploys all ENS contracts without premium setup

### Specialized Deployment Scripts

**`deploy-epix-complete.mjs`** - Complete Epix deployment
- Full ENS deployment specifically for Epix network

**`deploy-permanent-epix.mjs`** - Epix-specific permanent system
- Deploys permanent domain system for Epix network

**`deploy-permanent-only.mjs`** - Permanent system only
- Deploys just the permanent domain contracts

**`deploy-master.mjs`** - Master deployment script
- Orchestrates deployment across different environments

**`deploy-profile-manager.mjs`** - Profile manager deployment
- Deploys profile management contracts

**`deploy-reverse-registrar.mjs`** - Reverse registrar deployment
- Deploys reverse DNS functionality

**`deploy-test-simple.mjs`** - Simple test deployment
- Minimal deployment for testing

### Shell Scripts

**`deploy-all-scripts.sh`** - Deploy all via shell
- Shell wrapper for multiple deployments

**`deploy-hardhat.sh`** - Hardhat deployment
- Uses Hardhat for deployment

## 📊 Management & Status Scripts

**`deployment-status.mjs`** - Check deployment status ⭐
```bash
# All networks
node scripts/deployment-status.mjs

# Specific network
node scripts/deployment-status.mjs epix_testnet
```

- Shows all deployments across networks
- Contract addresses and explorer links
- Deployment summaries

**`manage-premium-domains.mjs`** - Manage premium domains ⭐
```bash
# Set up premium domains
node scripts/manage-premium-domains.mjs setup epix_testnet [oracle_address]

# Check domain pricing
node scripts/manage-premium-domains.mjs check epix_testnet [oracle_address]

# View pricing settings
node scripts/manage-premium-domains.mjs pricing epix_testnet [oracle_address]
```

- Add/remove premium domains
- Configure length-based pricing
- Test domain pricing

### Testing Scripts

**`test-deployment.mjs`** - Test deployed contracts
```bash
node scripts/test-deployment.mjs epix_testnet
```

- Tests contract functionality
- Validates deployment

**`test-registration.mjs`** - Test domain registration
- Tests domain registration process

**`test-profile-contract.mjs`** - Test profile contracts
- Tests profile management functionality

**`test-reverse-dns.mjs`** - Test reverse DNS
- Tests reverse DNS functionality

### Setup & Configuration Scripts

**`setup-epix-tld.mjs`** - Set up .epix TLD
- Configures .epix top-level domain

**`set-reverse-dns.mjs`** - Set up reverse DNS
- Configures reverse DNS records

**`update-web-config.mjs`** - Update web configuration
- Updates web interface configuration

**`update-web-contracts.mjs`** - Update web interface contracts ⭐
```bash
# Update specific network
node scripts/update-web-contracts.mjs epix_testnet

# Update all networks
node scripts/update-web-contracts.mjs
```

- Automatically updates contract addresses in epix-domains.html
- Reads from latest deployment files
- Updates both testnet and mainnet configurations

**`fix-hardhat-deployment.mjs`** - Fix Hardhat deployments
- Repairs Hardhat deployment issues

**`migrate-artifacts.mjs`** - Migrate artifacts
- Migrates deployment artifacts between formats

## 🔧 Utility Scripts

**`extract-abis.mjs`** - Extract contract ABIs ⭐
```bash
node scripts/extract-abis.mjs
```

- Extracts ABIs from compiled contracts
- Organizes ABIs by type (contracts vs interfaces)
- Creates ABI index files

**`organize-artifacts.mjs`** - Organize build artifacts ⭐
```bash
node scripts/organize-artifacts.mjs
```

- Moves deployment files to proper structure
- Organizes ABIs and artifacts
- Updates .gitignore

**`cleanup-old-scripts.sh`** - Clean up old scripts
- Removes outdated script files

**`blockscout-verify.sh`** - Verify on Blockscout
- Verifies contracts on Blockscout explorer

## 🔍 Diagnostic Scripts

**`diagnose-tld-issue.mjs`** - Diagnose TLD setup issues ⭐
```bash
node scripts/diagnose-tld-issue.mjs epix_testnet [root_address]
```

- Diagnoses why TLD setup might be failing
- Checks lock status, permissions, ownership
- Provides solutions

**`test-tld-setup.mjs`** - Test TLD setup ⭐
```bash
node scripts/test-tld-setup.mjs epix_testnet [root_address] [registrar_address]
```

- Tests TLD setup transactions
- Tries alternative approaches
- Gas estimation and error analysis

**`verify-contracts.mjs`** - Verify deployed contracts
- Verifies contracts on block explorers

**`check-deployment.mjs`** - Check deployment health
- Validates deployment integrity

## 📁 File Organization

### Deployment Files
All deployment scripts save to:
```
deployments/
├── epix_testnet/
│   ├── deployment-fresh-[timestamp].json
│   ├── verification-[timestamp].json
│   ├── latest-deployment.json
│   └── latest-verification.json
└── [other networks]/
```

### Build Artifacts
ABIs and compiled contracts:
```
build/artifacts/
├── contracts/          # Compiled contracts
├── abis/              # Extracted ABIs
├── interfaces/        # Interface ABIs
└── abi-index.json     # ABI catalog
```

## 🎯 Common Workflows

### Fresh Deployment
```bash
# 1. Deploy everything fresh
node scripts/deploy-all-fresh.mjs epix_testnet

# 2. Check deployment status
node scripts/deployment-status.mjs epix_testnet

# 3. Test premium pricing
node scripts/manage-premium-domains.mjs check epix_testnet [oracle_address]
```

### Add Premium Domains
```bash
# 1. Set up new premium domains
node scripts/manage-premium-domains.mjs setup epix_testnet [oracle_address]

# 2. Verify pricing
node scripts/manage-premium-domains.mjs pricing epix_testnet [oracle_address]
```

### Troubleshooting
```bash
# 1. Check deployment status
node scripts/deployment-status.mjs

# 2. Diagnose TLD issues
node scripts/diagnose-tld-issue.mjs epix_testnet [root_address]

# 3. Test TLD setup
node scripts/test-tld-setup.mjs epix_testnet [root_address] [registrar_address]
```

## 🔧 Script Features

### All Deployment Scripts Include:
- ✅ Constructor parameter recording
- ✅ ABI-encoded parameters for verification
- ✅ Network-specific organization
- ✅ Explorer links
- ✅ Error handling and recovery
- ✅ Latest deployment tracking

### Premium Pricing System:
- ✅ Length-based pricing (1-5+ chars)
- ✅ Custom premium domains
- ✅ Permanent ownership (no renewals)
- ✅ Automatic configuration
- ✅ Testing and validation

### Verification Ready:
- ✅ Constructor arguments included
- ✅ ABI-encoded parameters
- ✅ Source file paths
- ✅ Contract names
- ✅ Ready for block explorer verification

## 📚 Documentation

For detailed information about specific contracts and deployment procedures, see:
- `deployments/README.md` - Deployment file organization
- `DEPLOYMENT-COMPLETE.md` - Complete deployment guide
- Contract-specific documentation in `/docs/`

## 🚨 Important Notes

1. **Always test on testnet first** before mainnet deployment
2. **Save private keys securely** - use environment variables
3. **Verify contracts** on block explorers after deployment
4. **Check gas prices** before deploying on mainnet
5. **Backup deployment files** - they contain critical addresses

## 🎉 Quick Start

For a complete fresh deployment with premium pricing:
```bash
# 1. Set environment variables
export DEPLOYER_KEY="your_private_key"

# 2. Deploy everything
node scripts/deploy-all-fresh.mjs epix_testnet

# 3. Check status
node scripts/deployment-status.mjs epix_testnet
```

Your premium domain system will be ready for production use!
