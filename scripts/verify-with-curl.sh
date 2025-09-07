#!/bin/bash

# Direct API verification using curl for Blockscout
# This bypasses the hardhat-verify plugin issues

echo "🔍 Verifying contracts directly via Blockscout API..."

# Function to verify a contract
verify_contract() {
    local address=$1
    local source_code=$2
    local contract_name=$3
    local constructor_args=$4
    
    echo "Verifying $contract_name at $address..."
    
    curl -X POST "https://testscan.epix.zone/api" \
        -H "Content-Type: application/x-www-form-urlencoded" \
        -d "module=contract" \
        -d "action=verifysourcecode" \
        -d "contractaddress=$address" \
        -d "sourceCode=$source_code" \
        -d "codeformat=solidity-single-file" \
        -d "contractname=$contract_name" \
        -d "compilerversion=v0.8.26+commit.8a97fa7a" \
        -d "optimizationUsed=1" \
        -d "runs=1000000" \
        -d "constructorArguements=$constructor_args" \
        -d "evmversion=paris" \
        -d "licenseType=3"  # MIT License
}

# Example: Verify RSASHA1Algorithm (no constructor args)
echo "📝 Verifying RSASHA1Algorithm..."

# Read the source code (you'll need to prepare this)
SOURCE_CODE=$(cat << 'EOF'
pragma solidity ^0.8.4;

// You would need to include the full flattened source code here
// including all dependencies
EOF
)

# verify_contract "0x558e9cbd69c8c85a0bb254c96308daba42db1d83" "$SOURCE_CODE" "RSASHA1Algorithm" ""

echo "⚠️  Note: This script template shows the API structure."
echo "📋 You need to:"
echo "   1. Flatten your Solidity files to include all dependencies"
echo "   2. Replace the SOURCE_CODE variable with the actual flattened code"
echo "   3. Run the verification for each contract"

echo ""
echo "🔧 Alternative: Use the manual verification guide in manual-verification-guide.md"
echo "🌐 Or verify directly at: https://testscan.epix.zone/"
