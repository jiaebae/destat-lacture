import { createModal, getDefaultConfig } from "@rabby-wallet/rabbykit";
import {
  disconnect,
  getAccount,
  watchAccount,
} from "wagmi/actions";
import { createConfig, http } from "wagmi";
import { appChain, rpcUrl } from "./chain";

// The browser extension connection does not require a WalletConnect project ID.
// Enable mobile WalletConnect only when a real project ID is configured.
const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "";

export const config = createConfig(
  getDefaultConfig({
    appName: "DESTAT",
    projectId,
    chains: [appChain],
    transports: {
      31337: http(appChain.id === 31337 ? rpcUrl : "http://127.0.0.1:8545"),
      1001: http(appChain.id === 1001 ? rpcUrl : "https://public-en-kairos.node.kaia.io"),
    },
    ssr: true,
  }),
);

export const rabbykit = createModal({
  wagmi: config,
  showWalletConnect: Boolean(projectId),
  theme: "light",
});

export const currentAccount = () => getAccount(config);
export const subscribeAccount = (onChange: () => void) =>
  watchAccount(config, { onChange });
export const disconnectWallet = () => disconnect(config);
