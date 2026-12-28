"use client";

import Link from "next/link";
import { usePrivy } from "@privy-io/react-auth";

export default function AuthControl({ compact = false }: { compact?: boolean }) {
  const { ready, authenticated, user, logout } = usePrivy();
  if (!ready) return <span className="auth-muted">Checking session…</span>;
  if (!authenticated) return <Link className="auth-button" href="/login">Sign in</Link>;
  const email = user?.email?.address || user?.wallet?.address || "Connected";
  return (
    <div className={compact ? "auth-control auth-compact" : "auth-control"}>
      {!compact && <span className="auth-user">{email}</span>}
      <button type="button" className="auth-button auth-secondary" onClick={() => void logout()}>Sign out</button>
    </div>
  );
}
