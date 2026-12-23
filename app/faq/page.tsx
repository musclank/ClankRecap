import InfoPage from "@/components/info-page";

export default function FAQPage() {
  return <InfoPage
    eyebrow="FREQUENTLY ASKED QUESTIONS"
    title="Good questions. Clear answers."
    intro="A quick guide to using ClankRecap and understanding what happens to your content."
    sections={[
      { title: "What does ClankRecap do?", body: ["It turns long text and supported article sources into a concise recap, key insights, and a structured outline."] },
      { title: "What can I use as a source?", body: ["You can paste text, import TXT, Markdown, CSV, or JSON files, and submit an article URL that the extractor can access. Some websites block automated extraction, so URL import may not work for every page."] },
      { title: "How much content can I submit?", body: ["The current text limit is 20,000 characters per recap. Imported files have additional file-size limits shown in the workspace."] },
      { title: "Are AI results always accurate?", body: ["No. AI-generated summaries can omit nuance, misunderstand a source, or produce errors. Verify important facts, quotations, and decisions against the original material."] },
      { title: "Where are my drafts and saved recaps stored?", body: ["Drafts, history, and the saved library are stored in your browser's local storage on the device and browser you use. Clearing browser data or switching devices may remove or make them unavailable."] },
      { title: "Does ClankRecap require an account?", body: ["The current workspace does not require you to create an account."] },
      { title: "Why did URL extraction fail?", body: ["A source may block automated requests, require sign-in, or provide content in a format the extractor cannot read. If that happens, paste the text directly instead."] }
    ]}
  />;
}
