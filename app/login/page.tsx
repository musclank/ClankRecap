import Link from "next/link";
import PrivyLogin from "@/components/privy-login";

export const metadata = { title: "Connect", description: "Sign in to your ClankOHM workspace with Privy." };

export default function LoginPage() {
  return (
    <main className="shell auth-page">
      <header className="topbar">
        <Link className="brand" href="/"><img className="brand-logo" src="https://unavatar.io/twitter/ClankOHM" alt="" width="32" height="32" /><span>ClankOHM</span></Link>
        <Link className="info-back" href="/">Back to home</Link>
      </header>
      <section className="auth-card">
        <span className="kicker">YOUR PERSONAL WORKSPACE</span>
        <h1>Welcome to ClankOHM.</h1>
        <p>Connect with email, Google, or your existing wallet. If you do not have a wallet, Privy can create a secure embedded wallet on Base.</p>
        <PrivyLogin />
        <p className="auth-privacy">Authentication and wallet access are handled by Privy. ClankOHM never asks for your seed phrase or private key.</p>
        <div className="auth-powered">POWERED BY PRIVY <span>·</span> BASE NETWORK</div>
      </section>
    </main>
  );
}
