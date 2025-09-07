#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

console.log(`
📦 ABI Extraction Script
========================

This script extracts ABIs from compiled artifacts and organizes them for easy access.
`);

// Contract names we want to extract ABIs for
const IMPORTANT_CONTRACTS = [
  // Core ENS
  'ENSRegistry',
  'Root',
  'ReverseRegistrar',
  'DefaultReverseRegistrar',
  'DefaultReverseResolver',
  'PublicResolver',
  'StaticMetadataService',
  'NameWrapper',
  'UniversalResolver',
  
  // Permanent System
  'SimpleFixedPriceOracle',
  'PremiumPriceOracle',
  'PermanentRegistrar',
  'EpixProfileManager',
  'EpixReverseRegistrar',
  
  // Interfaces
  'IPriceOracle'
];

function findArtifactFile(contractName) {
  const artifactsDir = 'build/artifacts';
  
  // Common paths where contracts might be
  const searchPaths = [
    `${artifactsDir}/contracts/registry/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/root/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/reverseRegistrar/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/reverseResolver/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/resolvers/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/wrapper/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/universalResolver/${contractName}.sol/${contractName}.json`,
    `${artifactsDir}/contracts/permanent/${contractName}.sol/${contractName}.json`,
  ];
  
  for (const searchPath of searchPaths) {
    if (fs.existsSync(searchPath)) {
      return searchPath;
    }
  }
  
  return null;
}

function extractABI(contractName) {
  const artifactPath = findArtifactFile(contractName);
  
  if (!artifactPath) {
    console.log(`⚠️  ${contractName}: Artifact not found`);
    return null;
  }
  
  try {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    
    if (!artifact.abi || artifact.abi.length === 0) {
      console.log(`⚠️  ${contractName}: No ABI found in artifact`);
      return null;
    }
    
    console.log(`✅ ${contractName}: ABI extracted (${artifact.abi.length} functions)`);
    
    return {
      contractName,
      abi: artifact.abi,
      bytecode: artifact.bytecode,
      sourcePath: artifactPath,
      deployedBytecode: artifact.deployedBytecode
    };
    
  } catch (error) {
    console.log(`❌ ${contractName}: Error reading artifact - ${error.message}`);
    return null;
  }
}

function createABIDirectory() {
  const abiDir = 'build/artifacts/abis';
  const interfacesDir = 'build/artifacts/interfaces';
  
  if (!fs.existsSync(abiDir)) {
    fs.mkdirSync(abiDir, { recursive: true });
    console.log(`📁 Created directory: ${abiDir}`);
  }
  
  if (!fs.existsSync(interfacesDir)) {
    fs.mkdirSync(interfacesDir, { recursive: true });
    console.log(`📁 Created directory: ${interfacesDir}`);
  }
  
  return { abiDir, interfacesDir };
}

function saveABI(contractData, abiDir, interfacesDir) {
  if (!contractData) return;
  
  const { contractName, abi, bytecode, sourcePath, deployedBytecode } = contractData;
  
  // Determine if it's an interface
  const isInterface = contractName.startsWith('I') || !bytecode || bytecode === '0x';
  const targetDir = isInterface ? interfacesDir : abiDir;
  
  // Save ABI only
  const abiPath = `${targetDir}/${contractName}.abi.json`;
  fs.writeFileSync(abiPath, JSON.stringify(abi, null, 2));
  
  // Save complete artifact info
  const infoPath = `${targetDir}/${contractName}.info.json`;
  const info = {
    contractName,
    sourcePath,
    hasABI: abi && abi.length > 0,
    hasBytecode: bytecode && bytecode !== '0x',
    abiLength: abi ? abi.length : 0,
    isInterface,
    extractedAt: new Date().toISOString()
  };
  fs.writeFileSync(infoPath, JSON.stringify(info, null, 2));
  
  console.log(`   💾 Saved to: ${abiPath}`);
  console.log(`   📋 Info saved to: ${infoPath}`);
}

function createABIIndex(extractedContracts, abiDir) {
  const index = {
    extractedAt: new Date().toISOString(),
    totalContracts: extractedContracts.length,
    contracts: {},
    interfaces: {},
    summary: {
      coreENS: [],
      permanentSystem: [],
      interfaces: []
    }
  };
  
  for (const contract of extractedContracts) {
    if (!contract) continue;
    
    const { contractName, abi } = contract;
    const isInterface = contractName.startsWith('I');
    
    const contractInfo = {
      name: contractName,
      abiFile: `${contractName}.abi.json`,
      infoFile: `${contractName}.info.json`,
      functionCount: abi ? abi.length : 0,
      isInterface
    };
    
    if (isInterface) {
      index.interfaces[contractName] = contractInfo;
      index.summary.interfaces.push(contractName);
    } else {
      index.contracts[contractName] = contractInfo;
      
      // Categorize contracts
      if (['ENSRegistry', 'Root', 'ReverseRegistrar', 'PublicResolver'].includes(contractName)) {
        index.summary.coreENS.push(contractName);
      } else if (contractName.includes('Permanent') || contractName.includes('Epix') || contractName.includes('Oracle')) {
        index.summary.permanentSystem.push(contractName);
      }
    }
  }
  
  const indexPath = `${abiDir}/../abi-index.json`;
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
  console.log(`📊 ABI index saved to: ${indexPath}`);
  
  return index;
}

function createReadme(abiDir, index) {
  const readme = `# Contract ABIs and Artifacts

This directory contains extracted ABIs and contract information for easy integration.

## Directory Structure

\`\`\`
build/artifacts/
├── abis/                    # Contract ABIs
├── interfaces/              # Interface ABIs  
├── deployments/             # Deployment records
├── abi-index.json          # Complete ABI index
└── README.md               # This file
\`\`\`

## Available Contracts

### Core ENS Contracts (${index.summary.coreENS.length})
${index.summary.coreENS.map(name => `- **${name}**: \`abis/${name}.abi.json\``).join('\n')}

### Permanent System Contracts (${index.summary.permanentSystem.length})
${index.summary.permanentSystem.map(name => `- **${name}**: \`abis/${name}.abi.json\``).join('\n')}

### Interfaces (${index.summary.interfaces.length})
${index.summary.interfaces.map(name => `- **${name}**: \`interfaces/${name}.abi.json\``).join('\n')}

## Usage

### JavaScript/TypeScript
\`\`\`javascript
import fs from 'fs';

// Load ABI
const abi = JSON.parse(fs.readFileSync('build/artifacts/abis/PremiumPriceOracle.abi.json', 'utf8'));

// Use with ethers.js
const contract = new ethers.Contract(address, abi, signer);
\`\`\`

### Load All ABIs
\`\`\`javascript
const index = JSON.parse(fs.readFileSync('build/artifacts/abi-index.json', 'utf8'));
console.log('Available contracts:', Object.keys(index.contracts));
\`\`\`

## Files

- **\`.abi.json\`**: Pure ABI array for contract interaction
- **\`.info.json\`**: Contract metadata and information
- **\`abi-index.json\`**: Complete index of all available contracts

Generated on: ${new Date().toISOString()}
`;

  const readmePath = `${abiDir}/../README.md`;
  fs.writeFileSync(readmePath, readme);
  console.log(`📖 README created: ${readmePath}`);
}

async function main() {
  try {
    console.log(`🎯 Starting ABI extraction...\n`);
    
    // Create directories
    const { abiDir, interfacesDir } = createABIDirectory();
    
    // Extract ABIs
    console.log(`📦 Extracting ABIs for ${IMPORTANT_CONTRACTS.length} contracts...\n`);
    const extractedContracts = [];
    
    for (const contractName of IMPORTANT_CONTRACTS) {
      console.log(`🔍 Processing ${contractName}...`);
      const contractData = extractABI(contractName);
      
      if (contractData) {
        saveABI(contractData, abiDir, interfacesDir);
        extractedContracts.push(contractData);
      }
      
      console.log('');
    }
    
    // Create index
    console.log(`📊 Creating ABI index...`);
    const index = createABIIndex(extractedContracts, abiDir);
    
    // Create README
    console.log(`📖 Creating documentation...`);
    createReadme(abiDir, index);
    
    console.log(`
🎉 ABI Extraction Complete!
===========================

📊 Summary:
   ✅ Extracted: ${extractedContracts.length} contracts
   📁 ABIs saved to: build/artifacts/abis/
   🔗 Interfaces saved to: build/artifacts/interfaces/
   📋 Index created: build/artifacts/abi-index.json
   📖 Documentation: build/artifacts/README.md

🎯 Next Steps:
   1. Use ABIs for frontend integration
   2. Reference abi-index.json for available contracts
   3. Check README.md for usage examples
`);
    
  } catch (error) {
    console.error('❌ ABI extraction failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
