export const MAX_RESUME_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;
export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

const ALLOWED_MIME_TYPES: Record<AllowedExtension, string[]> = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword", "application/vnd.ms-word"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};

export const ALL_ALLOWED_MIMES = new Set<string>([
  ...ALLOWED_MIME_TYPES[".pdf"],
  ...ALLOWED_MIME_TYPES[".doc"],
  ...ALLOWED_MIME_TYPES[".docx"],
  "application/octet-stream",
]);

export function getFileExtension(
  fileName: string,
  allowed: readonly AllowedExtension[] = ALLOWED_EXTENSIONS
): AllowedExtension | null {
  const lower = fileName.trim().toLowerCase();
  for (const ext of allowed) {
    if (lower.endsWith(ext)) {
      return ext;
    }
  }
  return null;
}

export function validateResumeFileClient(
  file: {
    name: string;
    size: number;
    type: string;
  },
  allowed: readonly AllowedExtension[] = ALLOWED_EXTENSIONS
): string | null {
  const ext = getFileExtension(file.name, allowed);
  if (!ext) {
    return allowed.length === 2
      ? "Only PDF and DOCX files are allowed."
      : "Only PDF, DOC, and DOCX files are allowed.";
  }

  if (file.size <= 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_RESUME_BYTES) {
    return "File size must be 10 MB or smaller.";
  }

  if (file.type && !ALL_ALLOWED_MIMES.has(file.type.toLowerCase())) {
    return allowed.length === 2
      ? "Unsupported file type. Please upload a PDF or DOCX resume."
      : "Unsupported file type. Please upload a PDF, DOC, or DOCX resume.";
  }

  return null;
}

export function resolveMimeType(fileName: string, reportedMime?: string): string {
  const ext = getFileExtension(fileName);
  const cleaned = reportedMime?.trim().toLowerCase() ?? "";
  if (ext && ALLOWED_MIME_TYPES[ext].includes(cleaned)) {
    return cleaned;
  }
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".doc") return "application/msword";
  return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
}

export function sanitizeFileName(fileName: string): string {
  const trimmed = fileName.trim();
  const ext = getFileExtension(trimmed) ?? ".pdf";
  const base = trimmed.slice(0, trimmed.length - ext.length);
  const safeBase =
    base
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "resume";
  return `${safeBase}${ext}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Inspects leading file magic bytes on the server so renamed executables or
 * HTML files cannot bypass extension/MIME checks.
 */
export function validateResumeMagicBytes(
  bytes: Uint8Array,
  ext: AllowedExtension
): boolean {
  if (bytes.length < 4) return false;

  if (ext === ".pdf") {
    // "%PDF-"
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }

  if (ext === ".doc") {
    // Microsoft OLE Compound Document header: D0 CF 11 E0 A1 B1 1A E1
    if (bytes.length < 8) return false;
    return (
      bytes[0] === 0xd0 &&
      bytes[1] === 0xcf &&
      bytes[2] === 0x11 &&
      bytes[3] === 0xe0 &&
      bytes[4] === 0xa1 &&
      bytes[5] === 0xb1 &&
      bytes[6] === 0x1a &&
      bytes[7] === 0xe1
    );
  }

  if (ext === ".docx") {
    // ZIP archive header ("PK\x03\x04" or "PK\x05\x06")
    return (
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
        (bytes[2] === 0x05 && bytes[3] === 0x06))
    );
  }

  return false;
}
