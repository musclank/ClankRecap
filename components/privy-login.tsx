"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";

export default function PrivyLogin() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  if (!ready) return <div className="auth-pending-note">Connecting securely to Privy…</div>;
  if (!authenticated) {
    return <div className="privy-auth-actions"><button className="privy-main-button" onClick={() => login()}>Connect Wallet</button><p>Connect an existing wallet securely through Privy. Google and email sign-in are disabled.</p></div>;
  }
  const wallet = wallets[0]?.address || user?.wallet?.address;
  const identity = wallet || "Wallet connected";
  return <div className="privy-authenticated"><span className="privy-check">✓</span><b>Wallet connected.</b><span>{identity}</span>{wallet && <code>{wallet}</code>}<div className="privy-account-actions"><span className="privy-connected-label">Connected to ClankOHM</span><button className="privy-logout-button" onClick={() => logout()}>Disconnect</button></div></div>;
}
