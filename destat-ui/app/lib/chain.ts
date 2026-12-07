import { hardhat, kairos } from "viem/chains";
export const appChain = import.meta.env.VITE_CHAIN_ID === "1001" ? kairos : hardhat;
export const rpcUrl = import.meta.env.VITE_RPC_URL || (appChain.id === 1001 ? "https://public-en-kairos.node.kaia.io" : "http://127.0.0.1:8545");
