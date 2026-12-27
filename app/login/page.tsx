import Link from "next/link";
import AuthControl from "@/components/auth-control";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your ClankRecap workspace with Google."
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
        <p>Sign in to prepare your personal research library and keep your recaps connected across devices.</p>
        <AuthControl />
        <p className="auth-privacy">Your Google password is never shared with ClankRecap. Authentication is handled through Google OAuth and Better Auth.</p>
      </section>
    </main>
  );
}
