import Link from "next/link";
import PrivyLogin from "@/components/privy-login";

export const metadata = { title: "Connect Wallet", description: "Connect your wallet to ClankOHM with Privy." };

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
        <p>Connect your existing wallet to access your ClankOHM workspace on Base. Email and Google sign-in are not available.</p>
        <PrivyLogin />
        <p className="auth-privacy">Authentication and wallet access are handled by Privy. ClankOHM never asks for your seed phrase or private key.</p>
        <div className="auth-powered">POWERED BY PRIVY <span>·</span> BASE NETWORK</div>
      </section>
    </main>
  );
}
