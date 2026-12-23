import Link from "next/link";

type InfoSection = { title: string; body: string[] };

export default function InfoPage({ eyebrow, title, intro, sections }: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InfoSection[];
}) {
  return (
    <main className="shell info-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="ClankRecap home">
          <img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="32" height="32" />
          <span>clank<span className="brand-light">recap</span></span>
        </Link>
        <nav className="topnav info-nav">
          <Link href="/onchain">Onchain</Link>\n          <Link href="/how-it-works">How it works</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/">Workspace</Link>
        </nav>
      </header>
      <article className="info-content">
        <Link className="info-back" href="/">← Back to workspace</Link>
        <span className="kicker">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="info-intro">{intro}</p>
        <div className="info-sections">
          {sections.map((section) => (
            <section className="info-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </section>
          ))}
        </div>
      </article>
      <footer className="info-footer">
        <Link className="brand footer-brand" href="/">
          <img className="brand-logo" src="https://iili.io/rZF8K29B.png" alt="" width="27" height="27" />
          <span>clank<span className="brand-light">recap</span></span>
        </Link>
        <nav aria-label="Legal and information">
          <Link href="/about">About</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
        <span>© 2026 CLANKRECAP</span>
      </footer>
    </main>
  );
}
