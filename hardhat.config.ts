import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const config: HardhatUserConfig = {
  solidity: "0.8.24",
  networks: {
    tenderly: {
      url: "https://virtual.mainnet.rpc.tenderly.co/erfours/erf40/a3eae5f3-6250-405d-94a2-c988239f16c2-15ad8e",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
};

export default config;
