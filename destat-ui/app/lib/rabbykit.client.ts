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
      [appChain.id]: http(rpcUrl),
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
