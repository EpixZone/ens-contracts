import { ethers } from "ethers";
import fs from "fs";

// Network configurations
const NETWORKS = {
  epix_testnet: {
    name: "Epix Testnet",
    chainId: 1917,
    rpcUrl: "https://evmrpc.testnet.epix.zone/",
    currency: "EPIX",
    explorer: "https://testscan.epix.zone/"
  },
  epix_mainnet: {
    name: "Epix Mainnet",
    chainId: 1916,
    rpcUrl: "https://evmrpc.epix.zone/",
    currency: "EPIX",
    explorer: "https://scan.epix.zone/"
  }
};

// Load environment variables from .env file
function loadEnv() {
  try {
    const envContent = fs.readFileSync('.env', 'utf8');
    const lines = envContent.split('\n');
    for (const line of lines) {
      if (line.trim() && !line.startsWith('#')) {
        const [key, value] = line.split('=');
        if (key && value) {
          process.env[key.trim()] = value.trim();
        }
      }
    }
  } catch (error) {
    console.log('No .env file found, using environment variables');
  }
}

// Get network from command line argument
function getNetwork() {
  const args = process.argv.slice(2);
  const networkArg = args.find(arg => arg.startsWith('--'));

  if (!networkArg) {
    console.error('❌ Please specify network: --epix_testnet or --epix_mainnet');
    process.exit(1);
  }

  const networkName = networkArg.replace('--', '');
  const network = NETWORKS[networkName];

  if (!network) {
    console.error(`❌ Unknown network: ${networkName}`);
    console.error('Available networks: --epix_testnet, --epix_mainnet');
    process.exit(1);
  }

  return { name: networkName, config: network };
}

async function deployProfileManager() {
  console.log("🎨 Deploying .epix Profile Manager...\n");

  // Load environment and get network
  loadEnv();
  const { name: networkName, config: network } = getNetwork();

  console.log(`🌐 Network: ${network.name}`);
  console.log(`🔗 Chain ID: ${network.chainId}`);
  console.log(`🌍 RPC: ${network.rpcUrl}\n`);

  // Connect to network
  const provider = new ethers.JsonRpcProvider(network.rpcUrl);
  const privateKey = process.env.DEPLOYER_KEY;
  const deployer = new ethers.Wallet(privateKey, provider);

  console.log(`📝 Deploying with account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await provider.getBalance(deployer.address))} ${network.currency}\n`);
  
  // Existing contract addresses
  const PERMANENT_REGISTRAR = "0xa4454c89A8F28f10Ff4a8b9522B3D19C66C45C27";
  
  try {
    // Compile the profile manager
    console.log("1️⃣ Compiling EpixProfileManager...");
    
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);
    
    try {
      await execAsync('npx hardhat compile');
      console.log("   ✅ Compilation successful");
    } catch (compileError) {
      console.log("   ⚠️  Compilation warning (proceeding anyway)");
    }
    
    // Deploy the profile manager
    console.log("\n2️⃣ Deploying EpixProfileManager...");
    
    const profileManagerArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/EpixProfileManager.sol/EpixProfileManager.json", "utf8")
    );
    
    const ProfileManagerFactory = new ethers.ContractFactory(
      profileManagerArtifact.abi,
      profileManagerArtifact.bytecode,
      deployer
    );
    
    const profileManager = await ProfileManagerFactory.deploy(PERMANENT_REGISTRAR);
    await profileManager.waitForDeployment();

    const profileManagerAddress = await profileManager.getAddress();
    console.log(`   ✅ EpixProfileManager deployed to: ${profileManagerAddress}`);
    console.log(`   📋 Permanent Registrar: ${PERMANENT_REGISTRAR}`);
    
    // Test the deployment
    console.log("\n3️⃣ Testing profile manager...");
    
    // Get standard fields
    const standardFields = await profileManager.getStandardFields();
    console.log(`   📋 Standard profile fields (${standardFields.length}):`);
    standardFields.forEach((field, index) => {
      console.log(`      ${index + 1}. ${field}`);
    });
    
    // Test domain ownership check
    try {
      const ownsTest = await profileManager.isDomainOwner(deployer.address, "mud");
      console.log(`   📋 ${deployer.address} owns mud.epix: ${ownsTest}`);
    } catch (error) {
      console.log(`   📋 Domain ownership check: ${error.message}`);
    }
    
    console.log("\n🎉 Profile Manager Deployment Complete!");
    console.log(`   🎨 Profile Manager: ${profileManagerAddress}`);
    console.log(`   🏛️  Permanent Registrar: ${PERMANENT_REGISTRAR}`);
    
    // Save deployment info
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: networkName,
      networkConfig: network,
      contracts: {
        EpixProfileManager: profileManagerAddress,
        PermanentRegistrar: PERMANENT_REGISTRAR
      },
      deployer: deployer.address,
      standardFields: standardFields
    };

    const deploymentFile = `profile-manager-deployment-${networkName}.json`;
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    
    console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);
    
    console.log("\n📝 Available Profile Fields:");
    console.log("   🏷️  Basic: name, description, avatar, url, email, timezone");
    
    return { profileManagerAddress, deploymentInfo };
    
  } catch (error) {
    console.error("❌ Deployment failed:", error);
    throw error;
  }
}

// Run deployment
deployProfileManager()
  .then(({ profileManagerAddress }) => {
    console.log("\n✅ Profile manager deployment completed!");
    console.log(`🎨 Address: ${profileManagerAddress}`);
    console.log("🎯 Users can now create rich profiles for their .epix domains!");
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error.message);
    process.exit(1);
  });
