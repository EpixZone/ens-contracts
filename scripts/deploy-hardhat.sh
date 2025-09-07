#!/bin/bash

# .epix Domain System - Hardhat Deployment Script
# Usage: ./deploy-hardhat.sh --epix_testnet
#        ./deploy-hardhat.sh --epix_mainnet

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

NETWORK_ARG=$1
NETWORK=${NETWORK_ARG#--}

# Validate network parameter
if [[ "$NETWORK" != "epix_testnet" && "$NETWORK" != "epix_mainnet" ]]; then
    echo -e "${RED}❌ Invalid network: $NETWORK_ARG${NC}"
    echo "Available networks: --epix_testnet, --epix_mainnet"
    exit 1
fi

echo -e "${BLUE}🚀 Starting Hardhat .epix Domain System Deployment${NC}"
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

# Compile contracts
echo -e "${BLUE}📦 Compiling contracts...${NC}"
npx hardhat compile
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Compilation failed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Compilation successful${NC}"
echo ""

# Deploy contracts
echo -e "${BLUE}🚀 Deploying contracts to $NETWORK...${NC}"
echo ""

# Deploy with hardhat-deploy
npx hardhat deploy --network $NETWORK --tags permanent

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 Hardhat deployment successful!${NC}"
    echo ""
    
    # Check if web config was generated
    WEB_CONFIG_FILE="web-config-${NETWORK}.json"
    if [ -f "$WEB_CONFIG_FILE" ]; then
        echo -e "${BLUE}📋 Next steps:${NC}"
        echo "1. Update web interface:"
        echo -e "   ${YELLOW}node update-web-config.mjs $WEB_CONFIG_FILE${NC}"
        echo ""
        echo "2. Start local server to test:"
        echo -e "   ${YELLOW}node serve-epix-domains.cjs${NC}"
        echo ""
        echo "3. Deploy web interface to your hosting platform"
        echo ""
        
        # Show deployment summary
        if command -v jq &> /dev/null; then
            echo -e "${BLUE}📦 Deployed Contracts:${NC}"
            if [ -f "$WEB_CONFIG_FILE" ]; then
                echo -e "   🏛️  Registrar: $(jq -r '.registrarAddress' $WEB_CONFIG_FILE)"
                echo -e "   🔄 Reverse: $(jq -r '.reverseRegistrarAddress' $WEB_CONFIG_FILE)"
                echo -e "   🎨 Profile: $(jq -r '.profileManagerAddress' $WEB_CONFIG_FILE)"
                echo -e "   💰 Price Oracle: $(jq -r '.priceOracleAddress' $WEB_CONFIG_FILE)"
            fi
            echo ""
        fi
    fi
    
    echo -e "${GREEN}✅ Hardhat deployment completed successfully!${NC}"
    echo -e "${BLUE}🎯 Your .epix domain system is ready!${NC}"
    
else
    echo -e "${RED}❌ Hardhat deployment failed${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}📚 Available Hardhat Commands:${NC}"
echo ""
echo -e "${GREEN}Deploy specific components:${NC}"
echo "  npx hardhat deploy --network $NETWORK --tags SimpleFixedPriceOracle"
echo "  npx hardhat deploy --network $NETWORK --tags PermanentRegistrar"
echo "  npx hardhat deploy --network $NETWORK --tags EpixProfileManager"
echo "  npx hardhat deploy --network $NETWORK --tags EpixReverseRegistrar"
echo ""
echo -e "${GREEN}Deploy all permanent contracts:${NC}"
echo "  npx hardhat deploy --network $NETWORK --tags permanent"
echo ""
echo -e "${GREEN}Reset and redeploy:${NC}"
echo "  npx hardhat deploy --network $NETWORK --reset"
echo ""
echo -e "${GREEN}Verify contracts:${NC}"
echo "  npx hardhat verify --network $NETWORK <CONTRACT_ADDRESS>"
echo ""
echo -e "${BLUE}🎯 For production deployment, use:${NC}"
echo -e "${YELLOW}./deploy-hardhat.sh --epix_mainnet${NC}"
echo ""
echo -e "${GREEN}✅ Hardhat deployment guide completed!${NC}"
