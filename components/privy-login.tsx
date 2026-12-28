"use client";

import Link from "next/link";
import { usePrivy, useWallets } from "@privy-io/react-auth";

export default function PrivyLogin() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  if (!ready) return <div className="auth-pending-note">Connecting securely to Privy…</div>;
  if (!authenticated) {
    return <div className="privy-auth-actions"><button className="privy-main-button" onClick={() => login()}>Continue with Privy</button><p>Choose email, Google, or connect an existing wallet in the secure Privy window.</p></div>;
  }
  const wallet = wallets[0]?.address;
  const identity = user?.email?.address || user?.google?.email || user?.wallet?.address || "Connected account";
  return <div className="privy-authenticated"><span className="privy-check">✓</span><b>You're connected.</b><span>{identity}</span>{wallet && <code>{wallet}</code>}<div className="privy-account-actions"><Link className="privy-main-button" href="/dashboard">Open workspace</Link><button className="privy-logout-button" onClick={() => logout()}>Sign out</button></div></div>;
}
