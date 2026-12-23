import InfoPage from "@/components/info-page";

export default function PrivacyPage() {
  return <InfoPage
    eyebrow="PRIVACY"
    title="Understand how your content is handled."
    intro="This page describes the current data flows in the ClankRecap web app. It is not a promise that submitted content never leaves your device."
    sections={[
      { title: "Content you submit", body: ["When you request a recap, the text you provide is sent to the ClankRecap API and processed by the configured AI service when available. When you import an article URL, the URL is sent to the extraction API, which requests the source page to retrieve readable content."] },
      { title: "Local browser storage", body: ["Drafts, recent history, and saved recaps are stored in local storage in your browser. They are intended to remain on that browser and device; they are not currently synced across devices. Anyone with access to your browser profile may be able to access this locally stored information."] },
      { title: "Service providers", body: ["The app is hosted on Cloudflare infrastructure and uses Cloudflare Workers AI for recap generation. Requests needed to operate these services are handled by those providers under their applicable terms and privacy practices."] },
      { title: "Retention and deletion", body: ["You can clear drafts, history, and saved recaps in the app or clear this site's browser storage. Clearing local storage does not erase information that may have been processed in service logs or by infrastructure providers; consult the relevant provider policies for their handling and retention details."] },
      { title: "Minimize sensitive information", body: ["Avoid submitting passwords, payment details, private identifiers, confidential business information, or other sensitive material unless you have authorization and understand the processing involved."] },
      { title: "Policy updates", body: ["This notice may be revised when the product or its infrastructure changes. Check this page for the current description."] }
    ]}
  />;
}
