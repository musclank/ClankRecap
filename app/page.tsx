"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import AuthControl from "@/components/auth-control";

type Recap = { id: string; title: string; source: string; summary: string; points: string[]; facts?: string[]; opinions?: string[]; conclusions?: string[]; verificationNotes?: string[]; evidence?: { claim: string; quote: string }[]; structure?: string[]; date: string; generatedAt?: string; sourceFingerprint?: string; engine?: "ai" | "local" };

const samples = [
  {
    title: "The future of artificial intelligence",
    source: "Sample article",
    text: "Artificial intelligence is changing how people work, learn, and create. Modern AI systems can process large amounts of information and help people discover patterns that would otherwise take hours to find. The most useful applications do not replace human judgment; they make it easier to focus attention on decisions that matter. Teams are adopting AI for research, customer support, software development, and education. At the same time, reliability, privacy, and transparency remain important challenges. Organizations need clear policies and human review when AI is used for consequential decisions. The next phase of adoption will depend on making these systems useful, understandable, and accessible."
  },
  {
    title: "A product meeting recap",
    source: "Sample conversation",
    text: "The team agreed to simplify onboarding before adding new features. The first priority is reducing the number of steps between opening the product and completing the first task. Design will prepare a revised flow by Friday. Engineering will estimate the work after reviewing the prototype. The team also agreed to measure activation and time to first value. A follow-up review is scheduled for next week."
  }
];

function fingerprint(text: string) {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ (code + index), 0x85ebca6b);
  }
  return (first >>> 0).toString(16).padStart(8, "0") + (second >>> 0).toString(16).padStart(8, "0");
}

function sentences(text: string) {
  return text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]?/g)?.map(s => s.trim()).filter(Boolean) ?? [];
}

function isRecap(value: unknown): value is Recap {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "string" && item.id.length > 0 && item.id.length <= 200
    && typeof item.title === "string" && item.title.length <= 160
    && typeof item.source === "string" && item.source.length <= 100
    && typeof item.summary === "string" && item.summary.length <= 10_000
    && typeof item.date === "string" && item.date.length <= 100
    && (item.generatedAt === undefined || (typeof item.generatedAt === "string" && item.generatedAt.length <= 40 && !Number.isNaN(Date.parse(item.generatedAt))))
    && Array.isArray(item.points) && item.points.length <= 30
    && item.points.every(point => typeof point === "string" && point.length <= 2_000)
    && (["facts", "opinions", "conclusions", "verificationNotes"] as const).every(key => item[key] === undefined || (Array.isArray(item[key]) && item[key].length <= 8 && item[key].every(point => typeof point === "string" && point.length <= 500)))
    && (item.evidence === undefined || (Array.isArray(item.evidence) && item.evidence.length <= 6 && item.evidence.every(entry => !!entry && typeof entry === "object" && typeof (entry as Record<string, unknown>).claim === "string" && ((entry as Record<string, unknown>).claim as string).length <= 300 && typeof (entry as Record<string, unknown>).quote === "string" && ((entry as Record<string, unknown>).quote as string).length <= 500)))
    && (item.structure === undefined || (Array.isArray(item.structure) && item.structure.length <= 30 && item.structure.every(point => typeof point === "string" && point.length <= 2_000)))
    && (item.sourceFingerprint === undefined || (typeof item.sourceFingerprint === "string" && /^[a-f0-9]{16}$/.test(item.sourceFingerprint)))
    && (item.engine === undefined || item.engine === "ai" || item.engine === "local");
}

function makeRecap(raw: string, title: string, source: string): Recap {
  const parts = sentences(raw);
  const summary = parts.slice(0, Math.min(3, Math.max(1, Math.ceil(parts.length / 4)))).join(" ");
  const points = parts
    .map((sentence, index) => ({ sentence, index, score: sentence.split(" ").length }))
    .filter(item => item.sentence.length > 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .sort((a, b) => a.index - b.index)
    .map(item => item.sentence);
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()),
    title: title.trim() || "Untitled recap",
    source: source.trim() || "Pasted content",
    summary: summary || "Add more content to create a recap.",
    points: points.length ? points : ["Add more content to extract key points."],
    date: new Date().toLocaleDateString(),
    sourceFingerprint: fingerprint(raw),
    engine: "local"
  };
}

export default function Home() {
  const [content, setContent] = useState("");
  const [articleUrl, setArticleUrl] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [activeTab, setActiveTab] = useState<"recap" | "insights" | "timeline">("recap");
  const [readingSize, setReadingSize] = useState(13);
  const [result, setResult] = useState<Recap | null>(null);
  const [saved, setSaved] = useState<Recap[]>([]);
  const [history, setHistory] = useState<Recap[]>([]);
  const [historyReady, setHistoryReady] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [libraryReady, setLibraryReady] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileError, setFileError] = useState("");
  const [libraryError, setLibraryError] = useState("");
  const [libraryNotice, setLibraryNotice] = useState("");
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState("Draft saved locally");
  const [hasPreviousDraft, setHasPreviousDraft] = useState(false);
  useEffect(() => {
    try {
      const rawDraft = localStorage.getItem("clankrecap-draft");
      if (rawDraft) {
        const parsed: unknown = JSON.parse(rawDraft);
        if (parsed && typeof parsed === "object") {
          const draft = parsed as Record<string, unknown>;
          if (typeof draft.content === "string" && draft.content.length <= 50_000
            && typeof draft.title === "string" && draft.title.length <= 160
            && typeof draft.source === "string" && draft.source.length <= 100) {
            setContent(draft.content);
            setTitle(draft.title);
            setSource(draft.source);
          }
        }
      }
      const previousRaw = localStorage.getItem("clankrecap-draft-previous");
      if (previousRaw) {
        const previous: unknown = JSON.parse(previousRaw);
        if (previous && typeof previous === "object") {
          const item = previous as Record<string, unknown>;
          setHasPreviousDraft(typeof item.content === "string" && item.content.length <= 50_000
            && typeof item.title === "string" && item.title.length <= 160
            && typeof item.source === "string" && item.source.length <= 100);
        }
      }
    } catch {
      // Ignore invalid drafts and keep the workspace available.
    } finally {
      setDraftReady(true);
    }
  }, []);
  useEffect(() => {
    if (!draftReady) return;
    setDraftStatus("Saving draft...");
    const timeout = window.setTimeout(() => {
      try {
        const currentRaw = localStorage.getItem("clankrecap-draft");
        if (currentRaw) {
          const current: unknown = JSON.parse(currentRaw);
          if (current && typeof current === "object") {
            const item = current as Record<string, unknown>;
            if (typeof item.content === "string" && typeof item.title === "string" && typeof item.source === "string"
              && (item.content !== content || item.title !== title || item.source !== source)) {
              localStorage.setItem("clankrecap-draft-previous", currentRaw);
              setHasPreviousDraft(true);
            }
          }
        }
        if (!content && !title && !source) {
          localStorage.removeItem("clankrecap-draft");
          setDraftStatus("Draft cleared");
        } else {
          localStorage.setItem("clankrecap-draft", JSON.stringify({
            version: 1,
            content,
            title,
            source,
            updatedAt: new Date().toISOString()
          }));
          setDraftStatus("Draft saved locally");
        }
      } catch {
        setDraftStatus("Local draft storage unavailable");
      }
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [content, title, source, draftReady]);
  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem("clankrecap-history");
      if (storedHistory) {
        const parsed: unknown = JSON.parse(storedHistory);
        setHistory(Array.isArray(parsed) ? parsed.filter(isRecap).slice(0, 100) : []);
      }
    } catch {
      setHistory([]);
    } finally {
      setHistoryReady(true);
    }
  }, []);
  useEffect(() => {
    if (!historyReady) return;
    try {
      if (history.length) localStorage.setItem("clankrecap-history", JSON.stringify(history.slice(0, 100)));
      else localStorage.removeItem("clankrecap-history");
    } catch {
      // Keep recap generation available if browser storage is full.
    }
  }, [history, historyReady]);
  useEffect(() => {
    try {
      const stored = localStorage.getItem("clankrecap-library");
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        setSaved(Array.isArray(parsed) ? parsed.filter(isRecap).slice(0, 500) : []);
      }
    } catch {
      setSaved([]);
    } finally {
      setLibraryReady(true);
    }
  }, []);
  useEffect(() => {
    if (libraryReady) {
      try {
        localStorage.setItem("clankrecap-library", JSON.stringify(saved));
      } catch {
        // Keep the workspace usable when browser storage is unavailable or full.
      }
    }
  }, [saved, libraryReady]);
  function restorePreviousDraft() {
    try {
      const raw = localStorage.getItem("clankrecap-draft-previous");
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      const draft = parsed as Record<string, unknown>;
      if (typeof draft.content !== "string" || draft.content.length > 50_000
        || typeof draft.title !== "string" || draft.title.length > 160
        || typeof draft.source !== "string" || draft.source.length > 100) return;
      setContent(draft.content);
      setTitle(draft.title);
      setSource(draft.source);
      setResult(null);
      setGenerationError("");
      setCopied(false);
      setDraftStatus("Restoring previous draft...");
    } catch {
      setDraftStatus("Previous draft unavailable");
      setHasPreviousDraft(false);
    }
  }

  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryQuery, setLibraryQuery] = useState("");
  const filteredSaved = useMemo(() => {
    const query = libraryQuery.trim().toLocaleLowerCase();
    if (!query) return saved;
    return saved.filter(item => [item.title, item.source, item.summary, ...item.points].some(value => value.toLocaleLowerCase().includes(query)));
  }, [saved, libraryQuery]);
  const wordCount = useMemo(() => content.trim() ? content.trim().split(/\s+/).length : 0, [content]);
  const resultMatchesContent = Boolean(result?.sourceFingerprint && result.sourceFingerprint === fingerprint(content));

  async function handleFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const supported = ["txt", "md", "csv", "json"];
    if (!supported.includes(extension)) {
      setFileError("Choose a TXT, Markdown, CSV, or JSON file.");
      return;
    }
    if (file.size > 200_000) {
      setFileError("This file is too large. Keep it under 200 KB.");
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setFileError("This file is empty.");
        return;
      }
      if (text.length > 50_000 || new TextEncoder().encode(text).byteLength > 200_000) {
        setFileError("This file is too large. Keep it under 50,000 characters.");
        return;
      }
      setContent(text);
      setTitle(file.name.replace(/\.[^.]+$/, "").slice(0, 160));
      setSource(extension.toUpperCase() + " file");
      setResult(null);
      setGenerationError("");
      setCopied(false);
      setFileError("");
    } catch {
      setFileError("Could not read this file. Try another text document.");
    }
  }

  function handleEditorKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (content.trim() && !isGenerating) void generate();
    }
  }

  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const currentIndex = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex < 0 || tabs.length === 0) return;

    let nextIndex = currentIndex;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    else return;

    event.preventDefault();
    tabs[nextIndex].focus();
    tabs[nextIndex].click();
  }

  async function importArticleUrl() {
    const value = articleUrl.trim();
    if (!value || isExtracting) return;
    setIsExtracting(true);
    setFileError("");
    setGenerationError("");
    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value })
      });
      const payload = await response.json() as { title?: string; content?: string; source?: string; error?: string };
      if (!response.ok || !payload.content) throw new Error(payload.error || "Could not extract this article.");
      setTitle((payload.title || new URL(value).hostname).slice(0, 160));
      setSource(payload.source || "Web article");
      setContent(payload.content.slice(0, 50_000));
      setResult(null);
      setCopied(false);
      setArticleUrl(value);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not extract this article.");
    } finally {
      setIsExtracting(false);
    }
  }

  async function generate() {
    if (!content.trim() || isGenerating) return;
    setIsGenerating(true);
    setGenerationError("");
    setCopied(false);
    try {
      const response = await fetch("/api/recap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, title, source })
      });
      const payload = await response.json() as { recap?: Recap; error?: string };
      if (!response.ok || !payload.recap) throw new Error(payload.error || "AI recap is unavailable.");
      const generated = { ...payload.recap, sourceFingerprint: fingerprint(content), generatedAt: new Date().toISOString() };
      setResult(generated);
      setHistory(current => [generated, ...current.filter(item => item.id !== generated.id)].slice(0, 100));
    } catch (error) {
      const generated = { ...makeRecap(content, title, source), generatedAt: new Date().toISOString() };
      setResult(generated);
      setHistory(current => [generated, ...current.filter(item => item.id !== generated.id)].slice(0, 100));
      setGenerationError((error instanceof Error ? error.message : "AI recap is unavailable.") + " Showing a local preview instead.");
    } finally {
      setActiveTab("recap");
      setIsGenerating(false);
    }
  }

  async function copyRecap() {
    if (!result || !navigator.clipboard?.writeText) {
      setGenerationError("Clipboard access is unavailable in this browser.");
      return;
    }
    try {
      const sections = [
        result.title,
        "",
        "SUMMARY",
        result.summary,
        "",
        "KEY INSIGHTS",
        ...result.points.map(point => "• " + point),
        ...(result.facts?.length ? ["", "FACTS", ...result.facts.map(point => "• " + point)] : []),
        ...(result.opinions?.length ? ["", "OPINIONS", ...result.opinions.map(point => "• " + point)] : []),
        ...(result.conclusions?.length ? ["", "CONCLUSIONS", ...result.conclusions.map(point => "• " + point)] : []),
        ...(result.verificationNotes?.length ? ["", "CHECK BEFORE SHARING", ...result.verificationNotes.map(point => "• " + point), "Assessment is limited to the supplied material; no external fact-checking was performed."] : []),
        ...(result.evidence?.length ? ["", "SOURCE EVIDENCE", ...result.evidence.map(item => `Claim: ${item.claim}\nSource quote: “${item.quote}”`)] : []),
        "",
        "SOURCE: " + result.source
      ];
      await navigator.clipboard.writeText(sections.join("\n"));
      setGenerationError("");
      setCopied(true);
    } catch {
      setCopied(false);
      setGenerationError("Could not copy the recap. Check browser clipboard permissions.");
    }
  }

  function exportRecap() {
    if (!result) return;

    const structure = result.structure?.length ? result.structure : result.points;
    const markdown = [
      `# ${result.title}`,
      "",
      `- Source: ${result.source}`,
      `- Date: ${result.date}`,
      `- Engine: ${result.engine === "ai" ? "Cloudflare Workers AI" : "Local preview"}`,
      "",
      "## Summary",
      "",
      result.summary,
      "",
      "## Key insights",
      "",
      ...result.points.map(point => `- ${point}`),
      "",
      ...(result.facts?.length ? ["## Facts", "", ...result.facts.map(point => `- ${point}`), ""] : []),
      ...(result.opinions?.length ? ["## Opinions", "", ...result.opinions.map(point => `- ${point}`), ""] : []),
      ...(result.conclusions?.length ? ["## Conclusions", "", ...result.conclusions.map(point => `- ${point}`), ""] : []),
      ...(result.verificationNotes?.length ? ["## Check before sharing", "", ...result.verificationNotes.map(point => `- ${point}`), "", "Assessment is limited to the supplied material; no external fact-checking was performed.", ""] : []),
      ...(result.evidence?.length ? ["## Source evidence", "", ...result.evidence.flatMap(item => [`- **Claim:** ${item.claim}`, `  **Source quote:** “${item.quote}”`]), ""] : []),
      "## Structure",
      "",
      ...structure.map((point, index) => `${index + 1}. ${point}`),
      ""
    ].join("\n");

    const safeName = result.title
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "clankrecap";
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function save() {
    if (!result || saved.some(item => item.id === result.id)) return;
    setSaved(current => [result, ...current]);
  }

  function exportLibrary() {
    if (saved.length === 0) return;
    const backup = {
      app: "ClankRecap",
      version: 1,
      exportedAt: new Date().toISOString(),
      recaps: saved
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clankrecap-library-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importLibraryBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      setLibraryError("Choose a ClankRecap JSON backup file.");
      setLibraryNotice("");
      return;
    }
    if (file.size > 1_000_000) {
      setLibraryError("Backup is too large. Keep it under 1 MB.");
      setLibraryNotice("");
      return;
    }
    try {
      const backup: unknown = JSON.parse(await file.text());
      if (!backup || typeof backup !== "object") throw new Error("This file is not a valid backup.");
      const data = backup as { app?: unknown; version?: unknown; recaps?: unknown };
      if (data.app !== "ClankRecap" || data.version !== 1 || !Array.isArray(data.recaps)) {
        throw new Error("This is not a supported ClankRecap library backup.");
      }
      if (data.recaps.length > 500) throw new Error("A backup can contain up to 500 recaps.");
      if (!data.recaps.every(isRecap)) throw new Error("The backup contains invalid or incomplete recap data.");
      const seenIds = new Set(saved.map(item => item.id));
      const unique = (data.recaps as Recap[]).filter(item => {
        if (seenIds.has(item.id)) return false;
        seenIds.add(item.id);
        return true;
      });
      const capacity = Math.max(0, 500 - saved.length);
      const importable = unique.slice(0, capacity);
      setSaved(current => [...importable, ...current].slice(0, 500));
      setLibraryError("");
      setLibraryNotice(importable.length
        ? importable.length + (importable.length === 1 ? " recap imported." : " recaps imported.") + (importable.length < unique.length ? " Library limit reached; some entries were skipped." : "")
        : "No new recaps to import. Existing entries were kept.");
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "Could not read this backup file.");
      setLibraryNotice("");
    }
  }

  function removeSaved(id: string) {
    setSaved(current => current.filter(item => item.id !== id));
  }

  function loadSample(index: number) {
    const sample = samples[index];
    setTitle(sample.title);
    setSource(sample.source);
    setContent(sample.text);
    setResult(null);
    setGenerationError("");
    setCopied(false);
  }

  return (
    <>
      <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="ClankRecap home"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="32" height="32" /><span>clank<span className="brand-light">recap</span></span></a>
        <nav className="topnav"><a href="#workspace">Workspace</a><Link href="/onchain">Onchain</Link><Link href="/agents">Agent Studio</Link><a href="/how-it-works">How it works</a><a href="/faq">FAQ</a><button className="library-button" onClick={() => { setShowHistory(v => !v); setShowLibrary(false); }}>History <span className="count">{history.length}</span></button><button className="library-button" onClick={() => { setShowLibrary(v => !v); setShowHistory(false); }}>Library <span className="count">{saved.length}</span></button></nav>
        <AuthControl compact /><div className="top-status"><span className="status-dot" /> AI WORKSPACE</div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="spark">✳</span> YOUR PERSONAL CLARITY ENGINE</div>
        <h1>Less scrolling.<br /><em>More understanding.</em></h1>
        <p className="hero-copy">Turn long content into the things that matter.<br className="desktop-break" /> One clear recap, ready when you are.</p>
        <div className="hero-tags"><span>ARTICLES</span><i /> <span>VIDEOS</span><i /> <span>CONVERSATIONS</span><i /> <span>RESEARCH</span></div>
      </section>

      <section className="workspace" id="workspace">
        <div className="section-heading"><div><span className="kicker">THE WORKSPACE</span><h2>Bring the context.</h2></div><span className="step-label">INPUT TO CLARITY</span></div>
        <div className="workspace-grid">
          <div className="input-panel panel">
            <div className="panel-top"><div><h3>Source material</h3></div><span className="live-label">READY</span></div>
            <label htmlFor="article-url">ARTICLE URL</label>
            <div className="url-import-row"><input id="article-url" type="url" inputMode="url" value={articleUrl} onChange={event => setArticleUrl(event.target.value)} placeholder="https://example.com/article" aria-describedby="url-import-note" /><button type="button" className="url-import-button" onClick={importArticleUrl} disabled={!articleUrl.trim() || isExtracting}>{isExtracting ? "Reading..." : "Import article"}</button></div>
            <p className="url-import-note" id="url-import-note">Public web articles only. Some sites block automated reading.</p>
            <label htmlFor="source-title">TITLE <span>OPTIONAL</span></label>
            <input id="source-title" maxLength={160} value={title} onChange={e => setTitle(e.target.value)} placeholder="Give this a name..." />
            <label htmlFor="source-type">SOURCE <span>OPTIONAL</span></label>
            <input id="source-type" maxLength={100} value={source} onChange={e => setSource(e.target.value)} placeholder="Article, video, meeting, thread..." />
            <label htmlFor="source-content">PASTE YOUR CONTENT</label>
            <textarea id="source-content" maxLength={50000} value={content} onChange={e => setContent(e.target.value)} onKeyDown={handleEditorKey} placeholder="Paste an article, transcript, conversation, research notes, or any text you want to understand faster..." />
            <div className="input-footer"><span>{wordCount.toLocaleString()} words · {content.length.toLocaleString()}/50,000 characters</span><span className="keyboard-hint">Ctrl / ⌘ + Enter to generate</span><span className="draft-status" role="status">{draftStatus}</span>{hasPreviousDraft && <button type="button" className="restore-draft" onClick={restorePreviousDraft}>Restore previous</button>}<button className="clear-button" onClick={() => { setContent(""); setTitle(""); setSource(""); setArticleUrl(""); setResult(null); setGenerationError(""); setCopied(false); setFileError(""); }}>Clear input</button></div>
            <div className="sample-row"><span>ADD CONTENT</span><label className="file-button" htmlFor="source-file">Import file</label><input id="source-file" className="file-input" type="file" accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json" onChange={handleFileImport} /><button type="button" onClick={() => loadSample(0)}>AI article</button><button type="button" onClick={() => loadSample(1)}>Meeting notes</button></div>
            {fileError && <p className="file-error" role="alert">{fileError}</p>}
            <button className="primary-button" onClick={generate} disabled={!content.trim() || isGenerating}><span>{isGenerating ? "Generating with AI..." : "Generate AI recap"}</span><span className="button-symbol">✳</span></button>
          </div>

          <div className="output-panel panel">
            <div className="panel-top"><div style={{display:"flex",alignItems:"center",gap:"10px"}}><img src="https://iili.io/rZF8K29B.png" alt="ClankRecap" width="30" height="30" style={{width:"30px",height:"30px",objectFit:"contain",borderRadius:"8px",flexShrink:0}}/><h3>Your clarity report</h3></div><span className={result ? "live-label complete" : "live-label"} role="status" aria-live="polite" aria-atomic="true">{result ? (resultMatchesContent ? "GENERATED" : "PREVIOUS SOURCE") : "AWAITING INPUT"}</span></div>
            {result ? <>
              <div className="result-title"><span className="result-source">{result.source} · {result.date}</span><h3>{result.title}</h3></div>{!resultMatchesContent && <p className="stale-result" role="status">This report was created from earlier content. Generate a new recap to update it.</p>}
              <div className="tabs" role="tablist" aria-label="Recap views" onKeyDown={handleTabKey}><button id="tab-recap" type="button" role="tab" tabIndex={activeTab === "recap" ? 0 : -1} aria-selected={activeTab === "recap"} aria-controls="panel-recap" className={activeTab === "recap" ? "active" : ""} onClick={() => setActiveTab("recap")}>Recap</button><button id="tab-insights" type="button" role="tab" tabIndex={activeTab === "insights" ? 0 : -1} aria-selected={activeTab === "insights"} aria-controls="panel-insights" className={activeTab === "insights" ? "active" : ""} onClick={() => setActiveTab("insights")}>Key insights</button><button id="tab-structure" type="button" role="tab" tabIndex={activeTab === "timeline" ? 0 : -1} aria-selected={activeTab === "timeline"} aria-controls="panel-structure" className={activeTab === "timeline" ? "active" : ""} onClick={() => setActiveTab("timeline")}>Structure</button></div>
              <div className="reading-tools" aria-label="Reading preferences"><span>TEXT SIZE</span><button type="button" aria-label="Decrease text size" disabled={readingSize <= 13} onClick={() => setReadingSize(size => Math.max(13, size - 2))}>A−</button><span aria-live="polite">{readingSize}px</span><button type="button" aria-label="Increase text size" disabled={readingSize >= 19} onClick={() => setReadingSize(size => Math.min(19, size + 2))}>A+</button></div>
              {activeTab === "recap" && <div className="result-body recap-body" id="panel-recap" role="tabpanel" aria-labelledby="tab-recap" tabIndex={0}><span className="result-label">THE SHORT VERSION</span><p className="recap-summary" style={{ fontSize: `${readingSize}px` }}>{result.summary}</p>{!!result.points.length && <section className="recap-takeaways"><h4>KEY TAKEAWAYS</h4><ul>{result.points.map((point, i) => <li key={i} style={{ fontSize: `${readingSize}px` }}>{point}</li>)}</ul></section>}</div>}
              {activeTab === "insights" && <div className="result-body" id="panel-insights" role="tabpanel" aria-labelledby="tab-insights" tabIndex={0}><span className="result-label">WHAT MATTERS</span>{[["FACTS", result.facts], ["OPINIONS", result.opinions], ["CONCLUSIONS", result.conclusions]].map(([label, items]) => Array.isArray(items) && items.length ? <section className="analysis-group" key={label as string}><h4>{label as string}</h4><ul>{(items as string[]).map((point, i) => <li key={i} style={{ fontSize: `${readingSize}px` }}>{point}</li>)}</ul></section> : null)}{!result.facts?.length && !result.opinions?.length && !result.conclusions?.length && <ul>{result.points.map((point, i) => <li key={i} style={{ fontSize: `${readingSize}px` }}>{point}</li>)}</ul>}{!!result.verificationNotes?.length && <section className="analysis-group verification-group"><h4>CHECK BEFORE SHARING</h4><ul>{result.verificationNotes.map((point, i) => <li key={i} style={{ fontSize: `${readingSize}px` }}>{point}</li>)}</ul><p className="verification-note">Assessment is limited to the supplied material. No external fact-checking was performed.</p></section>}{!!result.evidence?.length && <section className="analysis-group"><h4>SOURCE EVIDENCE · VERIFIED QUOTES</h4><ul>{result.evidence.map((item, i) => <li key={i} style={{ fontSize: `${readingSize}px` }}><strong>{item.claim}</strong><blockquote>{item.quote}</blockquote></li>)}</ul><p className="verification-note">Each displayed quote was checked against the text supplied for this recap.</p></section>}</div>}
              {activeTab === "timeline" && <div className="result-body" id="panel-structure" role="tabpanel" aria-labelledby="tab-structure" tabIndex={0}><span className="result-label">CONTENT FLOW</span><div className="timeline">{(result.structure ?? result.points).map((point, i) => <div className="timeline-item" key={i}><span className="timeline-marker" aria-hidden="true" /><p style={{ fontSize: `${readingSize}px` }}>{point}</p></div>)}</div></div>}
              <div className="result-actions"><button className="save-button" onClick={save}>{saved.some(item => item.id === result.id) ? "Saved to library" : "Save to library"}</button>{result.sourceFingerprint === fingerprint(content) && <button className="copy-button" onClick={generate} disabled={isGenerating || !content.trim()}>{isGenerating ? "Generating..." : result.engine === "ai" ? "Regenerate" : "Try AI"}</button>}<button className="copy-button" onClick={copyRecap}>{copied ? "Copied" : "Copy recap"}</button><button className="copy-button" onClick={exportRecap}>Export .md</button></div>
              {generationError && <p className="preview-disclaimer" role="alert">{generationError}</p>}
              <p className="preview-disclaimer">{result.engine === "ai" ? "AI-generated recap · Powered by Cloudflare Workers AI" : "Local extractive preview · AI service is not connected"}</p>
            </> : <div className="empty-state"><div className="empty-orbit"><span>✳</span></div><h3>Your next insight<br />starts here.</h3><p>Drop in any content and your recap will appear in this space.</p><div className="empty-lines"><i /><i /><i /></div><span className="empty-caption">WAITING FOR SOURCE MATERIAL</span></div>}
          </div>
        </div>
      </section>

      {showHistory && <section className="history-panel panel"><div className="panel-top"><div><h3>Recap history</h3><span className="library-total">{history.length} RECENT GENERATIONS · STORED IN THIS BROWSER</span></div><div className="library-tools"><button className="library-export" onClick={() => setHistory([])} disabled={history.length === 0}>Clear history</button><button className="clear-button" onClick={() => setShowHistory(false)}>Close</button></div></div>{history.length ? history.map(item => <div className="saved-row" key={item.id}><button className="saved-item" onClick={() => { setResult(item); setTitle(item.title); setSource(item.source); setActiveTab("recap"); setShowHistory(false); }}>{item.title}<span>{item.generatedAt ? new Date(item.generatedAt).toLocaleString() : item.date} · {item.engine === "ai" ? "AI" : "LOCAL"}</span></button><button className="remove-saved" aria-label={"Remove " + item.title + " from history"} onClick={() => setHistory(current => current.filter(entry => entry.id !== item.id))}>Remove</button></div>) : <p className="library-empty">Your history is empty. Generate a recap to see it here.</p>}</section>}

      {showLibrary && <section className="library-panel panel"><div className="panel-top"><div><h3>Your saved recaps</h3><span className="library-total">{saved.length} SAVED</span></div><div className="library-tools"><button className="library-export" onClick={exportLibrary} disabled={saved.length === 0}>Export backup</button><label className="library-import" htmlFor="library-backup-file">Import backup</label><input id="library-backup-file" className="file-input" type="file" accept=".json,application/json" onChange={importLibraryBackup} /><button className="clear-button" onClick={() => setShowLibrary(false)}>Close</button></div></div>{libraryError && <p className="library-error" role="alert">{libraryError}</p>}{libraryNotice && <p className="library-notice" role="status">{libraryNotice}</p>}{saved.length > 0 && <input className="library-search" type="search" aria-label="Search saved recaps" placeholder="Search title, source, or content..." value={libraryQuery} onChange={event => setLibraryQuery(event.target.value)} />}{filteredSaved.length ? filteredSaved.map(item => <div className="saved-row" key={item.id}><button className="saved-item" onClick={() => { setResult(item); setTitle(item.title); setSource(item.source); setActiveTab("recap"); setShowLibrary(false); }}>{item.title}<span>{item.date}</span></button><button className="remove-saved" aria-label={`Delete ${item.title} from library`} onClick={() => removeSaved(item.id)}>Remove</button></div>) : <p className="library-empty">{saved.length ? "No recaps match your search." : "Your library is empty. Save a recap to keep it close."}</p>}</section>}

      <section className="how-section" id="how"><span className="kicker">A BETTER WAY TO CONSUME INFORMATION</span><h2>From overload to <em>overview.</em></h2><div className="feature-grid"><article><span className="feature-number">A</span><h3>Capture anything</h3><p>Start with text from an article, transcript, meeting, research, or conversation.</p></article><article><span className="feature-number">B</span><h3>Find the signal</h3><p>Surface the central message and the details worth remembering.</p></article><article><span className="feature-number">C</span><h3>Keep the insight</h3><p>Save useful recaps in a lightweight personal library.</p></article></div></section>
      <Link className="floating-onchain-link" href="/onchain" aria-label="Open ClankRecap Onchain"><img className="floating-onchain-logo" src="https://raw.githubusercontent.com/base/brand-kit/main/logo/TheSquare/Digital/Base_square_blue.svg" alt="Base" width="25" height="25" /><span>Onchain</span><span className="floating-onchain-status">BASE</span></Link>
      <footer className="home-footer"><Link className="brand footer-brand" href="/"><img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="27" height="27" /><span>clank<span className="brand-light">recap</span></span></Link><span>MAKE ROOM FOR WHAT MATTERS.</span><nav aria-label="Information"><a href="/about">About</a><a href="/faq">FAQ</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></nav><span>© 2026 CLANKRECAP</span></footer>
      </main>
    </>
  );
}