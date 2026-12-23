import InfoPage from "@/components/info-page";

export default function HowItWorksPage() {
  return <InfoPage
    eyebrow="HOW IT WORKS"
    title="From raw information to clear understanding."
    intro="ClankRecap helps turn long-form content into a structured recap, key insights, and a readable outline—so you can focus on what matters."
    sections={[
      { title: "Add your source", body: ["Paste text directly, import a supported text file, or provide an article URL for extraction. You can also start with one of the sample inputs to explore the workspace."] },
      { title: "Generate a recap", body: ["ClankRecap sends the supplied text to its recap service, which uses an AI model when available to create a concise summary and supporting points. Input is currently limited to 20,000 characters."] },
      { title: "Review the result", body: ["Explore the recap, key insights, and content structure. Treat generated output as a helpful starting point: AI can miss context or make mistakes, so check important claims against the original source."] },
      { title: "Save what matters", body: ["Save useful results to your browser-based library, revisit recent history, copy the recap, or export it as Markdown. Drafts, history, and saved items are stored locally in your browser."] }
    ]}
  />;
}
