import type { Metadata } from "next";
import { OrderForm } from "@/components/OrderForm";
import { normalizePlanId } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "ResumeHelp Order | ResumeHelp",
  description:
    "Order a Student Standard (₹249) or Student Premium (₹699) resume directly on ResumeHelp.",
};

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const params = await searchParams;
  const initialPlan = normalizePlanId(params.plan) ?? "standard";

  return (
    <section className="section">
      <div className="container form-shell form-shell--order">
        <div className="form-header no-print">
          <h1>ResumeHelp Order</h1>
          <div className="notice notice--primary" style={{ marginTop: "1rem" }}>
            <p>Our services are available for individuals aged 18 years and above.</p>
          </div>
        </div>

        <OrderForm initialPlan={initialPlan} />
      </div>
    </section>
  );
}
