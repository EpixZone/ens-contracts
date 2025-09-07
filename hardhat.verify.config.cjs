require("@nomicfoundation/hardhat-verify");
require("dotenv").config();

const DEPLOYER_KEY = process.env.DEPLOYER_KEY || "0x0000000000000000000000000000000000000000000000000000000000000000";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    compilers: [
      {
        version: "0.8.26",
        settings: {
          optimizer: {
            enabled: true,
            runs: 1000000,
          },
          metadata: {
            bytecodeHash: "ipfs",
            useLiteralContent: true,
          },
          evmVersion: "paris",
        },
      },
    ],
  },
  networks: {
    epix: {
      url: "https://evmrpc.testnet.epix.zone/",
      chainId: 1917,
      accounts: [DEPLOYER_KEY],
    },
  },
  etherscan: {
    apiKey: {
      "epix": "epix",
    },
    customChains: [
      {
        network: "epix",
        chainId: 1917,
        urls: {
          apiURL: "https://testscan.epix.zone/api/",
          browserURL: "https://testscan.epix.zone/",
        },
      },
    ],
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
