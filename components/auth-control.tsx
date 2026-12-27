"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

function ActiveAuthControl({ compact }: { compact: boolean }) {
  const { data: session, isPending } = authClient.useSession();
  const [error, setError] = useState("");

  async function signIn() {
    setError("");
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/"
    });
    if (result.error) setError(result.error.message || "Google sign-in could not start.");
  }

  async function signOut() {
    setError("");
    const result = await authClient.signOut();
    if (result.error) setError(result.error.message || "Could not sign out.");
  }

  if (isPending) return <span className="auth-muted">Checking session…</span>;
  if (session?.user) {
    return (
      <div className={compact ? "auth-control auth-compact" : "auth-control"}>
        {!compact && <span className="auth-user">{session.user.name || session.user.email}</span>}
        <button type="button" className="auth-button auth-secondary" onClick={signOut}>Sign out</button>
        {error && <span className="auth-error" role="alert">{error}</span>}
      </div>
    );
  }

  return (
    <div className={compact ? "auth-control auth-compact" : "auth-control"}>
      <button type="button" className="auth-button" onClick={signIn} disabled={isPending}>
        Continue with Google
      </button>
      {error && <span className="auth-error" role="alert">{error}</span>}
    </div>
  );
}

export default function AuthControl({ compact = false }: { compact?: boolean }) {
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/status", { cache: "no-store" })
      .then(response => response.ok ? response.json() as Promise<{ configured?: boolean }> : { configured: false })
      .then(data => { if (active) setConfigured(data.configured === true); })
      .catch(() => { if (active) setConfigured(false); });
    return () => { active = false; };
  }, []);

  if (configured === null) return <span className="auth-muted">Auth status…</span>;
  if (!configured) {
    return compact
      ? <Link className="auth-button auth-pending" href="/login">Sign in</Link>
      : <div className="auth-pending-note">Google Sign-In is prepared but not active yet. Complete the Cloudflare secrets and D1 migration to enable it.</div>;
  }
  return <ActiveAuthControl compact={compact} />;
}
