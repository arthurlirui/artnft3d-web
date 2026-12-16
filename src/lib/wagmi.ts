import { createConfig, http, type Transport } from "wagmi";
import { injected } from "wagmi/connectors";
import { getChain } from "@/lib/config";

/**
 * Wallet config. The chain is chosen by NEXT_PUBLIC_CHAIN_ID
 * (31337 local hardhat, 80002 Polygon Amoy, 137 Polygon).
 */
const chain = getChain();

export const wagmiConfig = createConfig({
  chains: [chain],
  connectors: [injected()],
  transports: { [chain.id]: http() } as Record<
    (typeof chain)["id"],
    Transport
  >,
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
