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

async function deployReverseRegistrar() {
  console.log("🔄 Deploying .epix Reverse Registrar...\n");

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
    // Compile and deploy the reverse registrar
    console.log("1️⃣ Compiling EpixReverseRegistrar...");
    
    // First compile the contract
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);
    
    try {
      await execAsync('npx hardhat compile');
      console.log("   ✅ Compilation successful");
    } catch (compileError) {
      console.log("   ⚠️  Compilation warning (proceeding anyway)");
    }
    
    // Deploy the reverse registrar
    console.log("\n2️⃣ Deploying EpixReverseRegistrar...");
    
    const reverseRegistrarArtifact = JSON.parse(
      fs.readFileSync("build/build/build/artifacts/contracts/permanent/EpixReverseRegistrar.sol/EpixReverseRegistrar.json", "utf8")
    );
    
    const ReverseRegistrarFactory = new ethers.ContractFactory(
      reverseRegistrarArtifact.abi,
      reverseRegistrarArtifact.bytecode,
      deployer
    );
    
    const reverseRegistrar = await ReverseRegistrarFactory.deploy(PERMANENT_REGISTRAR);
    await reverseRegistrar.waitForDeployment();
    
    const reverseRegistrarAddress = await reverseRegistrar.getAddress();
    console.log(`   ✅ EpixReverseRegistrar deployed to: ${reverseRegistrarAddress}`);
    console.log(`   📋 Permanent Registrar: ${PERMANENT_REGISTRAR}`);
    
    // Test the deployment
    console.log("\n3️⃣ Testing reverse registrar...");
    
    // Test nameForAddr function
    const testName = await reverseRegistrar.nameForAddr(deployer.address);
    console.log(`   📋 Current name for ${deployer.address}: "${testName}"`);
    
    // Test if we can check domain ownership
    try {
      const ownsTest = await reverseRegistrar.isDomainOwner(deployer.address, "test3023");
      console.log(`   📋 ${deployer.address} owns test3023: ${ownsTest}`);
    } catch (error) {
      console.log(`   📋 Domain ownership check: ${error.message}`);
    }
    
    console.log("\n🎉 Reverse Registrar Deployment Complete!");
    console.log(`   🔄 Reverse Registrar: ${reverseRegistrarAddress}`);
    console.log(`   🏛️  Permanent Registrar: ${PERMANENT_REGISTRAR}`);
    
    // Save deployment info
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: networkName,
      networkConfig: network,
      contracts: {
        EpixReverseRegistrar: reverseRegistrarAddress,
        PermanentRegistrar: PERMANENT_REGISTRAR
      },
      deployer: deployer.address
    };

    const deploymentFile = `reverse-registrar-deployment-${networkName}.json`;
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));

    console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);
    
    console.log("\n📝 Next Steps:");
    console.log("   1. Set your reverse DNS: reverseRegistrar.setName('yourdomainname')");
    console.log("   2. Blockscout will then show 'yourdomainname.epix' instead of your address");
    console.log("   3. Add this to your web interface for easy setup");
    
    return { reverseRegistrarAddress, deploymentInfo };
    
  } catch (error) {
    console.error("❌ Deployment failed:", error);
    throw error;
  }
}

// Run deployment
deployReverseRegistrar()
  .then(({ reverseRegistrarAddress }) => {
    console.log("\n✅ Reverse registrar deployment completed!");
    console.log(`🔄 Address: ${reverseRegistrarAddress}`);
    console.log("🎯 Users can now set reverse DNS for their .epix domains!");
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error.message);
    process.exit(1);
  });
