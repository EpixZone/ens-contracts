#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

console.log(`
📦 Artifacts Migration Script
============================

This script moves artifacts to a dedicated build directory and updates all references.
`);

const OLD_ARTIFACTS_PATH = './artifacts';
const NEW_ARTIFACTS_PATH = './build/artifacts';
const OLD_CACHE_PATH = './cache';
const NEW_CACHE_PATH = './build/cache';

function moveDirectory(oldPath, newPath) {
  if (!fs.existsSync(oldPath)) {
    console.log(`⏭️  ${oldPath} doesn't exist, skipping...`);
    return;
  }

  console.log(`📁 Moving ${oldPath} to ${newPath}...`);
  
  // Create new directory structure
  const newDir = path.dirname(newPath);
  if (!fs.existsSync(newDir)) {
    fs.mkdirSync(newDir, { recursive: true });
    console.log(`   📂 Created directory: ${newDir}`);
  }

  // Move the directory
  if (fs.existsSync(newPath)) {
    console.log(`   🗑️  Removing existing ${newPath}...`);
    fs.rmSync(newPath, { recursive: true, force: true });
  }

  fs.renameSync(oldPath, newPath);
  console.log(`   ✅ Moved ${oldPath} to ${newPath}`);
}

function updateFileReferences(filePath, oldPattern, newPattern) {
  if (!fs.existsSync(filePath)) {
    return false;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  const originalContent = content;
  
  // Replace all occurrences
  content = content.replace(new RegExp(oldPattern, 'g'), newPattern);
  
  if (content !== originalContent) {
    fs.writeFileSync(filePath, content);
    console.log(`   ✅ Updated ${filePath}`);
    return true;
  }
  
  return false;
}

function updateAllReferences() {
  console.log(`\n🔄 Updating artifact references in scripts...`);
  
  const filesToUpdate = [
    'deploy-all-contracts.mjs',
    'deploy-master.mjs', 
    'test-deployment.mjs',
    'deploy-test-simple.mjs',
    'deploy-epix-complete.mjs',
    'deploy-permanent-only.mjs',
    'deploy-profile-manager.mjs',
    'deploy-reverse-registrar.mjs'
  ];

  let updatedCount = 0;

  for (const file of filesToUpdate) {
    console.log(`🔍 Checking ${file}...`);
    
    const updated = updateFileReferences(
      file,
      'artifacts/',
      'build/artifacts/'
    );
    
    if (updated) {
      updatedCount++;
    } else {
      console.log(`   ⏭️  No changes needed in ${file}`);
    }
  }

  // Update deployment scripts in deploy/ directory
  console.log(`\n🔍 Checking deployment scripts...`);
  
  function updateDeployDirectory(dir) {
    if (!fs.existsSync(dir)) return;
    
    const files = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const file of files) {
      const fullPath = path.join(dir, file.name);
      
      if (file.isDirectory()) {
        updateDeployDirectory(fullPath);
      } else if (file.name.endsWith('.ts') || file.name.endsWith('.mjs')) {
        const updated = updateFileReferences(
          fullPath,
          'artifacts/',
          'build/artifacts/'
        );
        if (updated) updatedCount++;
      }
    }
  }
  
  updateDeployDirectory('deploy');

  console.log(`\n📊 Updated ${updatedCount} files with new artifact paths`);
}

function updateGitignore() {
  console.log(`\n📝 Updating .gitignore...`);
  
  const gitignorePath = '.gitignore';
  let gitignoreContent = '';
  
  if (fs.existsSync(gitignorePath)) {
    gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
  }
  
  // Remove old entries
  gitignoreContent = gitignoreContent.replace(/^artifacts\/?\n?/gm, '');
  gitignoreContent = gitignoreContent.replace(/^cache\/?\n?/gm, '');
  
  // Add new entries
  if (!gitignoreContent.includes('build/')) {
    gitignoreContent += '\n# Build artifacts\nbuild/\n';
    console.log(`   ✅ Added build/ to .gitignore`);
  }
  
  fs.writeFileSync(gitignorePath, gitignoreContent);
}

function createBuildStructure() {
  console.log(`\n🏗️  Creating build directory structure...`);
  
  const buildDir = './build';
  if (!fs.existsSync(buildDir)) {
    fs.mkdirSync(buildDir, { recursive: true });
    console.log(`   📂 Created ${buildDir}`);
  }
  
  // Create README in build directory
  const buildReadme = `# Build Directory

This directory contains compiled artifacts and cache files.

## Structure
- \`artifacts/\` - Compiled contract artifacts (ABIs, bytecode, etc.)
- \`cache/\` - Compilation cache files

## Note
This directory is automatically generated during compilation and should not be committed to version control.
`;

  fs.writeFileSync(path.join(buildDir, 'README.md'), buildReadme);
  console.log(`   📄 Created build/README.md`);
}

function cleanupOldDirectories() {
  console.log(`\n🧹 Cleaning up old directories...`);
  
  // Remove old artifacts and cache if they still exist (empty)
  for (const dir of [OLD_ARTIFACTS_PATH, OLD_CACHE_PATH]) {
    if (fs.existsSync(dir)) {
      try {
        fs.rmdirSync(dir); // Only removes if empty
        console.log(`   🗑️  Removed empty ${dir}`);
      } catch (error) {
        console.log(`   ⚠️  ${dir} not empty, leaving it`);
      }
    }
  }
}

async function main() {
  try {
    console.log(`🎯 Starting artifacts migration...\n`);
    
    // Step 1: Create build structure
    createBuildStructure();
    
    // Step 2: Move artifacts and cache
    moveDirectory(OLD_ARTIFACTS_PATH, NEW_ARTIFACTS_PATH);
    moveDirectory(OLD_CACHE_PATH, NEW_CACHE_PATH);
    
    // Step 3: Update all file references
    updateAllReferences();
    
    // Step 4: Update .gitignore
    updateGitignore();
    
    // Step 5: Cleanup
    cleanupOldDirectories();
    
    console.log(`
🎉 Migration Complete!
======================

✅ Artifacts moved to: ${NEW_ARTIFACTS_PATH}
✅ Cache moved to: ${NEW_CACHE_PATH}
✅ All script references updated
✅ .gitignore updated
✅ Build directory structure created

Next steps:
1. Recompile contracts: npx hardhat compile
2. Test deployment: node deploy-master.mjs epix_testnet
3. Verify everything works correctly

The build/ directory structure:
build/
├── artifacts/     # Contract artifacts (ABIs, bytecode)
├── cache/         # Compilation cache
└── README.md      # Documentation
`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
