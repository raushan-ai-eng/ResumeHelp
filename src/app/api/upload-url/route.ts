import { NextResponse } from "next/server";
import {
  ALL_ALLOWED_MIMES,
  getFileExtension,
  resolveMimeType,
  sanitizeFileName,
} from "@/lib/file-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSupabaseAdmin, RESUMES_BUCKET } from "@/lib/supabase/admin";
import { uploadUrlRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`upload-url:${ip}`, 15, 10 * 60 * 1000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Too many upload attempts. Please wait a few minutes and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limitResult.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = uploadUrlRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid file details.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { fileName, fileType, fileSize } = parsed.data;
  const ext = getFileExtension(fileName);
  if (!ext) {
    return NextResponse.json(
      { error: "Only PDF, DOC, and DOCX files are allowed." },
      { status: 400 }
    );
  }

  if (fileType && !ALL_ALLOWED_MIMES.has(fileType.toLowerCase())) {
    return NextResponse.json(
      { error: "Unsupported file format. Please upload a PDF, DOC, or DOCX resume." },
      { status: 400 }
    );
  }

  const year = new Date().getUTCFullYear();
  const safeName = sanitizeFileName(fileName);
  const storagePath = `orders/${year}/${crypto.randomUUID()}-${safeName}`;
  const mimeType = resolveMimeType(fileName, fileType);

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage
      .from(RESUMES_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      console.error("Failed to create signed upload URL:", error);
      return NextResponse.json(
        { error: "Could not initialize resume upload. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      path: storagePath,
      signedUrl: data.signedUrl,
      token: data.token,
      mimeType,
      fileSize,
    });
  } catch (err) {
    console.error("Upload URL error:", err);
    return NextResponse.json(
      { error: "Server upload service is not configured yet." },
      { status: 500 }
    );
  }
}
