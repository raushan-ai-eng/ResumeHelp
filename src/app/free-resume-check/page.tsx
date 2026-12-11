import type { Metadata } from "next";
import { FreeCheckForm } from "@/components/FreeCheckForm";

export const metadata: Metadata = {
  title: "AI-Powered Free Resume Check | ResumeHelp",
  description:
    "Upload your PDF or DOCX resume for an instant AI-powered 5-category educational readiness report on ResumeHelp.",
};

export default function FreeResumeCheckPage() {
  return (
    <section className="section">
      <div className="container form-shell form-shell--wide">
        <div className="form-header">
          <p className="field__hint">Free Check • ₹0</p>
          <h1>ResumeHelp Free Check</h1>
          <p>
            Upload your PDF or DOCX resume to receive an instant 5-category
            educational readiness report powered by AI.
          </p>
          <div className="notice notice--primary" style={{ marginTop: "1rem" }}>
            <p>
              Our services are available for individuals aged 18 years and
              above. Your uploaded resume is analysed using AI tools and cloud
              services solely to generate this report and is not permanently
              stored.
            </p>
          </div>
        </div>

        <FreeCheckForm />
      </div>
    </section>
  );
}
