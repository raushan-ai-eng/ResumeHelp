import { NextResponse } from "next/server";
import { resolveMimeType } from "@/lib/file-validation";
import {
  calculateOrderTotal,
  getDbAddonValues,
  getDbPlanValue,
} from "@/lib/pricing";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  deleteUploadedResume,
  verifyUploadedResume,
} from "@/lib/supabase/storage-server";
import { paidOrderSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`orders:${ip}`, 10, 10 * 60 * 1000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes and try again." },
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

  const parsed = paidOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please check your form details.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const fileCheck = await verifyUploadedResume(data.resume_file_path, "orders/");
    if (!fileCheck.ok) {
      return NextResponse.json({ error: fileCheck.error }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const mimeType = resolveMimeType(
      data.resume_original_name,
      data.resume_mime_type
    );

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from("resume_orders")
      .insert({
        full_name: data.full_name,
        email: data.email,
        whatsapp_number: data.whatsapp_number,
        college_university: data.college_university,
        degree_specialisation: data.degree_specialisation,
        graduation_year: data.graduation_year,
        career_status: data.career_status,
        target_job_role: data.target_job_role,
        additional_requirements: data.additional_requirements || null,
        selected_plan: getDbPlanValue(data.selected_plan),
        addons: getDbAddonValues(data.addons),
        resume_file_path: data.resume_file_path,
        resume_original_name: data.resume_original_name,
        resume_mime_type: mimeType,
        resume_size_bytes: fileCheck.sizeBytes,
        information_consent: true,
        privacy_consent: true,
        payment_status: "pending",
        payment_reference: null,
        paid_at: null,
        order_status: "new",
        admin_notes: null,
      })
      .select("id, selected_plan, addons, payment_status, order_status, created_at")
      .single();

    if (insertError || !inserted) {
      console.error("Failed to insert resume order:", insertError);
      await deleteUploadedResume(data.resume_file_path);
      return NextResponse.json(
        { error: "Could not save your order. Please try again." },
        { status: 500 }
      );
    }

    const totalAmount = calculateOrderTotal(data.selected_plan, data.addons);

    return NextResponse.json(
      {
        orderId: inserted.id,
        selected_plan: inserted.selected_plan,
        addons: inserted.addons,
        total_amount: totalAmount,
        payment_status: inserted.payment_status,
        order_status: inserted.order_status,
        created_at: inserted.created_at,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Order submission error:", err);
    await deleteUploadedResume(data.resume_file_path);
    return NextResponse.json(
      { error: "Unable to process your order right now. Please try again." },
      { status: 500 }
    );
  }
}
