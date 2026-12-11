export type ResumeRating = "Good" | "Average" | "Needs Improvement";

type CategoryId =
  | "formatting_readability"
  | "content_completeness"
  | "skills_keywords"
  | "projects_achievements"
  | "ats_compatibility";

export interface ResumeCategoryScore {
  id: CategoryId;
  label: string;
  score: number;
  feedback: string;
}

export interface ResumeAnalysisReport {
  overallScore: number;
  rating: ResumeRating;
  categories: ResumeCategoryScore[];
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  projectSuggestions: string[];
  skillKeywordSuggestions: string[];
  recommendations: string[];
  assessedTargetRole: string | null;
  fileName: string;
  analysedAt: string;
  disclaimer: string;
}

export const RESUME_CATEGORY_DEFINITIONS: ReadonlyArray<{
  id: CategoryId;
  label: string;
}> = [
  { id: "formatting_readability", label: "Formatting & Readability" },
  { id: "content_completeness", label: "Resume Content & Completeness" },
  { id: "skills_keywords", label: "Skills & Keywords" },
  { id: "projects_achievements", label: "Projects & Achievements" },
  { id: "ats_compatibility", label: "ATS Compatibility" },
];

export const EDUCATIONAL_ASSESSMENT_DISCLAIMER =
  "Educational Assessment Notice: This report is an AI-based educational assessment by ResumeHelp using general student and fresher resume best practices. It does not guarantee ATS acceptance, recruiter shortlisting, or job interviews.";

export function computeRatingFromScore(score: number): ResumeRating {
  if (score >= 75) return "Good";
  if (score >= 50) return "Average";
  return "Needs Improvement";
}
