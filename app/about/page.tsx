import InfoPage from "@/components/info-page";

export default function AboutPage() {
  return <InfoPage
    eyebrow="ABOUT CLANKRECAP"
    title="Make room for what matters."
    intro="ClankRecap is a focused reading companion built to help people make sense of long articles, research, conversations, and other information."
    sections={[
      { title: "Our purpose", body: ["Information is abundant; attention is not. ClankRecap is designed to help you find the central message, separate useful points, and return to the original source with a clearer understanding."] },
      { title: "A tool, not a replacement for judgment", body: ["The goal is not to replace reading or critical thinking. It is to make the first pass easier while keeping the original material and your own judgment at the center."] },
      { title: "Explore the workspace", body: ["Start with the workspace to paste text, import a supported file, or extract an article URL. You can then review, save, and export the result."] }
    ]}
  />;
}
