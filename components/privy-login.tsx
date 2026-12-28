"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";

export default function PrivyLogin() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  if (!ready) return <div className="auth-pending-note">Connecting securely to Privy…</div>;
  if (!authenticated) {
    return <div className="privy-auth-actions"><button className="privy-main-button" onClick={() => login()}>Continue with Privy</button><p>Choose email, Google, or connect an existing wallet in the secure Privy window.</p></div>;
  }
  const wallet = wallets[0]?.address;
  const identity = user?.email?.address || user?.wallet?.address || "Connected account";
  return <div className="privy-authenticated"><span className="privy-check">✓</span><b>You&apos;re connected.</b><span>{identity}</span>{wallet && <code>{wallet}</code>}<div className="privy-account-actions"><span className="privy-connected-label">Wallet connected</span><button className="privy-logout-button" onClick={() => logout()}>Disconnect</button></div></div>;
}
