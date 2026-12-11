import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { adminUpdateFreeCheckSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "forbidden" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { error: "Missing submission ID." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = adminUpdateFreeCheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update values." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.feedback_status !== undefined) {
    updates.feedback_status = parsed.data.feedback_status;
  }
  if (parsed.data.admin_notes !== undefined) {
    updates.admin_notes = parsed.data.admin_notes || null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from("free_resume_checks")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      console.error("Failed to update free check:", error);
      return NextResponse.json(
        { error: "Failed to update free resume check." },
        { status: 500 }
      );
    }

    return NextResponse.json({ check: data });
  } catch (err) {
    console.error("Free check update error:", err);
    return NextResponse.json(
      { error: "Failed to update free resume check." },
      { status: 500 }
    );
  }
}
