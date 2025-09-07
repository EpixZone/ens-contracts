#!/bin/bash

# Cleanup Old .epix Deployment Scripts
# This script removes redundant and outdated deployment scripts
# Run this after confirming the new deployment system works

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🧹 Cleaning up old .epix deployment scripts${NC}"
echo ""

# Create backup directory
BACKUP_DIR="backup-old-scripts-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
echo -e "${YELLOW}📦 Creating backup in: $BACKUP_DIR${NC}"

# Function to backup and remove file
backup_and_remove() {
    local file=$1
    if [ -f "$file" ]; then
        echo -e "${YELLOW}🔄 Backing up and removing: $file${NC}"
        cp "$file" "$BACKUP_DIR/"
        rm "$file"
    else
        echo -e "${BLUE}ℹ️  File not found (already removed?): $file${NC}"
    fi
}

echo ""
echo -e "${BLUE}🗑️  Removing redundant deployment scripts...${NC}"

# Redundant deployment scripts
backup_and_remove "deploy-complete-epix.mjs"
backup_and_remove "deploy-permanent-epix.js"
backup_and_remove "deploy-permanent-epix.mjs"
backup_and_remove "deploy-epix-with-fixed-pricing.js"
backup_and_remove "deploy-simple.mjs"

echo ""
echo -e "${BLUE}🗑️  Removing outdated setup scripts...${NC}"

# Outdated setup scripts
backup_and_remove "setup-epix-direct.mjs"
backup_and_remove "fix-tld-setup.mjs"

echo ""
echo -e "${BLUE}🗑️  Removing development/testing scripts...${NC}"

# Development/testing scripts
backup_and_remove "debug-ens-registry.mjs"
backup_and_remove "simple-test.mjs"
backup_and_remove "test-deployment.mjs"
backup_and_remove "final-verification.mjs"
backup_and_remove "check-epix-status.mjs"

echo ""
echo -e "${BLUE}🗑️  Removing old documentation files...${NC}"

# Old documentation files
backup_and_remove "epix-domain-registration-plan.md"
backup_and_remove "permanent-domains-guide.md"
backup_and_remove "pricing-strategy-guide.md"
backup_and_remove "manual-tld-setup.md"

echo ""
echo -e "${BLUE}🗑️  Removing old configuration files...${NC}"

# Old configuration files
backup_and_remove "complete-epix-deployment.json"
backup_and_remove "permanent-epix-deployment.json"
backup_and_remove "epix-domains-final-status.json"

echo ""
echo -e "${BLUE}🗑️  Removing old contract files...${NC}"

# Old contract files
backup_and_remove "simple-fixed-price-oracle.sol"

echo ""
echo -e "${GREEN}✅ Cleanup completed!${NC}"
echo ""
echo -e "${BLUE}📋 Current deployment scripts:${NC}"
echo -e "${GREEN}Main deployment:${NC}"
echo "  ✅ deploy-epix-complete.mjs       - Complete system deployment"
echo "  ✅ deploy-hardhat.sh              - Hardhat deployment"
echo "  ✅ deploy-all-scripts.sh          - Interactive deployment"
echo ""
echo -e "${GREEN}Individual components:${NC}"
echo "  ✅ deploy-profile-manager.mjs     - Profile management"
echo "  ✅ deploy-reverse-registrar.mjs   - Reverse DNS"
echo "  ✅ setup-epix-tld.mjs             - TLD setup"
echo ""
echo -e "${GREEN}Configuration:${NC}"
echo "  ✅ update-web-config.mjs          - Web interface config"
echo "  ✅ serve-epix-domains.cjs         - Local development server"
echo ""
echo -e "${GREEN}Testing:${NC}"
echo "  ✅ test-profile-contract.mjs      - Profile contract testing"
echo "  ✅ test-registration.mjs          - Registration testing"
echo "  ✅ test-reverse-dns.mjs           - Reverse DNS testing"
echo ""
echo -e "${GREEN}Hardhat deployment scripts:${NC}"
echo "  ✅ deploy/permanent/*.ts          - Professional deployment scripts"
echo ""
echo -e "${YELLOW}📦 Backup created in: $BACKUP_DIR${NC}"
echo -e "${BLUE}💡 You can restore any file from the backup if needed${NC}"
echo ""
echo -e "${GREEN}🎉 Your deployment infrastructure is now clean and organized!${NC}"
