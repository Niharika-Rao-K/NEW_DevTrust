import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http } from "wagmi";
import { sepolia } from "wagmi/chains";

// WalletConnect project ID
const WALLETCONNECT_PROJECT_ID =
  import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

const SEPOLIA_RPC_URL =
  import.meta.env.VITE_SEPOLIA_RPC_URL;

export const wagmiConfig = getDefaultConfig({
  appName: "DevTrust",
  projectId: WALLETCONNECT_PROJECT_ID,
  chains: [sepolia],
  ssr: false,
  transports: {
    [sepolia.id]: http(SEPOLIA_RPC_URL),
  },
});