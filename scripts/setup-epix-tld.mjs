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

async function setupEpixTLD() {
  console.log("🔧 Setting up .epix TLD ownership...\n");

  // Load environment and get network
  loadEnv();
  const { name: networkName, config: network } = getNetwork();

  console.log(`🌐 Network: ${network.name}`);
  console.log(`🔗 Chain ID: ${network.chainId}`);
  console.log(`🌍 RPC: ${network.rpcUrl}\n`);

  // Connect to network
  const provider = new ethers.JsonRpcProvider(network.rpcUrl);
  const privateKey = process.env.DEPLOYER_KEY;

  if (!privateKey) {
    throw new Error("DEPLOYER_KEY not found in environment variables");
  }

  const deployer = new ethers.Wallet(privateKey, provider);
  console.log(`📝 Setting up with account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await provider.getBalance(deployer.address))} EPIX\n`);
  
  // Contract addresses from deployment
  const ROOT_CONTRACT = "0x61cfd018bef396843be5761655a6f327ecc29dbc";
  const REGISTRAR_ADDRESS = "0x92BFD392A7B13A9bF9F7698316023F35F4d24150";
  
  try {
    // Connect to Root contract
    const rootABI = [
      "function setSubnodeOwner(bytes32 node, bytes32 label, address owner) external",
      "function owner() view returns (address)"
    ];
    
    const rootContract = new ethers.Contract(ROOT_CONTRACT, rootABI, deployer);
    
    // Check current root owner
    const rootOwner = await rootContract.owner();
    console.log(`📋 Root contract owner: ${rootOwner}`);
    console.log(`📋 Current deployer: ${deployer.address}`);
    
    if (rootOwner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("⚠️  Warning: You are not the root owner. TLD setup may fail.");
      console.log("   The root owner needs to call this function.");
    }
    
    // Calculate parameters for .epix TLD
    const epixLabel = ethers.keccak256(ethers.toUtf8Bytes('epix'));
    const rootNode = '0x0000000000000000000000000000000000000000000000000000000000000000';
    
    console.log(`📋 Root contract: ${ROOT_CONTRACT}`);
    console.log(`📋 EPIX label hash: ${epixLabel}`);
    console.log(`📋 Setting .epix owner to: ${REGISTRAR_ADDRESS}`);
    
    // Set the .epix TLD owner to the PermanentRegistrar
    console.log("\n⏳ Sending transaction...");
    const tx = await rootContract.setSubnodeOwner(rootNode, epixLabel, REGISTRAR_ADDRESS);
    console.log(`📤 Transaction sent: ${tx.hash}`);
    
    console.log("⏳ Waiting for confirmation...");
    const receipt = await tx.wait();
    console.log(`✅ Transaction confirmed in block: ${receipt.blockNumber}`);
    
    console.log("\n🎉 .epix TLD setup complete!");
    console.log("✅ .epix domains can now be registered!");
    
    // Verify the setup
    console.log("\n🔍 Verifying setup...");
    const ensRegistry = new ethers.Contract(
      "0x3bd527a8a262dae91805079e9fc2e87778d97d4f",
      ["function owner(bytes32 node) view returns (address)"],
      provider
    );
    
    const epixNode = ethers.namehash('epix');
    const epixOwner = await ensRegistry.owner(epixNode);
    console.log(`📋 .epix TLD owner: ${epixOwner}`);
    console.log(`📋 Expected owner: ${REGISTRAR_ADDRESS}`);
    console.log(`✅ Setup verified: ${epixOwner.toLowerCase() === REGISTRAR_ADDRESS.toLowerCase()}`);
    
  } catch (error) {
    console.error("❌ TLD setup failed:", error.message);
    
    if (error.message.includes("missing revert data")) {
      console.log("\n💡 Possible solutions:");
      console.log("   1. Make sure you are the root contract owner");
      console.log("   2. Check if the .epix TLD is already set up");
      console.log("   3. Verify the registrar address is correct");
    }
    
    throw error;
  }
}

// Run TLD setup
setupEpixTLD()
  .then(() => {
    console.log("\n✅ TLD setup completed successfully!");
    console.log("🚀 .epix permanent domains are now fully operational!");
  })
  .catch((error) => {
    console.error("\n❌ TLD setup failed:", error.message);
    process.exit(1);
  });
