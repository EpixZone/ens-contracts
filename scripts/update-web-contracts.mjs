#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

/**
 * Updates contract addresses in epix-domains.html from deployment files
 * Usage: node scripts/update-web-contracts.mjs [network]
 */

const NETWORKS = {
    'epix_testnet': 'testnet',
    'epix_mainnet': 'mainnet'
};

function updateWebContracts(network) {
    console.log(`\n🔄 Updating web contracts for ${network}...`);
    
    // Read latest deployment
    const deploymentPath = `deployments/${network}/latest-deployment.json`;
    if (!fs.existsSync(deploymentPath)) {
        console.log(`❌ No deployment found for ${network} at ${deploymentPath}`);
        return false;
    }
    
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    const contracts = deployment.contracts;
    
    // Map contract names to web config names
    const contractMapping = {
        'PremiumPermanentRegistrar': 'registrarAddress',
        'EpixReverseRegistrar': 'reverseRegistrarAddress', 
        'EpixProfileManager': 'profileManagerAddress',
        'PremiumPriceOracle': 'priceOracleAddress'
    };
    
    // Extract contract addresses
    const webContracts = {};
    for (const [deploymentName, webName] of Object.entries(contractMapping)) {
        if (contracts[deploymentName]) {
            webContracts[webName] = contracts[deploymentName];
        }
    }
    
    console.log(`📦 Found contracts:`, webContracts);
    
    // Read HTML file
    const htmlPath = 'epix-domains.html';
    if (!fs.existsSync(htmlPath)) {
        console.log(`❌ HTML file not found: ${htmlPath}`);
        return false;
    }
    
    let htmlContent = fs.readFileSync(htmlPath, 'utf8');
    
    // Get network key for HTML
    const networkKey = NETWORKS[network];
    if (!networkKey) {
        console.log(`❌ Unknown network: ${network}`);
        return false;
    }
    
    // Update contract addresses in the HTML
    let updated = false;
    
    // Find the network configuration section
    const networkRegex = new RegExp(
        `(${networkKey}:\\s*{[^}]*contracts:\\s*{)([^}]*)(}[^}]*})`,
        'gs'
    );
    
    htmlContent = htmlContent.replace(networkRegex, (match, before, contractsSection, after) => {
        console.log(`🔍 Found ${networkKey} network section`);
        
        // Update each contract address
        let newContractsSection = contractsSection;
        
        for (const [webName, address] of Object.entries(webContracts)) {
            const contractRegex = new RegExp(
                `(${webName}:\\s*['"])([^'"]*)(['"])`,
                'g'
            );
            
            const oldSection = newContractsSection;
            newContractsSection = newContractsSection.replace(contractRegex, (match, before, oldAddress, after) => {
                if (oldAddress !== address) {
                    console.log(`  ✅ ${webName}: ${oldAddress} → ${address}`);
                    updated = true;
                    return `${before}${address}${after}`;
                } else {
                    console.log(`  ⏭️  ${webName}: ${address} (no change)`);
                    return match;
                }
            });
            
            // If contract wasn't found, it might be set to null/zero address
            if (oldSection === newContractsSection && address !== '0x0000000000000000000000000000000000000000') {
                console.log(`  ⚠️  ${webName} not found in HTML, might need manual update`);
            }
        }
        
        return before + newContractsSection + after;
    });
    
    if (!updated) {
        console.log(`ℹ️  No contract addresses needed updating for ${networkKey}`);
        return true;
    }
    
    // Write updated HTML
    fs.writeFileSync(htmlPath, htmlContent, 'utf8');
    console.log(`✅ Updated ${htmlPath} with new contract addresses`);
    
    return true;
}

function main() {
    const args = process.argv.slice(2);
    const network = args[0];
    
    console.log(`\n🌐 Web Contract Updater`);
    console.log(`========================`);
    
    if (!network) {
        console.log(`\nUpdating all networks...`);
        
        let success = true;
        for (const net of Object.keys(NETWORKS)) {
            if (!updateWebContracts(net)) {
                success = false;
            }
        }
        
        if (success) {
            console.log(`\n🎉 All networks updated successfully!`);
        } else {
            console.log(`\n⚠️  Some networks failed to update`);
            process.exit(1);
        }
    } else {
        if (!NETWORKS[network]) {
            console.log(`❌ Unknown network: ${network}`);
            console.log(`Available networks: ${Object.keys(NETWORKS).join(', ')}`);
            process.exit(1);
        }
        
        if (updateWebContracts(network)) {
            console.log(`\n🎉 ${network} updated successfully!`);
        } else {
            console.log(`\n❌ Failed to update ${network}`);
            process.exit(1);
        }
    }
    
    console.log(`\n📝 Next steps:`);
    console.log(`   1. Test the web interface with new contracts`);
    console.log(`   2. Verify contract addresses are correct`);
    console.log(`   3. Deploy updated HTML to web server`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
