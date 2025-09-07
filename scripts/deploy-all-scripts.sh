#!/bin/bash

# .epix Domain System - Complete Deployment Scripts
# Usage: ./deploy-all-scripts.sh --epix_testnet
#        ./deploy-all-scripts.sh --epix_mainnet

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if network parameter is provided
if [ $# -eq 0 ]; then
    echo -e "${RED}❌ Please specify network: --epix_testnet or --epix_mainnet${NC}"
    echo "Usage: $0 --epix_testnet"
    echo "       $0 --epix_mainnet"
    exit 1
fi

NETWORK=$1

# Validate network parameter
if [[ "$NETWORK" != "--epix_testnet" && "$NETWORK" != "--epix_mainnet" ]]; then
    echo -e "${RED}❌ Invalid network: $NETWORK${NC}"
    echo "Available networks: --epix_testnet, --epix_mainnet"
    exit 1
fi

echo -e "${BLUE}🚀 Starting .epix Domain System Deployment${NC}"
echo -e "${BLUE}📋 Network: $NETWORK${NC}"
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  .env file not found. Creating from template...${NC}"
    cp .env.example .env
    echo -e "${RED}❌ Please edit .env file and add your DEPLOYER_KEY${NC}"
    echo "Then run this script again."
    exit 1
fi

# Check if DEPLOYER_KEY is set
if ! grep -q "DEPLOYER_KEY=" .env || grep -q "DEPLOYER_KEY=your_private_key_here" .env; then
    echo -e "${RED}❌ Please set DEPLOYER_KEY in .env file${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Environment configured${NC}"
echo ""

# Option 1: Complete deployment (recommended)
echo -e "${BLUE}🎯 Option 1: Complete Deployment (Recommended)${NC}"
echo "This will deploy the entire .epix domain system in one go:"
echo ""
echo -e "${YELLOW}node deploy-epix-complete.mjs $NETWORK${NC}"
echo ""
read -p "Deploy complete system? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${GREEN}🚀 Starting complete deployment...${NC}"
    node deploy-epix-complete.mjs $NETWORK
    
    if [ $? -eq 0 ]; then
        echo ""
        echo -e "${GREEN}🎉 Complete deployment successful!${NC}"
        echo ""
        echo -e "${BLUE}📋 Next steps:${NC}"
        echo "1. Update web interface with deployed addresses:"
        echo -e "   ${YELLOW}node update-web-config.mjs web-config-${NETWORK#--}.json${NC}"
        echo ""
        echo "2. Start local server to test:"
        echo -e "   ${YELLOW}node serve-epix-domains.cjs${NC}"
        echo ""
        echo "3. Deploy web interface to your hosting platform"
        echo ""
        exit 0
    else
        echo -e "${RED}❌ Complete deployment failed${NC}"
        exit 1
    fi
fi

# Option 2: Individual component deployment
echo ""
echo -e "${BLUE}🔧 Option 2: Individual Component Deployment${NC}"
echo "Deploy components one by one for more control:"
echo ""

echo -e "${YELLOW}Available deployment scripts:${NC}"
echo "1. deploy-profile-manager.mjs $NETWORK     - Profile management system"
echo "2. deploy-reverse-registrar.mjs $NETWORK  - Reverse DNS resolution"
echo "3. setup-epix-tld.mjs $NETWORK           - TLD configuration"
echo ""

read -p "Deploy individual components? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo -e "${GREEN}📝 Individual deployment mode${NC}"
    echo ""
    
    # Profile Manager
    echo -e "${BLUE}1️⃣ Deploying Profile Manager...${NC}"
    read -p "Deploy Profile Manager? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        node deploy-profile-manager.mjs $NETWORK
        if [ $? -ne 0 ]; then
            echo -e "${RED}❌ Profile Manager deployment failed${NC}"
            exit 1
        fi
    fi
    
    # Reverse Registrar
    echo ""
    echo -e "${BLUE}2️⃣ Deploying Reverse Registrar...${NC}"
    read -p "Deploy Reverse Registrar? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        node deploy-reverse-registrar.mjs $NETWORK
        if [ $? -ne 0 ]; then
            echo -e "${RED}❌ Reverse Registrar deployment failed${NC}"
            exit 1
        fi
    fi
    
    # TLD Setup
    echo ""
    echo -e "${BLUE}3️⃣ Setting up TLD...${NC}"
    read -p "Setup .epix TLD? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        node setup-epix-tld.mjs $NETWORK
        if [ $? -ne 0 ]; then
            echo -e "${RED}❌ TLD setup failed${NC}"
            exit 1
        fi
    fi
    
    echo ""
    echo -e "${GREEN}🎉 Individual deployments completed!${NC}"
    echo ""
    echo -e "${BLUE}📋 Next steps:${NC}"
    echo "1. Manually configure web interface with deployed addresses"
    echo "2. Test the system"
    echo "3. Deploy to production"
fi

echo ""
echo -e "${BLUE}📚 Available Scripts Summary:${NC}"
echo ""
echo -e "${GREEN}Complete Deployment:${NC}"
echo "  node deploy-epix-complete.mjs $NETWORK"
echo ""
echo -e "${GREEN}Individual Components:${NC}"
echo "  node deploy-profile-manager.mjs $NETWORK"
echo "  node deploy-reverse-registrar.mjs $NETWORK"
echo "  node setup-epix-tld.mjs $NETWORK"
echo ""
echo -e "${GREEN}Web Interface:${NC}"
echo "  node update-web-config.mjs web-config-${NETWORK#--}.json"
echo "  node serve-epix-domains.cjs"
echo ""
echo -e "${GREEN}Testing:${NC}"
echo "  node test-profile-contract.mjs"
echo ""
echo -e "${BLUE}🎯 For production deployment, use:${NC}"
echo -e "${YELLOW}./deploy-all-scripts.sh --epix_mainnet${NC}"
echo ""
echo -e "${GREEN}✅ Deployment guide completed!${NC}"
