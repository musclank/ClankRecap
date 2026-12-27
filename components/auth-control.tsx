"use client";

import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { useClerkReady } from "@/components/clerk-app-provider";

function ConnectedAuthControl({ compact }: { compact: boolean }) {
  const { isLoaded, user } = useUser();
  const { signOut } = useClerk();

  if (!isLoaded) return <span className="auth-muted">Checking session…</span>;
  if (!user) {
    return <Link className="auth-button" href="/login">Sign in</Link>;
  }

  const email = user.primaryEmailAddress?.emailAddress || "Signed in";
  return (
    <div className={compact ? "auth-control auth-compact" : "auth-control"}>
      {!compact && <span className="auth-user">{email}</span>}
      <button
        type="button"
        className="auth-button auth-secondary"
        onClick={() => void signOut({ redirectUrl: "/" })}
      >
        Sign out
      </button>
    </div>
  );
}

export default function AuthControl({ compact = false }: { compact?: boolean }) {
  const clerkReady = useClerkReady();

  if (!clerkReady) {
    return compact
      ? <Link className="auth-button auth-pending" href="/login">Sign in</Link>
      : <div className="auth-pending-note">Email sign-in will be available after Clerk is connected to this Cloudflare Worker.</div>;
  }

  return <ConnectedAuthControl compact={compact} />;
}
