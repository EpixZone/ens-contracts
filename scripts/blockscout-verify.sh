#!/bin/bash

# Blockscout verification script for ENS contracts
# This script uses curl to directly call the Blockscout API

echo "🔍 Verifying ENS contracts on Epix Testnet Blockscout..."

# Function to verify a contract using Blockscout API
verify_contract() {
    local contract_address=$1
    local contract_name=$2
    local source_code_file=$3
    local constructor_args=$4
    
    echo "📝 Verifying $contract_name at $contract_address..."
    
    # Read the source code
    if [ ! -f "$source_code_file" ]; then
        echo "❌ Source file not found: $source_code_file"
        return 1
    fi
    
    local source_code=$(cat "$source_code_file")
    
    # Make the verification request
    curl -X POST "https://testscan.epix.zone/api" \
        -H "Content-Type: application/x-www-form-urlencoded" \
        --data-urlencode "module=contract" \
        --data-urlencode "action=verifysourcecode" \
        --data-urlencode "contractaddress=$contract_address" \
        --data-urlencode "sourceCode=$source_code" \
        --data-urlencode "codeformat=solidity-single-file" \
        --data-urlencode "contractname=$contract_name" \
        --data-urlencode "compilerversion=v0.8.26+commit.8a97fa7a" \
        --data-urlencode "optimizationUsed=1" \
        --data-urlencode "runs=1000000" \
        --data-urlencode "constructorArguements=$constructor_args" \
        --data-urlencode "evmversion=paris" \
        --data-urlencode "licenseType=3"
    
    echo ""
    echo "✅ Verification request submitted for $contract_name"
    echo ""
}

# Create flattened source files first
echo "📋 Creating flattened source files..."

# Flatten the ENSRegistryWithFallback contract
echo "Flattening ENSRegistryWithFallback..."
npx hardhat flatten contracts/registry/ENSRegistryWithFallback.sol > ENSRegistryWithFallback_flattened.sol

# Flatten RSASHA1Algorithm
echo "Flattening RSASHA1Algorithm..."
npx hardhat flatten contracts/dnssec-oracle/algorithms/RSASHA1Algorithm.sol > RSASHA1Algorithm_flattened.sol

# Verify the main ENS Registry contract
echo "🚀 Starting verification..."
verify_contract \
    "0x3bd527a8a262dae91805079e9fc2e87778d97d4f" \
    "ENSRegistryWithFallback" \
    "ENSRegistryWithFallback_flattened.sol" \
    "0000000000000000000000006c4d0c23d220b40adc4c0c01ca5e121ac536362c"

# Verify RSASHA1Algorithm (no constructor args)
verify_contract \
    "0x558e9cbd69c8c85a0bb254c96308daba42db1d83" \
    "RSASHA1Algorithm" \
    "RSASHA1Algorithm_flattened.sol" \
    ""

echo "🎉 Verification requests completed!"
echo "🌐 Check results at: https://testscan.epix.zone/"
echo ""
echo "📋 Note: Verification may take a few minutes to process."
echo "    You can check the contract pages to see if verification succeeded."
