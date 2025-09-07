#!/bin/bash

# Verify all ENS contracts deployed on Epix Testnet
# Make sure you have the correct hardhat.config.js setup before running this script

echo "🔍 Starting contract verification on Epix Testnet..."

# Core ENS Contracts
echo "📝 Verifying Core ENS Contracts..."

echo "Verifying LegacyENSRegistry..."
npx hardhat verify --network epix 0x6c4d0c23d220b40adc4c0c01ca5e121ac536362c

echo "Verifying ENSRegistryWithFallback..."
npx hardhat verify --network epix 0x3bd527a8a262dae91805079e9fc2e87778d97d4f 0x6c4d0c23d220b40adc4c0c01ca5e121ac536362c

echo "Verifying Root..."
npx hardhat verify --network epix 0x61cfd018bef396843be5761655a6f327ecc29dbc 0x3bd527a8a262dae91805079e9fc2e87778d97d4f

# DNSSEC Components
echo "📝 Verifying DNSSEC Components..."

echo "Verifying DNSSECImpl..."
npx hardhat verify --network epix 0x510e71a4e6727a0d55567c89ff45c654bc69b5d1

echo "Verifying SimplePublicSuffixList..."
npx hardhat verify --network epix 0x52bed86ab45194235b28aa7cbbb44f2b1b6b899a

echo "Verifying OffchainDNSResolver..."
npx hardhat verify --network epix 0xe670a226db17c7f9067aaa04ef5e819629e3afec 0x3bd527a8a262dae91805079e9fc2e87778d97d4f 0x510e71a4e6727a0d55567c89ff45c654bc69b5d1 "https://dns.ens.domains/{sender}/{data}.json"

# Cryptographic Algorithms
echo "📝 Verifying Cryptographic Algorithms..."

echo "Verifying RSASHA1Algorithm..."
npx hardhat verify --network epix 0x558e9cbd69c8c85a0bb254c96308daba42db1d83

echo "Verifying RSASHA256Algorithm..."
npx hardhat verify --network epix 0x2cd3f2b6570a9762c6772de4c0cd94a2b790df84

echo "Verifying P256SHA256Algorithm..."
npx hardhat verify --network epix 0x6981a275286b9a4e7ebe56efcf125425727c2c78

echo "Verifying DummyAlgorithm..."
npx hardhat verify --network epix 0x2948c579beb94de8aa6b745ca5065eefe4e2e3f6

# Hash Digests
echo "📝 Verifying Hash Digests..."

echo "Verifying SHA1Digest..."
npx hardhat verify --network epix 0xd947db7e82aa174e70a9223fba1df227a45f6fb8

echo "Verifying SHA256Digest..."
npx hardhat verify --network epix 0x6ec558e5c66538a1f77ec429a5b02d55f8f1216e

echo "Verifying DummyDigest..."
npx hardhat verify --network epix 0x24a81b266330047fb87ecc6021c5de861fcbf032

echo "✅ Contract verification completed!"
echo "🌐 Check the results at: https://testscan.epix.zone/"
