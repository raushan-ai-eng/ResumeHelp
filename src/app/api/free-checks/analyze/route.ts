import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  ALL_ALLOWED_MIMES,
  getFileExtension,
  MAX_RESUME_BYTES,
  validateResumeMagicBytes,
} from "@/lib/file-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  analyzeResumeWithGemini,
  GeminiConfigError,
  GeminiRateLimitError,
  InvalidResumeContentError,
} from "@/lib/resume-analysis";
import type { ResumeAnalysisReport } from "@/lib/resume-analysis-types";

export const runtime = "nodejs";

interface CachedReport {
  report: ResumeAnalysisReport;
  expiresAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 40;
const recentAnalyses = new Map<string, CachedReport>();
const inFlightIps = new Set<string>();

function getCachedReport(key: string): ResumeAnalysisReport | null {
  const now = Date.now();
  if (recentAnalyses.size > MAX_CACHE_ENTRIES) {
    for (const [entryKey, entry] of recentAnalyses) {
      if (entry.expiresAt <= now) {
        recentAnalyses.delete(entryKey);
      }
    }
  }
  const hit = recentAnalyses.get(key);
  if (!hit || hit.expiresAt <= now) {
    recentAnalyses.delete(key);
    return null;
  }
  return hit.report;
}

function setCachedReport(key: string, report: ResumeAnalysisReport): void {
  if (recentAnalyses.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recentAnalyses.keys().next().value;
    if (oldestKey) recentAnalyses.delete(oldestKey);
  }
  recentAnalyses.set(key, {
    report,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);

  if (inFlightIps.has(ip)) {
    return NextResponse.json(
      {
        error:
          "Your resume is already being analysed. Please wait for the current check to finish.",
      },
      { status: 429 }
    );
  }

  const limitResult = checkRateLimit(`ai-free-check:${ip}`, 8, 15 * 60 * 1000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many resume checks from this connection. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limitResult.retryAfterSeconds) },
      }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid upload payload. Please submit your PDF or DOCX file again." },
      { status: 400 }
    );
  }

  const infoConsent = formData.get("information_consent");
  const privacyConsent = formData.get("privacy_consent");
  if (infoConsent !== "true" || privacyConsent !== "true") {
    return NextResponse.json(
      {
        error:
          "Please accept both required consent checkboxes before analysing your resume.",
      },
      { status: 400 }
    );
  }

  const targetRoleRaw = formData.get("target_job_role");
  const targetRole =
    typeof targetRoleRaw === "string" ? targetRoleRaw.trim().slice(0, 140) : "";

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "Please upload your resume in PDF or DOCX format." },
      { status: 400 }
    );
  }

  const ext = getFileExtension(fileEntry.name, [".pdf", ".docx"]);
  if (!ext || (ext !== ".pdf" && ext !== ".docx")) {
    return NextResponse.json(
      { error: "Only PDF and DOCX files are supported for the instant AI resume check." },
      { status: 400 }
    );
  }

  if (fileEntry.size <= 0) {
    return NextResponse.json(
      { error: "The uploaded file is empty." },
      { status: 400 }
    );
  }

  if (fileEntry.size > MAX_RESUME_BYTES) {
    return NextResponse.json(
      { error: "File size must be 10 MB or smaller." },
      { status: 400 }
    );
  }

  if (
    fileEntry.type &&
    !ALL_ALLOWED_MIMES.has(fileEntry.type.trim().toLowerCase())
  ) {
    return NextResponse.json(
      { error: "Unsupported file type. Please upload a valid PDF or DOCX file." },
      { status: 400 }
    );
  }

  inFlightIps.add(ip);

  try {
    const fileBuffer = Buffer.from(await fileEntry.arrayBuffer());

    const headerBytes = new Uint8Array(fileBuffer.subarray(0, 8));
    if (!validateResumeMagicBytes(headerBytes, ext)) {
      return NextResponse.json(
        {
          error:
            "The uploaded file does not appear to be a genuine PDF or DOCX document. Please export your resume again and retry.",
        },
        { status: 400 }
      );
    }

    const fileHash = crypto
      .createHash("sha256")
      .update(fileBuffer)
      .digest("hex");
    const cacheKey = `${fileHash}:${targetRole.toLowerCase()}`;

    const cached = getCachedReport(cacheKey);
    if (cached) {
      return NextResponse.json({ report: cached, cached: true }, { status: 200 });
    }

    const report = await analyzeResumeWithGemini({
      fileBuffer,
      fileName: fileEntry.name,
      extension: ext,
      targetRole,
    });

    setCachedReport(cacheKey, report);

    return NextResponse.json({ report, cached: false }, { status: 200 });
  } catch (err) {
    if (err instanceof GeminiConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    if (err instanceof InvalidResumeContentError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    if (err instanceof GeminiRateLimitError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }

    console.error("AI resume analysis failed:", err);
    return NextResponse.json(
      {
        error:
          "We could not complete the AI analysis right now. Please try again in a moment.",
      },
      { status: 502 }
    );
  } finally {
    inFlightIps.delete(ip);
  }
}
