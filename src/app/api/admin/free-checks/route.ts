import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "forbidden" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("email")?.trim().toLowerCase() ?? "";
  const feedbackStatus = searchParams.get("feedback_status")?.trim() ?? "";

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from("free_resume_checks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Admin free checks fetch error:", error);
      return NextResponse.json(
        { error: "Failed to load free resume checks." },
        { status: 500 }
      );
    }

    const allRows = data ?? [];

    const emailCounts = new Map<string, number>();
    for (const row of allRows) {
      const normalized = String(row.email ?? "").trim().toLowerCase();
      if (normalized) {
        emailCounts.set(normalized, (emailCounts.get(normalized) ?? 0) + 1);
      }
    }

    const checks = allRows
      .map((row) => {
        const normalized = String(row.email ?? "").trim().toLowerCase();
        return {
          ...row,
          email_submission_count: emailCounts.get(normalized) ?? 1,
        };
      })
      .filter((row) => {
        if (
          feedbackStatus &&
          feedbackStatus !== "all" &&
          row.feedback_status !== feedbackStatus
        ) {
          return false;
        }
        if (!search) return true;
        return (
          String(row.email ?? "").toLowerCase().includes(search) ||
          String(row.full_name ?? "").toLowerCase().includes(search)
        );
      });

    return NextResponse.json({ checks });
  } catch (err) {
    console.error("Admin free checks error:", err);
    return NextResponse.json(
      { error: "Failed to load free resume checks." },
      { status: 500 }
    );
  }
}
