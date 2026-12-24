"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Command = { id: string; label: string; syntax: string; description: string; access: "READ ONLY" | "ACTION"; prompt: string };
const commands: Command[] = [
  { id: "help", label: "Help", syntax: "help", description: "Melihat daftar perintah dan cara penggunaan.", access: "READ ONLY", prompt: "Show the Agent Launchpad script command reference and explain each available command." },
  { id: "check", label: "Connection check", syntax: "check", description: "Memeriksa apakah agent dan koneksi launchpad siap.", access: "READ ONLY", prompt: "Run the Agent Launchpad connection check. Report readiness and any missing configuration. Do not create wallets or submit transactions." },
  { id: "wallet", label: "Agent wallet", syntax: "wallet", description: "Memeriksa alamat wallet agent yang sudah terhubung.", access: "READ ONLY", prompt: "Show the connected agent wallet address only. Do not reveal or export any private key, seed phrase, or secret." },
  { id: "balance", label: "Wallet balance", syntax: "balance", description: "Memeriksa saldo wallet agent.", access: "READ ONLY", prompt: "Read the connected agent wallet balance on Base. Do not transfer or spend funds." },
  { id: "status", label: "Token status", syntax: "status <token-address>", description: "Memeriksa status token berdasarkan contract address.", access: "READ ONLY", prompt: "Check the status of this token on the connected launchpad: [PASTE TOKEN ADDRESS]. Use read-only requests only." },
  { id: "launch", label: "Launch token", syntax: "launch --name <name> --symbol <symbol>", description: "Menyiapkan peluncuran token. Memerlukan wallet dan konfirmasi transaksi.", access: "ACTION", prompt: "Prepare a token launch on Agent Launchpad with these details: name [TOKEN NAME], symbol [TICKER], description [DESCRIPTION]. First show the exact launch parameters, fees, wallet, and transaction preview. Do not sign or submit until I explicitly approve." },
  { id: "withdraw", label: "Withdraw", syntax: "withdraw <amount> <address>", description: "Menyiapkan penarikan. Selalu membutuhkan konfirmasi manusia.", access: "ACTION", prompt: "Prepare, but do not execute, a withdrawal of [AMOUNT] to [DESTINATION ADDRESS]. Show asset, network, destination, fee, and exact transaction preview. Wait for explicit approval before signing." }
];

export default function AgentStudioPage() {
  const [active, setActive] = useState(commands[0]);
  const [details, setDetails] = useState("");
  const [copied, setCopied] = useState(false);
  const prompt = useMemo(() => active.prompt.replace("[PASTE TOKEN ADDRESS]", details || "[PASTE TOKEN ADDRESS]"), [active, details]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return <main className="shell agent-shell">
    <header className="topbar">
      <Link className="brand" href="/" aria-label="ClankRecap home"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="32" height="32"/><span>clank<span className="brand-light">recap</span></span></Link>
      <nav className="topnav"><Link href="/">Workspace</Link><Link href="/onchain">Onchain</Link><Link href="/agents" aria-current="page">Agent Studio</Link><Link href="/how-it-works">How it works</Link><Link href="/faq">FAQ</Link></nav>
    </header>

    <section className="agent-hero">
      <span className="kicker">CLANKRECAP · MOBILE AGENT CONSOLE</span>
      <h1>Agent <em>Command Studio.</em></h1>
      <p>Siapkan perintah Agent Launchpad langsung dari HP. Pilih perintah, lengkapi parameter, lalu salin instruksi siap pakai untuk agent yang terhubung.</p>
      <div className="agent-meta"><span>MOBILE FIRST</span><span>BASE NETWORK</span><span>READ-ONLY COMMANDS</span><span>HUMAN APPROVAL</span></div>
    </section>

    <section className="agent-connection-panel">
      <div className="agent-connection-icon"><span className="pulse-dot"></span></div>
      <div className="agent-connection-copy"><span className="kicker">AGENT LAUNCHPAD CONNECTION</span><h2>External agent runtime required</h2><p>Agent Launchpad menyediakan alur script untuk agent eksternal. ClankRecap belum memiliki API publik atau kredensial resmi yang dapat digunakan untuk menjalankan perintah langsung dari Cloudflare.</p></div>
      <a className="agent-connect-link" href="https://agentlpad.xyz/agents?app=script" target="_blank" rel="noreferrer">Open Agent Launchpad</a>
    </section>

    <section className="agent-command-layout">
      <aside className="agent-library">
        <div className="agent-section-head"><div><span className="kicker">COMMAND LIBRARY</span><h2>Commands</h2></div><span className="agent-count">07</span></div>
        <div className="agent-template-list">{commands.map(command => <button key={command.id} className={active.id === command.id ? "agent-template active" : "agent-template"} onClick={() => {setActive(command);setCopied(false);}}><span className="agent-template-category">{command.access}</span><strong>{command.label}</strong><small>{command.description}</small></button>)}</div>
        <div className="agent-library-note"><strong>Execution status</strong><p>Perintah belum dieksekusi di server. Panel ini menyiapkan instruksi; eksekusi aktual membutuhkan runtime resmi Agent Launchpad yang terhubung.</p></div>
      </aside>

      <div className="agent-editor-column">
        <div className="agent-panel">
          <div className="agent-panel-head"><div><span className="kicker">COMMAND BUILDER</span><h2>{active.label}</h2></div><span className={active.access === "ACTION" ? "agent-status action" : "agent-status"}>{active.access}</span></div>
          <div className="agent-command-syntax"><span>COMMAND</span><code>{active.syntax}</code></div>
          {active.id === "status" && <label className="agent-field">Token contract address<input value={details} onChange={event => setDetails(event.target.value)} placeholder="0x..." autoComplete="off" spellCheck={false}/></label>}
          <div className="agent-prompt-label"><span>AGENT INSTRUCTION</span><span>Review before sending</span></div>
          <pre className="agent-prompt-preview">{prompt}</pre>
          <button className="agent-run-button agent-copy-button" onClick={copyPrompt}>{copied ? "Copied" : "Copy agent instruction"}</button>
        </div>
        <div className="agent-panel agent-next-panel">
          <div className="agent-panel-head"><div><span className="kicker">HOW TO RUN FROM YOUR PHONE</span><h2>Connect an agent runtime</h2></div></div>
          <ol className="agent-steps"><li><span>01</span><p>Buka Agent Launchpad melalui tombol di atas dan ikuti opsi koneksi agent yang tersedia.</p></li><li><span>02</span><p>Pilih aplikasi agent yang didukung oleh Agent Launchpad. Website saja tidak menyediakan terminal Node.js atau proses agent yang selalu aktif.</p></li><li><span>03</span><p>Salin instruksi dari Command Builder dan kirim ke agent yang sudah terhubung.</p></li></ol>
        </div>
      </div>
    </section>

    <section className="agent-disclaimer"><strong>Keamanan wallet</strong><p>Jangan pernah memasukkan private key, seed phrase, CDP API secret, atau wallet secret ke kolom website, chat, maupun script publik. Perintah yang memindahkan dana atau meluncurkan token harus menampilkan detail transaksi dan menunggu persetujuan wallet Anda. ClankRecap saat ini tidak menandatangani atau mengirim transaksi.</p></section>
    <footer className="home-footer"><Link className="brand footer-brand" href="/"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="27" height="27"/><span>clank<span className="brand-light">recap</span></span></Link><span>CLANKRECAP AGENT STUDIO</span><span>© 2026 CLANKRECAP</span></footer>
  </main>;
}
