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
  const validTokenAddress = /^0x[a-fA-F0-9]{40}$/.test(details.trim());
  const prompt = useMemo(() => active.prompt.replace("[PASTE TOKEN ADDRESS]", active.id === "status" && validTokenAddress ? details.trim() : "[PASTE TOKEN ADDRESS]"), [active, details, validTokenAddress]);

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
      <span className="kicker">CLANKRECAP · AGENT STUDIO</span>
      <h1>Build. <em>Run. Create.</em></h1>
      <p>Ruang kerja untuk menyiapkan script agent, menjalankan Node.js, dan membuat instruksi Agent Launchpad. Runtime berjalan di workspace eksternal sehingga tidak membebani Cloudflare Worker Free.</p>
      <div className="agent-meta"><span>NODE.JS WORKSPACE</span><span>BASE NETWORK TOOLS</span><span>HUMAN APPROVAL</span><span>MOBILE FRIENDLY</span></div>
    </section>

    <section className="agent-runtime-grid">
      <article className="agent-runtime-card agent-runtime-primary">
        <div className="agent-runtime-icon">JS</div>
        <div className="agent-runtime-copy"><span className="kicker">BROWSER NODE.JS TERMINAL</span><h2>Open Node.js Workspace</h2><p>Jalankan perintah Node.js dan npm di terminal StackBlitz. Workspace dibuka di tab baru dan dikelola oleh StackBlitz, bukan dijalankan di server ClankRecap.</p><div className="agent-runtime-tags"><span>node</span><span>npm install</span><span>git</span><span>package.json</span></div></div>
        <a className="agent-connect-link" href="https://stackblitz.com/edit/node" target="_blank" rel="noopener noreferrer">Launch terminal</a>
      </article>
      <article className="agent-runtime-card">
        <div className="agent-runtime-icon launchpad-icon">A</div>
        <div className="agent-runtime-copy"><span className="kicker">AGENT LAUNCHPAD</span><h2>Connect your agent</h2><p>Buka Agent Launchpad untuk menghubungkan agent eksternal. Gunakan instruksi yang dibuat di bawah setelah agent siap.</p></div>
        <a className="agent-connect-link" href="https://agentlpad.xyz/agents?app=script" target="_blank" rel="noopener noreferrer">Open Launchpad</a>
      </article>
    </section>

    <section className="agent-command-layout">
      <aside className="agent-library">
        <div className="agent-section-head"><div><span className="kicker">COMMAND LIBRARY</span><h2>Commands</h2></div><span className="agent-count">07</span></div>
        <div className="agent-template-list">{commands.map(command => <button key={command.id} className={active.id === command.id ? "agent-template active" : "agent-template"} onClick={() => {setActive(command);setCopied(false);}}><span className="agent-template-category">{command.access}</span><strong>{command.label}</strong><small>{command.description}</small></button>)}</div>
        <div className="agent-library-note"><strong>Execution status</strong><p>Command Builder membuat instruksi saja. Jalankan script di Node.js Workspace atau kirim instruksi ke agent yang sudah terhubung di Agent Launchpad.</p></div>
      </aside>

      <div className="agent-editor-column">
        <div className="agent-panel">
          <div className="agent-panel-head"><div><span className="kicker">COMMAND BUILDER</span><h2>{active.label}</h2></div><span className={active.access === "ACTION" ? "agent-status action" : "agent-status"}>{active.access}</span></div>
          <div className="agent-command-syntax"><span>COMMAND REFERENCE</span><code>{active.syntax}</code></div>
          {active.id === "status" && <label className="agent-field">Token contract address<input value={details} onChange={event => setDetails(event.target.value)} placeholder="0x..." autoComplete="off" spellCheck={false}/></label>}
          <div className="agent-prompt-label"><span>AGENT INSTRUCTION</span><span>Review before sending</span></div>
          {active.id === "status" && details.trim() && !validTokenAddress && <p className="agent-security-inline" role="alert">Masukkan contract address EVM yang valid (0x diikuti 40 karakter heksadesimal). Input lain tidak akan dimasukkan ke instruksi.</p>}
          <pre className="agent-prompt-preview">{prompt}</pre>
          <button className="agent-run-button agent-copy-button" onClick={copyPrompt}>{copied ? "Copied" : "Copy agent instruction"}</button>
          <p className="agent-security-inline">Mode aman: ClankRecap hanya menyusun dan menyalin teks instruksi. Website ini tidak menjalankan script, tidak membaca wallet, dan tidak meminta kredensial.</p>
        </div>
        <div className="agent-panel agent-next-panel">
          <div className="agent-panel-head"><div><span className="kicker">QUICK START</span><h2>Start building an agent</h2></div></div>
          <ol className="agent-steps"><li><span>1</span><p>Buka Node.js Workspace untuk membuat file script dan menginstal package yang diperlukan dengan npm.</p></li><li><span>2</span><p>Gunakan Command Builder untuk menyiapkan instruksi agent, lalu salin ke Agent Launchpad jika diperlukan.</p></li><li><span>3</span><p>Uji script dengan data non-produksi terlebih dahulu. Tinjau kode dan semua izin sebelum menghubungkan wallet atau layanan eksternal.</p></li></ol>
        </div>
      </div>
    </section>

    <section className="agent-disclaimer"><strong>Keamanan dan batas runtime</strong><p>Terminal Node.js berjalan di layanan StackBlitz pada tab terpisah, bukan di Cloudflare Worker ClankRecap. Dukungan browser Android masih beta dan proyek besar dapat terbatas oleh memori perangkat. Jangan pernah memasukkan private key, seed phrase, password, atau API secret ke Command Builder, prompt agent, workspace publik, URL, maupun log. Jangan menjalankan kode yang belum Anda tinjau. ClankRecap tidak mengeksekusi script dan tidak menyimpan kredensial wallet. Perintah yang memindahkan dana atau meluncurkan token harus menampilkan detail transaksi dan menunggu persetujuan wallet Anda.</p></section>
    <footer className="home-footer"><Link className="brand footer-brand" href="/"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="27" height="27"/><span>clank<span className="brand-light">recap</span></span></Link><span>CLANKRECAP AGENT STUDIO</span><span>© 2026 CLANKRECAP</span></footer>
  </main>;
}
