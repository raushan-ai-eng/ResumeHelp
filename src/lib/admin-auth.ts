import "server-only";
import { createSupabaseServerClient } from "./supabase/server";

interface AdminSessionResult {
  authorized: boolean;
  email: string | null;
  reason?: "unauthenticated" | "forbidden" | "misconfigured";
}

function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAIL ?? "";
  return new Set(
    raw
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function getAdminSession(): Promise<AdminSessionResult> {
  const allowedEmails = getAllowedAdminEmails();
  if (allowedEmails.size === 0) {
    return { authorized: false, email: null, reason: "misconfigured" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return { authorized: false, email: null, reason: "unauthenticated" };
    }

    const email = user.email.trim().toLowerCase();
    if (!allowedEmails.has(email)) {
      return { authorized: false, email, reason: "forbidden" };
    }

    return { authorized: true, email };
  } catch {
    return { authorized: false, email: null, reason: "unauthenticated" };
  }
}
