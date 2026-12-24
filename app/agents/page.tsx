"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

type Template = { id: string; name: string; category: string; description: string; code: string; input: string };
const templates: Template[] = [
  { id: "research", name: "Research Agent", category: "RESEARCH", description: "Mengolah brief menjadi temuan, ringkasan, dan pertanyaan lanjutan.", input: '{\n  "topic": "Base ecosystem agent tools",\n  "goal": "Find useful opportunities",\n  "constraints": ["Use concise findings", "Separate facts from assumptions"]\n}', code: `async function runAgent(input, log) {
  log("Research agent started");
  const topic = String(input.topic || "Untitled topic");
  const constraints = Array.isArray(input.constraints) ? input.constraints : [];
  const findings = [
    { title: "Define the research scope", detail: "Turn the topic into a focused question." },
    { title: "Collect evidence", detail: "Gather sources and record where each claim came from." },
    { title: "Evaluate confidence", detail: "Separate verified facts from assumptions." }
  ];
  log("Prepared " + findings.length + " research steps");
  return {
    agent: "Research Agent",
    topic,
    goal: input.goal || "Explore the topic",
    findings,
    constraints,
    nextAction: "Connect a trusted data source before using this workflow for live research."
  };
}` },
  { id: "analyst", name: "Data Analyst Agent", category: "DATA", description: "Merapikan data JSON, menghitung metrik sederhana, dan membuat insight.", input: '{\n  "dataset": [\n    {"name": "Alpha", "volume": 1200},\n    {"name": "Beta", "volume": 850},\n    {"name": "Gamma", "volume": 1900}\n  ]\n}', code: `async function runAgent(input, log) {
  log("Validating dataset");
  const rows = Array.isArray(input.dataset) ? input.dataset : [];
  const clean = rows.map(row => ({
    name: String(row.name || "Unnamed"),
    volume: Number(row.volume) || 0
  }));
  const total = clean.reduce((sum, row) => sum + row.volume, 0);
  const ranked = [...clean].sort((a, b) => b.volume - a.volume);
  log("Analyzed " + clean.length + " records");
  return {
    agent: "Data Analyst Agent",
    records: clean.length,
    totalVolume: total,
    averageVolume: clean.length ? total / clean.length : 0,
    ranking: ranked,
    insight: ranked.length ? ranked[0].name + " has the highest value." : "No records to analyze."
  };
}` },
  { id: "support", name: "Support Agent", category: "SUPPORT", description: "Membuat draft respons bantuan berdasarkan pertanyaan dan basis pengetahuan.", input: '{\n  "question": "How do I inspect a token?",\n  "knowledge": ["Open Onchain", "Paste a Base wallet or token address", "Review the returned token data"]\n}', code: `async function runAgent(input, log) {
  log("Reading support request");
  const question = String(input.question || "");
  const knowledge = Array.isArray(input.knowledge) ? input.knowledge : [];
  const answer = knowledge.length
    ? "Here is the recommended process:\\n" + knowledge.map((item, index) => (index + 1) + ". " + item).join("\\n")
    : "I need an approved knowledge source to answer this accurately.";
  log("Draft response created");
  return {
    agent: "Support Agent",
    receivedQuestion: question,
    draft: answer,
    needsHumanReview: true
  };
}` },
  { id: "token", name: "Token Monitor Agent", category: "ONCHAIN", description: "Menyusun aturan pemantauan token dan kondisi alert dari input.", input: '{\n  "tokenAddress": "0x0000000000000000000000000000000000000000",\n  "rules": {"minLiquidityUsd": 10000, "minVolume24hUsd": 5000}\n}', code: `async function runAgent(input, log) {
  log("Building monitoring configuration");
  const address = String(input.tokenAddress || "");
  const rules = input.rules && typeof input.rules === "object" ? input.rules : {};
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    throw new Error("Provide a valid EVM token address.");
  }
  const config = {
    chain: "Base",
    tokenAddress: address,
    checks: [
      { metric: "liquidityUsd", operator: "greaterThanOrEqual", value: Number(rules.minLiquidityUsd) || 0 },
      { metric: "volume24hUsd", operator: "greaterThanOrEqual", value: Number(rules.minVolume24hUsd) || 0 }
    ],
    delivery: "console"
  };
  log("Monitoring rules ready");
  return { agent: "Token Monitor Agent", config, note: "This creates a rule set only; connect a trusted market-data provider to run live monitoring." };
}` },
  { id: "custom", name: "Custom Agent", category: "STARTER", description: "Template kosong untuk membangun alur agent sendiri.", input: '{\n  "task": "Describe your task here"\n}', code: `async function runAgent(input, log) {
  log("Custom agent started");
  // Build your own agent logic here.
  const task = String(input.task || "No task provided");
  return {
    agent: "Custom Agent",
    task,
    status: "ready",
    steps: ["Validate input", "Run your logic", "Return structured output"]
  };
}` }
];

const starter = templates[0];

export default function AgentStudioPage() {
  const [activeId, setActiveId] = useState(starter.id);
  const [code, setCode] = useState(starter.code);
  const [input, setInput] = useState(starter.input);
  const [logs, setLogs] = useState<string[]>([]);
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const active = useMemo(() => templates.find(item => item.id === activeId) || templates[0], [activeId]);

  function chooseTemplate(item: Template) {
    if (running) return;
    setActiveId(item.id);
    setCode(item.code);
    setInput(item.input);
    setLogs([]);
    setOutput("");
    setError("");
  }

  function runScript() {
    if (running) return;
    let parsed: unknown;
    try { parsed = JSON.parse(input); }
    catch { setError("Input harus berupa JSON yang valid."); return; }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      setError("Input agent harus berupa object JSON."); return;
    }
    if (!/async\s+function\s+runAgent\s*\(/.test(code)) {
      setError("Script harus mendefinisikan async function runAgent(input, log)."); return;
    }
    setError("");
    setLogs(["Preparing isolated runtime…"]);
    setOutput("");
    setRunning(true);
    const frame = frameRef.current;
    if (!frame) { setRunning(false); setError("Sandbox belum siap."); return; }
    const safeCode = JSON.stringify(code).replace(/</g, "\\u003c");
    const safeInput = JSON.stringify(parsed).replace(/</g, "\\u003c");
    frame.srcdoc = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; img-src 'none'; media-src 'none'; object-src 'none'; style-src 'none'; form-action 'none'; base-uri 'none'"></head><body><script>
      "use strict";
      const send = (type, value) => parent.postMessage({ source: "clankrecap-agent", type, value }, "*");
      const blocked = () => { throw new Error("Network access is disabled in this sandbox."); };
      try { Object.defineProperty(window, "fetch", { value: blocked, writable: false }); } catch {}
      try { window.XMLHttpRequest = undefined; window.WebSocket = undefined; window.EventSource = undefined; window.importScripts = undefined; window.open = undefined; } catch {}
      const userCode = ${safeCode};
      const agentInput = ${safeInput};
      const log = (...parts) => send("log", parts.map(v => typeof v === "string" ? v : JSON.stringify(v)).join(" "));
      (async () => {
        try {
          const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
          const execute = new AsyncFunction("input", "log", '"use strict";\\n' + userCode + '\\n; if (typeof runAgent !== "function") throw new Error("runAgent function not found"); return await runAgent(input, log);');
          const result = await execute(agentInput, log);
          send("result", result);
        } catch (error) { send("error", error && error.message ? error.message : String(error)); }
      })();
    <\/script></body></html>`;
    const timer = window.setTimeout(() => {
      if (frameRef.current) frameRef.current.srcdoc = "<!doctype html><title>Stopped</title>";
      setRunning(false);
      setError("Eksekusi dihentikan karena melewati batas 8 detik.");
      setLogs(current => [...current, "Execution timed out"]);
    }, 8000);
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || event.data?.source !== "clankrecap-agent") return;
      if (event.data.type === "log") setLogs(current => [...current, String(event.data.value)]);
      if (event.data.type === "result") {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        setOutput(JSON.stringify(event.data.value, null, 2));
        setLogs(current => [...current, "Execution completed"]);
        setRunning(false);
      }
      if (event.data.type === "error") {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        setError(String(event.data.value));
        setLogs(current => [...current, "Execution failed"]);
        setRunning(false);
      }
    };
    window.addEventListener("message", onMessage);
  }

  return <main className="shell agent-shell">
    <header className="topbar">
      <Link className="brand" href="/" aria-label="ClankRecap home"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="32" height="32"/><span>clank<span className="brand-light">recap</span></span></Link>
      <nav className="topnav"><Link href="/">Workspace</Link><Link href="/onchain">Onchain</Link><Link href="/agents" aria-current="page">Agent Studio</Link><Link href="/how-it-works">How it works</Link><Link href="/faq">FAQ</Link></nav>
    </header>
    <section className="agent-hero">
      <span className="kicker">CLANKRECAP · AGENT WORKSPACE</span>
      <h1>Build your next <em>agent.</em></h1>
      <p>Pilih template, ubah script, masukkan input, lalu jalankan agent dalam sandbox lokal. Mulai dari research, analisis data, support, hingga monitoring onchain.</p>
      <div className="agent-meta"><span>5 STARTER SCRIPTS</span><span>LOCAL SANDBOX</span><span>NO WALLET ACCESS</span><span>8S EXECUTION LIMIT</span></div>
    </section>
    <section className="agent-workspace">
      <aside className="agent-library">
        <div className="agent-section-head"><div><span className="kicker">SCRIPT LIBRARY</span><h2>Templates</h2></div><span className="agent-count">05</span></div>
        <div className="agent-template-list">{templates.map(item => <button key={item.id} className={item.id === activeId ? "agent-template active" : "agent-template"} onClick={() => chooseTemplate(item)} disabled={running}><span className="agent-template-category">{item.category}</span><strong>{item.name}</strong><small>{item.description}</small></button>)}</div>
        <div className="agent-library-note"><strong>Build safely</strong><p>Script berjalan di iframe terisolasi tanpa akses wallet, cookie aplikasi, atau API jaringan. Jangan masukkan private key atau secret ke editor.</p></div>
      </aside>
      <div className="agent-editor-column">
        <div className="agent-panel agent-code-panel">
          <div className="agent-panel-head"><div><span className="kicker">SCRIPT EDITOR</span><h2>{active.name}</h2></div><span className="agent-language">JAVASCRIPT</span></div>
          <textarea className="agent-code-editor" spellCheck={false} aria-label="Agent JavaScript editor" value={code} onChange={event => setCode(event.target.value)} />
          <div className="agent-editor-foot"><span>Entry point: <code>runAgent(input, log)</code></span><span>{code.length.toLocaleString("en-US")} chars</span></div>
        </div>
        <div className="agent-panel agent-input-panel">
          <div className="agent-panel-head"><div><span className="kicker">AGENT INPUT</span><h2>Run configuration</h2></div><span className="agent-language">JSON</span></div>
          <textarea className="agent-json-editor" spellCheck={false} aria-label="Agent JSON input" value={input} onChange={event => setInput(event.target.value)} />
          <div className="agent-run-row"><span className="agent-hint">Runs locally in your browser. No data is sent to ClankRecap.</span><button className="agent-run-button" onClick={runScript} disabled={running}>{running ? "Running agent…" : "Run agent"}</button></div>
          {error && <p className="agent-error" role="alert">{error}</p>}
        </div>
        <div className="agent-panel agent-output-panel">
          <div className="agent-panel-head"><div><span className="kicker">EXECUTION CONSOLE</span><h2>Run output</h2></div><span className={running ? "agent-status running" : "agent-status"}>{running ? "RUNNING" : output ? "SUCCESS" : "IDLE"}</span></div>
          <div className="agent-console">{logs.length ? logs.map((line, index) => <div className="agent-log" key={index}><span>{String(index + 1).padStart(2, "0")}</span>{line}</div>) : <p className="agent-empty">Execution logs will appear here.</p>}</div>
          {output && <pre className="agent-result">{output}</pre>}
        </div>
      </div>
    </section>
    <section className="agent-disclaimer"><strong>Execution & security</strong><p>Agent Studio menjalankan kode di iframe sandbox lokal dengan batas waktu 8 detik dan tanpa akses jaringan, cookie aplikasi, atau wallet. Ini adalah starter runtime untuk prototyping; integrasi API, penyimpanan secret, jadwal otomatis, dan deployment agent belum diaktifkan. Selalu review script sebelum menjalankannya.</p></section>
    <footer className="home-footer"><Link className="brand footer-brand" href="/"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="27" height="27"/><span>clank<span className="brand-light">recap</span></span></Link><span>CLANKRECAP AGENT STUDIO</span><span>© 2026 CLANKRECAP</span></footer>
    <iframe ref={frameRef} title="Agent execution sandbox" className="agent-sandbox-frame" sandbox="allow-scripts" />
  </main>;
}
