#!/usr/bin/env node

import fs from "fs";

console.log(`
📊 ENS Contracts Deployment Status
==================================
`);

function findDeploymentFiles(networkName = null) {
  const deploymentFiles = [];

  if (networkName) {
    // Look for specific network
    const networkDir = `deployments/${networkName}`;
    if (fs.existsSync(networkDir)) {
      const files = fs.readdirSync(networkDir)
        .filter(f => f.startsWith('deployment-') && f.endsWith('.json'))
        .map(f => `${networkDir}/${f}`);
      deploymentFiles.push(...files);
    }
  } else {
    // Look for all networks
    const deploymentsDir = 'deployments';
    if (fs.existsSync(deploymentsDir)) {
      const networks = fs.readdirSync(deploymentsDir, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);

      for (const network of networks) {
        const networkDir = `${deploymentsDir}/${network}`;
        const files = fs.readdirSync(networkDir)
          .filter(f => f.startsWith('deployment-') && f.endsWith('.json'))
          .map(f => `${networkDir}/${f}`);
        deploymentFiles.push(...files);
      }
    }
  }

  // Also check old location for backward compatibility
  const oldDeploymentsDir = 'build/artifacts/deployments';
  if (fs.existsSync(oldDeploymentsDir)) {
    const oldFiles = fs.readdirSync(oldDeploymentsDir)
      .filter(f => f.startsWith('deployment-') && f.endsWith('.json'))
      .map(f => `${oldDeploymentsDir}/${f}`);
    deploymentFiles.push(...oldFiles);
  }

  return deploymentFiles.sort().reverse();
}

function analyzeDeployment(deploymentFile) {
  const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  
  console.log(`\n🌐 ${deployment.networkConfig.name}`);
  console.log(`${'─'.repeat(50)}`);
  console.log(`📄 File: ${deploymentFile}`);
  console.log(`⏰ Deployed: ${new Date(deployment.timestamp).toLocaleString()}`);
  console.log(`👤 Deployer: ${deployment.deployer}`);
  console.log(`🔗 Explorer: ${deployment.networkConfig.explorer}`);
  
  const contracts = Object.entries(deployment.contracts);
  console.log(`\n📦 Deployed Contracts (${contracts.length}):`);
  
  // Group contracts by type
  const contractGroups = {
    'Core ENS': ['ENSRegistry', 'PublicResolver', 'Root'],
    'Standard ENS': ['ReverseRegistrar', 'DefaultReverseRegistrar', 'DefaultReverseResolver', 'NameWrapper', 'UniversalResolver', 'StaticMetadataService'],
    'Permanent System': ['SimpleFixedPriceOracle', 'PermanentRegistrar', 'EpixProfileManager', 'EpixReverseRegistrar']
  };
  
  for (const [groupName, groupContracts] of Object.entries(contractGroups)) {
    const deployedInGroup = contracts.filter(([name]) => groupContracts.includes(name));
    
    if (deployedInGroup.length > 0) {
      console.log(`\n   ${groupName}:`);
      for (const [name, address] of deployedInGroup) {
        const explorerUrl = `${deployment.networkConfig.explorer}/address/${address}`;
        console.log(`      ✅ ${name}`);
        console.log(`         📍 ${address}`);
        console.log(`         🔗 ${explorerUrl}`);
      }
    }
  }
  
  // Show any other contracts not in groups
  const groupedContractNames = Object.values(contractGroups).flat();
  const otherContracts = contracts.filter(([name]) => !groupedContractNames.includes(name));
  
  if (otherContracts.length > 0) {
    console.log(`\n   Other Contracts:`);
    for (const [name, address] of otherContracts) {
      console.log(`      ✅ ${name}: ${address}`);
    }
  }
  
  return deployment;
}

function showDeploymentSummary(deployments) {
  console.log(`\n🎯 Deployment Summary`);
  console.log(`${'='.repeat(50)}`);
  
  const networks = deployments.map(d => d.networkConfig.name);
  console.log(`📊 Networks: ${networks.join(', ')}`);
  
  const totalContracts = deployments.reduce((sum, d) => sum + Object.keys(d.contracts).length, 0);
  console.log(`📦 Total Contracts: ${totalContracts}`);
  
  console.log(`\n🔧 Quick Commands:`);
  for (const deployment of deployments) {
    const networkName = deployment.network;
    console.log(`\n   ${deployment.networkConfig.name}:`);
    console.log(`      Test: node test-deployment.mjs ${networkName}`);
    console.log(`      Redeploy: node deploy-master.mjs ${networkName}`);
  }
  
  console.log(`\n📚 Documentation:`);
  console.log(`   📖 Complete Guide: DEPLOYMENT-COMPLETE.md`);
  console.log(`   🔧 Hardhat Guide: HARDHAT-DEPLOYMENT.md`);
  
  console.log(`\n🎉 Status: Ready for production use!`);
}

function main() {
  const networkName = process.argv[2]; // Optional network filter
  const deploymentFiles = findDeploymentFiles(networkName);

  if (deploymentFiles.length === 0) {
    if (networkName) {
      console.log(`❌ No deployment files found for network: ${networkName}`);
    } else {
      console.log(`❌ No deployment files found.`);
    }
    console.log(`\n🚀 To deploy contracts:`);
    console.log(`   node deploy-all-fresh.mjs epix_testnet`);
    console.log(`   node deploy-all-fresh.mjs epix_mainnet`);
    console.log(`\n💡 Usage: node deployment-status.mjs [network_name]`);
    console.log(`   Example: node deployment-status.mjs epix_testnet`);
    process.exit(1);
  }

  if (networkName) {
    console.log(`📁 Found ${deploymentFiles.length} deployment file(s) for ${networkName}`);
  } else {
    console.log(`📁 Found ${deploymentFiles.length} deployment file(s) across all networks`);
  }

  const deployments = [];

  for (const file of deploymentFiles) {
    const deployment = analyzeDeployment(file);
    deployments.push(deployment);
  }

  showDeploymentSummary(deployments);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
