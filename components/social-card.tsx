export default function SocialCard() {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "linear-gradient(135deg, #080b18 0%, #111331 58%, #17113a 100%)", color: "#f8fafc", padding: "58px 68px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ position: "absolute", width: 560, height: 560, borderRadius: 999, right: -100, top: -240, background: "radial-gradient(circle, rgba(112,78,255,.42), rgba(112,78,255,0) 68%)" }} />
      <div style={{ position: "absolute", width: 500, height: 500, borderRadius: 999, left: 260, bottom: -380, background: "radial-gradient(circle, rgba(34,211,238,.22), rgba(34,211,238,0) 70%)" }} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", zIndex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 54, height: 54, borderRadius: 16, background: "linear-gradient(135deg,#8b5cf6,#22d3ee)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800, color: "#090d1d" }}>C</div>
          <div style={{ display: "flex", fontSize: 29, fontWeight: 800, letterSpacing: -1 }}>clank<span style={{ color: "#9ba9ff" }}>recap</span></div>
          <div style={{ marginLeft: 14, border: "1px solid rgba(167,139,250,.45)", borderRadius: 99, padding: "8px 14px", color: "#c4b5fd", fontSize: 14, letterSpacing: 2 }}>INTELLIGENCE WORKSPACE</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 12 }}>
          <div style={{ fontSize: 66, lineHeight: 1.04, fontWeight: 800, letterSpacing: -3, maxWidth: 800 }}>Less scrolling.<br/><span style={{ color: "#9c8cff" }}>More understanding.</span></div>
          <div style={{ fontSize: 24, lineHeight: 1.45, color: "#bdc6dc", maxWidth: 790 }}>Clear recaps, key insights, timelines, and Base onchain intelligence — all in one place.</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["AI RECAPS", "BASE ONCHAIN", "AGENT STUDIO"].map((item) => <div key={item} style={{ border: "1px solid rgba(148,163,184,.24)", background: "rgba(255,255,255,.055)", borderRadius: 12, padding: "13px 18px", color: "#dbeafe", fontSize: 15, letterSpacing: 1.2 }}>{item}</div>)}
        </div>
      </div>
    </div>
  );
}
