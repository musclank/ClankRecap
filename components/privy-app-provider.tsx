"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { base } from "viem/chains";
import type { ReactNode } from "react";

export default function PrivyAppProvider({ appId, children }: { appId?: string; children: ReactNode }) {
  if (!appId) return <>{children}</>;
  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ["wallet"],
        appearance: {
          theme: "light",
          accentColor: "#0000ff",
          logo: "https://unavatar.io/twitter/ClankOHM",
          walletList: ["metamask", "coinbase_wallet", "rainbow", "wallet_connect", "detected_ethereum_wallets"],
          landingHeader: "Connect your wallet to ClankOHM",
        },
        defaultChain: base,
        supportedChains: [base],
      }}
    >
      {children}
    </PrivyProvider>
  );
}
