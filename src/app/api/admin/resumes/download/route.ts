import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin, RESUMES_BUCKET } from "@/lib/supabase/admin";

const VALID_STORAGE_PATH =
  /^(orders|free-checks)\/\d{4}\/[a-z0-9-]+-[a-z0-9._-]+\.(pdf|doc|docx)$/i;

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "forbidden" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  const { searchParams } = new URL(request.url);
  const path = searchParams.get("path")?.trim() ?? "";
  const downloadName = searchParams.get("name")?.trim() || true;
  const mode = searchParams.get("mode")?.trim() ?? "download";

  if (!VALID_STORAGE_PATH.test(path)) {
    return NextResponse.json({ error: "Invalid resume file path." }, { status: 400 });
  }

  const isPdf = path.toLowerCase().endsWith(".pdf");

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage
      .from(RESUMES_BUCKET)
      .createSignedUrl(
        path,
        120,
        mode === "preview" && isPdf ? undefined : { download: downloadName }
      );

    if (error || !data?.signedUrl) {
      console.error("Signed URL error:", error);
      return NextResponse.json(
        { error: "Could not generate download link." },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (err) {
    console.error("Resume download error:", err);
    return NextResponse.json(
      { error: "Could not generate download link." },
      { status: 500 }
    );
  }
}
