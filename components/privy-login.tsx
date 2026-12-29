"use client";

import { useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";

type WalletId = "metamask" | "coinbase_wallet" | "rainbow" | "wallet_connect";

type WalletChoice = {
  id: WalletId;
  name: string;
  mark: string;
  className: string;
};

const primaryWallets: WalletChoice[] = [
  { id: "metamask", name: "MetaMask", mark: "M", className: "wallet-metamask" },
  { id: "coinbase_wallet", name: "Coinbase Wallet", mark: "C", className: "wallet-coinbase" },
  { id: "rainbow", name: "Rainbow", mark: "R", className: "wallet-rainbow" },
];

export default function PrivyLogin() {
  const { ready, authenticated, login, logout, user, connectWallet } = usePrivy();
  const { wallets } = useWallets();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError] = useState("");

  const chooseWallet = async (walletId: WalletId) => {
    setError("");
    setConnecting(walletId);
    try {
      await connectWallet({ walletList: [walletId] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect this wallet. Please try again.");
    } finally {
      setConnecting(null);
    }
  };

  if (!ready) return <div className="auth-pending-note">Preparing secure wallet connection…</div>;

  if (!authenticated) {
    const connectedWallet = wallets[0];
    return (
      <div className="clank-wallet-login">
        <div className="clank-wallet-list">
          {primaryWallets.map((wallet) => (
            <button
              className="clank-wallet-option"
              key={wallet.id}
              onClick={() => chooseWallet(wallet.id)}
              disabled={!!connecting}
              type="button"
            >
              <span className={`clank-wallet-icon ${wallet.className}`}>{wallet.mark}</span>
              <span>{wallet.name}</span>
              <span className="clank-wallet-status">{connecting === wallet.id ? "Connecting…" : " "}</span>
            </button>
          ))}
          <button
            className="clank-wallet-option clank-wallet-other"
            onClick={() => chooseWallet("wallet_connect")}
            disabled={!!connecting}
            type="button"
          >
            <span className="clank-wallet-icon wallet-other">···</span>
            <span>Other wallets</span>
            <span className="clank-wallet-status">{connecting === "wallet_connect" ? "Opening…" : " "}</span>
          </button>
        </div>
        {connectedWallet && (
          <div className="clank-wallet-continue">
            <span>Wallet connected: {connectedWallet.address.slice(0, 6)}…{connectedWallet.address.slice(-4)}</span>
            <button type="button" onClick={() => login()}>Continue to sign in</button>
          </div>
        )}
        {error && <p className="clank-wallet-error" role="alert">{error}</p>}
        <p className="clank-wallet-note">Secure wallet connection on Base. ClankOHM never asks for your seed phrase or private key.</p>
      </div>
    );
  }

  const wallet = wallets[0]?.address || user?.wallet?.address;
  return (
    <div className="privy-authenticated">
      <span className="privy-check">✓</span>
      <b>Wallet connected.</b>
      <span>{wallet || "Wallet connected"}</span>
      {wallet && <code>{wallet}</code>}
      <div className="privy-account-actions">
        <span className="privy-connected-label">Connected to ClankOHM</span>
        <button className="privy-logout-button" onClick={() => logout()}>Disconnect</button>
      </div>
    </div>
  );
}
