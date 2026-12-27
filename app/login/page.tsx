import Link from "next/link";
import ClerkLogin from "@/components/clerk-login";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your ClankRecap workspace with an email verification code."
};

export default function LoginPage() {
  return (
    <main className="shell auth-page">
      <header className="topbar">
        <Link className="brand" href="/">
          <img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="32" height="32" />
          <span>clank<span className="brand-light">recap</span></span>
        </Link>
        <Link className="info-back" href="/">Back to workspace</Link>
      </header>
      <section className="auth-card">
        <span className="kicker">YOUR PERSONAL WORKSPACE</span>
        <h1>Welcome back.</h1>
        <p>Enter your email and we’ll send you a one-time verification code. No Google account or password required.</p>
        <ClerkLogin />
        <p className="auth-privacy">Your verification code is handled by Clerk. ClankRecap does not receive or store your email password.</p>
      </section>
    </main>
  );
}
