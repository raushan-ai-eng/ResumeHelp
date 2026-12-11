"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ConsentCheckboxes } from "@/components/ConsentCheckboxes";
import { ResumeUploader } from "@/components/ResumeUploader";
import {
  type AllowedExtension,
  validateResumeFileClient,
} from "@/lib/file-validation";
import type {
  ResumeAnalysisReport,
  ResumeRating,
} from "@/lib/resume-analysis-types";

const PDF_DOCX_EXTENSIONS: readonly AllowedExtension[] = [".pdf", ".docx"];

function getRatingVariant(rating: ResumeRating): string {
  if (rating === "Good") return "good";
  if (rating === "Average") return "average";
  return "needs-improvement";
}

function getScoreTone(score: number): string {
  if (score >= 75) return "good";
  if (score >= 50) return "average";
  return "needs-improvement";
}

function getFileFingerprint(file: File, targetRole: string): string {
  return `${file.name}:${file.size}:${file.lastModified}:${targetRole
    .trim()
    .toLowerCase()}`;
}

export function FreeCheckForm() {
  const [targetJobRole, setTargetJobRole] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const [infoConsent, setInfoConsent] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState<ResumeAnalysisReport | null>(null);

  const cachedReportsRef = useRef<Map<string, ResumeAnalysisReport>>(new Map());
  const reportTopRef = useRef<HTMLDivElement>(null);

  const validateClient = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!resumeFile) {
      nextErrors.resume = "Please upload your resume (PDF or DOCX).";
    } else {
      const fileErr = validateResumeFileClient(resumeFile, PDF_DOCX_EXTENSIONS);
      if (fileErr) nextErrors.resume = fileErr;
    }

    if (!infoConsent) {
      nextErrors.information_consent =
        "Please confirm your information is accurate and agree to AI and cloud analysis.";
    }
    if (!privacyConsent) {
      nextErrors.privacy_consent =
        "Please confirm you have read the Privacy Notice.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const scrollToReport = () => {
    window.setTimeout(() => {
      reportTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    setFormError("");
    if (!validateClient() || !resumeFile) {
      setFormError("Please fix the highlighted fields before continuing.");
      return;
    }

    const fingerprint = getFileFingerprint(resumeFile, targetJobRole);
    const sessionHit = cachedReportsRef.current.get(fingerprint);
    if (sessionHit) {
      setReport(sessionHit);
      scrollToReport();
      return;
    }

    setSubmitting(true);

    try {
      const payload = new FormData();
      payload.append("file", resumeFile);
      payload.append("target_job_role", targetJobRole.trim());
      payload.append("information_consent", String(infoConsent));
      payload.append("privacy_consent", String(privacyConsent));

      const response = await fetch("/api/free-checks/analyze", {
        method: "POST",
        body: payload,
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.report) {
        throw new Error(
          result.error ||
            "Could not complete the resume analysis. Please try again."
        );
      }

      const generatedReport = result.report as ResumeAnalysisReport;
      cachedReportsRef.current.set(fingerprint, generatedReport);
      setReport(generatedReport);
      scrollToReport();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setReport(null);
    setResumeFile(null);
    setErrors({});
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (report) {
    const ratingClass = getRatingVariant(report.rating);

    return (
      <div className="ai-report" ref={reportTopRef}>
        {/* Score Overview Card */}
        <div className="card ai-report__hero">
          <div className="ai-report__score-block">
            <div
              className={`ai-score-ring ai-score-ring--${ratingClass}`}
              aria-label={`Overall Resume Readiness Score: ${report.overallScore} out of 100`}
            >
              <span className="ai-score-ring__value">{report.overallScore}</span>
              <span className="ai-score-ring__max">/ 100</span>
            </div>

            <div className="ai-report__summary">
              <div className="ai-report__badges">
                <span className={`ai-rating-pill ai-rating-pill--${ratingClass}`}>
                  {report.rating}
                </span>
                <span className="field__hint">Resume Readiness Score</span>
              </div>
              <h2>Your AI Resume Assessment</h2>
              <p className="field__hint">
                File: <strong>{report.fileName}</strong>
                {report.assessedTargetRole
                  ? ` • Target Role: ${report.assessedTargetRole}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="notice notice--primary ai-report__disclaimer">
            <p>{report.disclaimer}</p>
          </div>
        </div>

        {/* 5-Category Scores */}
        <div className="card ai-report__section">
          <div className="ai-report__section-head">
            <h3>Category-Wise Breakdown</h3>
            <span className="field__hint">Equal 20% weight per category</span>
          </div>

          <div className="ai-categories-grid">
            {report.categories.map((cat) => {
              const tone = getScoreTone(cat.score);
              return (
                <article key={cat.id} className="ai-category-card">
                  <div className="ai-category-card__top">
                    <h4>{cat.label}</h4>
                    <span className={`ai-score-chip ai-score-chip--${tone}`}>
                      {cat.score} / 100
                    </span>
                  </div>
                  <div
                    className="ai-meter"
                    role="progressbar"
                    aria-valuenow={cat.score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${cat.label} score`}
                  >
                    <div
                      className={`ai-meter__fill ai-meter__fill--${tone}`}
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>
                  <p>{cat.feedback}</p>
                </article>
              );
            })}
          </div>
        </div>

        {/* 3 Strengths & 3 Weaknesses */}
        <div className="ai-sw-grid">
          <div className="card ai-report__section ai-sw-card ai-sw-card--strength">
            <h3>3 Key Strengths</h3>
            <ul className="ai-bullet-list">
              {report.strengths.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="card ai-report__section ai-sw-card ai-sw-card--weakness">
            <h3>3 Key Weaknesses</h3>
            <ul className="ai-bullet-list">
              {report.weaknesses.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Missing Sections + Project Suggestions */}
        <div className="ai-sw-grid">
          <div className="card ai-report__section">
            <h3>Missing Sections &amp; Important Details</h3>
            {report.missingSections.length > 0 ? (
              <ul className="ai-bullet-list">
                {report.missingSections.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="field__hint">
                All core student/fresher sections appear present. Focus on
                sharpening clarity and impact below.
              </p>
            )}
          </div>

          <div className="card ai-report__section">
            <h3>Project Description Suggestions</h3>
            <ul className="ai-bullet-list">
              {report.projectSuggestions.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Relevant Skills & Keywords */}
        <div className="card ai-report__section">
          <h3>Relevant Skills &amp; Keywords Suggestions</h3>
          <p className="field__hint">
            Add these skills or keywords only where you genuinely have hands-on
            familiarity or coursework/project experience:
          </p>
          <div className="ai-keyword-chips">
            {report.skillKeywordSuggestions.map((kw, idx) => (
              <span key={idx} className="ai-keyword-chip">
                {kw}
              </span>
            ))}
          </div>
        </div>

        {/* Final Recommendations */}
        <div className="card ai-report__section">
          <h3>Final Improvement Recommendations</h3>
          <ol className="ai-numbered-list">
            {report.recommendations.map((rec, idx) => (
              <li key={idx}>{rec}</li>
            ))}
          </ol>
        </div>

        {/* Paid Plans Upsell at End of Report */}
        <section
          className="card ai-plans-cta"
          aria-labelledby="ai-report-plans-heading"
        >
          <div className="ai-plans-cta__header">
            <h2 id="ai-report-plans-heading">
              Want help turning this feedback into a polished resume?
            </h2>
            <p className="field__hint">
              Get AI-assisted drafting personally reviewed and fact-checked by
              the ResumeHelp founder.
            </p>
          </div>

          <div className="ai-plans-cta__grid">
            <article className="pricing-card">
              <h3 className="pricing-card__title">Student Standard</h3>
              <p className="pricing-card__price">₹249</p>
              <p className="pricing-card__summary">
                Professional resume preparation, ATS-friendly formatting, PDF +
                editable Word format and 1 small fix.
              </p>
              <div className="pricing-card__cta">
                <Link
                  href="/order?plan=standard"
                  className="btn btn--secondary btn--full"
                >
                  Choose Student Standard - ₹249
                </Link>
              </div>
            </article>

            <article className="pricing-card pricing-card--highlighted">
              <span className="badge badge--accent">
                Personal guidance included
              </span>
              <h3 className="pricing-card__title">Student Premium</h3>
              <p className="pricing-card__price">₹699</p>
              <p className="pricing-card__summary">
                Personal resume guidance call (15-20 minutes), resume
                preparation, PDF + editable Word format and 1 revision.
              </p>
              <div className="pricing-card__cta">
                <Link
                  href="/order?plan=premium"
                  className="btn btn--primary btn--full"
                >
                  Choose Student Premium - ₹699
                </Link>
              </div>
            </article>
          </div>

          <div className="ai-report__footer-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleReset}
            >
              Check Another Resume
            </button>
            <Link href="/" className="btn btn--secondary">
              Back to Home
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="free-check-workspace">
      <form className="card form-card" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="form-error-banner" role="alert">
          {formError}
        </div>
      )}

      <div className="form-section">
        <h2 className="form-section__title">
          1. Upload Your Resume <span className="field__required">*</span>
        </h2>
        <ResumeUploader
          file={resumeFile}
          error={errors.resume}
          uploadProgress={null}
          disabled={submitting}
          acceptedFormats="pdf_docx"
          onFileSelect={(file, validationError) => {
            setResumeFile(file);
            setErrors((prev) => {
              const next = { ...prev };
              if (validationError) next.resume = validationError;
              else delete next.resume;
              return next;
            });
          }}
        />
      </div>

      <div className="form-section">
        <h2 className="form-section__title">
          2. Target Job Role (Optional)
        </h2>
        <div className="field">
          <label htmlFor="free-target-role" className="field__label">
            Target Role or Industry
          </label>
          <input
            id="free-target-role"
            type="text"
            className="field__input"
            placeholder="e.g. Software Developer, Data Analyst, Business Analyst"
            value={targetJobRole}
            disabled={submitting}
            onChange={(e) => setTargetJobRole(e.target.value)}
            maxLength={140}
          />
          <p className="field__hint">
            Optional — helps tailor skills, keywords, and project feedback. We do
            not ask for your phone number or email for this instant check.
          </p>
        </div>
      </div>

      <div className="form-section">
        <h2 className="form-section__title">3. Required Consent</h2>
        <ConsentCheckboxes
          infoConsent={infoConsent}
          privacyConsent={privacyConsent}
          infoError={errors.information_consent}
          privacyError={errors.privacy_consent}
          disabled={submitting}
          aiCheckMode={true}
          onInfoChange={(checked) => {
            setInfoConsent(checked);
            if (checked) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.information_consent;
                return next;
              });
            }
          }}
          onPrivacyChange={(checked) => {
            setPrivacyConsent(checked);
            if (checked) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.privacy_consent;
                return next;
              });
            }
          }}
        />
      </div>

      {submitting && (
        <div className="ai-loading-banner" role="status" aria-live="polite">
          <span className="ai-spinner" aria-hidden="true" />
          <div>
            <strong>Analysing your resume...</strong>
            <p className="field__hint">
              Evaluating formatting, completeness, skills, projects, and ATS
              compatibility. This usually takes 5 to 15 seconds.
            </p>
          </div>
        </div>
      )}

      <div className="form-submit-row">
        <button
          type="submit"
          className="btn btn--primary btn--full"
          disabled={submitting}
        >
          {submitting ? "Analysing your resume..." : "Analyze Resume"}
        </button>
      </div>
    </form>

    <aside className="free-check-aside card" aria-label="What this review evaluates">
      <h2>5-category readiness check</h2>
      <p className="field__hint">
        Your resume is scored on a consistent 0–100 rubric tailored for Indian
        students and freshers.
      </p>
      <ol className="free-check-aside__list">
        <li>
          <span>01</span>
          <strong>Formatting &amp; Readability</strong>
        </li>
        <li>
          <span>02</span>
          <strong>Resume Content &amp; Completeness</strong>
        </li>
        <li>
          <span>03</span>
          <strong>Skills &amp; Keywords</strong>
        </li>
        <li>
          <span>04</span>
          <strong>Projects &amp; Achievements</strong>
        </li>
        <li>
          <span>05</span>
          <strong>ATS Compatibility</strong>
        </li>
      </ol>
      <div className="notice notice--primary">
        <p>
          Instant educational report only — files are analysed in memory and
          never permanently stored.
        </p>
      </div>
    </aside>
  </div>
  );
}
