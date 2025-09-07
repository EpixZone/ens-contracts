#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

console.log(`
🗂️  Artifacts Organization Script
=================================

This script organizes all deployment files and ABIs into the artifacts folder.
`);

function moveDeploymentFiles() {
  console.log(`📁 Moving deployment files to new structure...`);

  // Find all deployment files in root and old artifacts location
  const deploymentFiles = [];

  // Check root directory
  const rootFiles = fs.readdirSync('.')
    .filter(file =>
      file.startsWith('deployment-') &&
      file.endsWith('.json') &&
      !file.includes('node_modules')
    )
    .map(file => ({ source: file, isRoot: true }));

  deploymentFiles.push(...rootFiles);

  // Check old artifacts location
  const oldDeploymentsDir = 'build/artifacts/deployments';
  if (fs.existsSync(oldDeploymentsDir)) {
    const oldFiles = fs.readdirSync(oldDeploymentsDir)
      .filter(file => file.startsWith('deployment-') && file.endsWith('.json'))
      .map(file => ({ source: `${oldDeploymentsDir}/${file}`, isRoot: false }));

    deploymentFiles.push(...oldFiles);
  }

  let movedCount = 0;

  for (const { source, isRoot } of deploymentFiles) {
    try {
      // Determine network from filename or content
      let networkName = 'unknown';

      try {
        const content = JSON.parse(fs.readFileSync(source, 'utf8'));
        networkName = content.network || 'unknown';
      } catch (error) {
        // Try to extract from filename
        const match = source.match(/deployment-.*?-(epix_testnet|epix_mainnet)/);
        if (match) {
          networkName = match[1];
        }
      }

      // Ensure target directory exists
      const targetDir = `deployments/${networkName}`;
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
        console.log(`   📂 Created: ${targetDir}`);
      }

      const filename = path.basename(source);
      const targetPath = `${targetDir}/${filename}`;

      // Check if target already exists
      if (fs.existsSync(targetPath)) {
        console.log(`   ⏭️  ${filename} already exists in ${targetDir}, skipping`);
        continue;
      }

      if (isRoot) {
        fs.renameSync(source, targetPath);
      } else {
        fs.copyFileSync(source, targetPath);
        fs.unlinkSync(source); // Remove from old location
      }

      console.log(`   ✅ Moved: ${filename} → ${targetPath}`);
      movedCount++;

    } catch (error) {
      console.log(`   ❌ Failed to move ${source}: ${error.message}`);
    }
  }

  console.log(`   📊 Moved ${movedCount} deployment files\n`);
  return movedCount;
}

function moveWebConfigFiles() {
  console.log(`🌐 Moving web config files...`);
  
  // Ensure target directory exists
  const configDir = 'build/artifacts/configs';
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
    console.log(`   📂 Created: ${configDir}`);
  }
  
  // Find all web config files in root
  const configFiles = fs.readdirSync('.')
    .filter(file => 
      file.startsWith('web-config-') && 
      file.endsWith('.json')
    );
  
  let movedCount = 0;
  
  for (const file of configFiles) {
    try {
      const sourcePath = file;
      const targetPath = `${configDir}/${file}`;
      
      // Check if target already exists
      if (fs.existsSync(targetPath)) {
        console.log(`   ⏭️  ${file} already exists in artifacts, skipping`);
        continue;
      }
      
      fs.renameSync(sourcePath, targetPath);
      console.log(`   ✅ Moved: ${file} → ${targetPath}`);
      movedCount++;
      
    } catch (error) {
      console.log(`   ❌ Failed to move ${file}: ${error.message}`);
    }
  }
  
  console.log(`   📊 Moved ${movedCount} config files\n`);
  return movedCount;
}

function createArtifactsIndex() {
  console.log(`📋 Creating artifacts index...`);
  
  const artifactsDir = 'build/artifacts';
  const index = {
    createdAt: new Date().toISOString(),
    structure: {
      contracts: 'build/artifacts/contracts/',
      abis: 'build/artifacts/abis/',
      interfaces: 'build/artifacts/interfaces/',
      deployments: 'build/artifacts/deployments/',
      configs: 'build/artifacts/configs/'
    },
    files: {
      deployments: [],
      configs: [],
      abis: [],
      interfaces: []
    }
  };
  
  // Scan deployments
  const deploymentsDir = `${artifactsDir}/deployments`;
  if (fs.existsSync(deploymentsDir)) {
    index.files.deployments = fs.readdirSync(deploymentsDir)
      .filter(file => file.endsWith('.json'))
      .map(file => ({
        name: file,
        path: `deployments/${file}`,
        size: fs.statSync(`${deploymentsDir}/${file}`).size
      }));
  }
  
  // Scan configs
  const configsDir = `${artifactsDir}/configs`;
  if (fs.existsSync(configsDir)) {
    index.files.configs = fs.readdirSync(configsDir)
      .filter(file => file.endsWith('.json'))
      .map(file => ({
        name: file,
        path: `configs/${file}`,
        size: fs.statSync(`${configsDir}/${file}`).size
      }));
  }
  
  // Scan ABIs
  const abisDir = `${artifactsDir}/abis`;
  if (fs.existsSync(abisDir)) {
    index.files.abis = fs.readdirSync(abisDir)
      .filter(file => file.endsWith('.json'))
      .map(file => ({
        name: file,
        path: `abis/${file}`,
        size: fs.statSync(`${abisDir}/${file}`).size
      }));
  }
  
  // Scan interfaces
  const interfacesDir = `${artifactsDir}/interfaces`;
  if (fs.existsSync(interfacesDir)) {
    index.files.interfaces = fs.readdirSync(interfacesDir)
      .filter(file => file.endsWith('.json'))
      .map(file => ({
        name: file,
        path: `interfaces/${file}`,
        size: fs.statSync(`${interfacesDir}/${file}`).size
      }));
  }
  
  const indexPath = `${artifactsDir}/artifacts-index.json`;
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
  
  console.log(`   ✅ Index created: ${indexPath}`);
  console.log(`   📊 Deployments: ${index.files.deployments.length}`);
  console.log(`   📊 Configs: ${index.files.configs.length}`);
  console.log(`   📊 ABIs: ${index.files.abis.length}`);
  console.log(`   📊 Interfaces: ${index.files.interfaces.length}\n`);
  
  return index;
}

function updateGitignore() {
  console.log(`📝 Updating .gitignore...`);
  
  const gitignorePath = '.gitignore';
  let gitignoreContent = '';
  
  if (fs.existsSync(gitignorePath)) {
    gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
  }
  
  // Remove old entries for deployment files in root
  gitignoreContent = gitignoreContent.replace(/^deployment-.*\.json\n?/gm, '');
  gitignoreContent = gitignoreContent.replace(/^web-config-.*\.json\n?/gm, '');
  
  // Ensure build/ is ignored (should already be there)
  if (!gitignoreContent.includes('build/')) {
    gitignoreContent += '\n# Build artifacts\nbuild/\n';
  }
  
  // Add specific note about deployment files
  if (!gitignoreContent.includes('# Deployment files are in build/artifacts/deployments/')) {
    gitignoreContent += '\n# Deployment files are in build/artifacts/deployments/\n# Config files are in build/artifacts/configs/\n';
  }
  
  fs.writeFileSync(gitignorePath, gitignoreContent);
  console.log(`   ✅ Updated .gitignore\n`);
}

async function main() {
  try {
    console.log(`🎯 Starting artifacts organization...\n`);
    
    // Move deployment files
    const deploymentsMoved = moveDeploymentFiles();
    
    // Move config files
    const configsMoved = moveWebConfigFiles();
    
    // Extract ABIs if not already done
    console.log(`📦 Extracting ABIs...`);
    try {
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);
      
      await execAsync('node extract-abis.mjs');
      console.log(`   ✅ ABIs extracted\n`);
    } catch (error) {
      console.log(`   ⚠️  ABI extraction failed: ${error.message}\n`);
    }
    
    // Create index
    const index = createArtifactsIndex();
    
    // Update gitignore
    updateGitignore();
    
    console.log(`
🎉 Artifacts Organization Complete!
===================================

📁 Organized Structure:
   build/artifacts/
   ├── contracts/           # Compiled contract artifacts
   ├── abis/               # Contract ABIs for integration
   ├── interfaces/         # Interface ABIs
   ├── deployments/        # Deployment records
   ├── configs/            # Web configuration files
   ├── artifacts-index.json # Complete file index
   ├── abi-index.json      # ABI index
   └── README.md           # Documentation

📊 Files Organized:
   📦 Deployments: ${index.files.deployments.length}
   🌐 Configs: ${index.files.configs.length}
   🔗 ABIs: ${index.files.abis.length}
   📋 Interfaces: ${index.files.interfaces.length}

🎯 All deployment files and ABIs are now properly organized in build/artifacts/
`);
    
  } catch (error) {
    console.error('❌ Organization failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
