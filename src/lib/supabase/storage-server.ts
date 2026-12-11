import "server-only";
import {
  getFileExtension,
  MAX_RESUME_BYTES,
  validateResumeMagicBytes,
} from "../file-validation";
import { getSupabaseAdmin, RESUMES_BUCKET } from "./admin";

export async function verifyUploadedResume(
  storagePath: string,
  expectedPrefix: "orders/" | "free-checks/"
): Promise<{ ok: true; sizeBytes: number } | { ok: false; error: string }> {
  if (!storagePath.startsWith(expectedPrefix)) {
    return { ok: false, error: "Invalid upload folder for this request." };
  }

  const ext = getFileExtension(storagePath);
  if (!ext) {
    return { ok: false, error: "Only PDF, DOC, and DOCX files are allowed." };
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: blob, error } = await supabaseAdmin.storage
    .from(RESUMES_BUCKET)
    .download(storagePath);

  if (error || !blob) {
    return {
      ok: false,
      error: "Uploaded resume file could not be verified. Please upload again.",
    };
  }

  if (blob.size <= 0 || blob.size > MAX_RESUME_BYTES) {
    await deleteUploadedResume(storagePath);
    return {
      ok: false,
      error: "Resume file size must be between 1 byte and 10 MB.",
    };
  }

  const headerSlice = await blob.slice(0, 8).arrayBuffer();
  const headerBytes = new Uint8Array(headerSlice);
  if (!validateResumeMagicBytes(headerBytes, ext)) {
    await deleteUploadedResume(storagePath);
    return {
      ok: false,
      error:
        "The uploaded file content does not match a valid PDF, DOC, or DOCX document.",
    };
  }

  return { ok: true, sizeBytes: blob.size };
}

export async function deleteUploadedResume(storagePath: string): Promise<void> {
  if (!storagePath) return;
  try {
    const supabaseAdmin = getSupabaseAdmin();
    await supabaseAdmin.storage.from(RESUMES_BUCKET).remove([storagePath]);
  } catch (err) {
    console.error("Failed to clean up orphaned resume file:", storagePath, err);
  }
}
