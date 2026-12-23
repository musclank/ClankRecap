import InfoPage from "@/components/info-page";

export default function TermsPage() {
  return <InfoPage
    eyebrow="TERMS OF USE"
    title="Use ClankRecap thoughtfully."
    intro="These terms describe the basic rules for using the current ClankRecap service."
    sections={[
      { title: "Using the service", body: ["You may use ClankRecap to summarize and organize material that you are permitted to access and process. You are responsible for ensuring that your use of submitted content complies with applicable laws, rights, and third-party terms."] },
      { title: "Your content", body: ["You retain responsibility for the text, files, and URLs you submit. Do not submit content you do not have the right to use, or sensitive information that you do not want processed by the service."] },
      { title: "AI-generated output", body: ["Recaps and insights are provided for informational assistance only. They may be incomplete or inaccurate and are not professional, legal, medical, financial, or other expert advice. You should independently verify important information before relying on it."] },
      { title: "Acceptable use", body: ["Do not use the service to violate laws, infringe rights, interfere with the service, attempt unauthorized access, or submit malicious content. Do not use automated means to overload or disrupt the service."] },
      { title: "Availability and changes", body: ["Features may change, become unavailable, or be discontinued. The service is provided on an as-available basis, without a guarantee that it will always be uninterrupted, error-free, or suitable for a particular purpose."] },
      { title: "Contact and updates", body: ["These terms may be updated as ClankRecap develops. The version published on this page is the version currently presented by the service."] }
    ]}
  />;
}
