export type PlanId = "standard" | "premium";
export type AddonId = "linkedin" | "cover_letter";

interface PlanDefinition {
  id: PlanId;
  name: string;
  price: number;
  summary: string;
  features: string[];
  badge?: string;
}

interface AddonDefinition {
  id: AddonId;
  name: string;
  shortLabel: string;
  price: number;
  description: string;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  standard: {
    id: "standard",
    name: "Student Standard",
    price: 249,
    summary: "For students who need a professionally prepared resume.",
    features: [
      "AI-assisted drafting and personal review",
      "Clean, ATS-friendly formatting",
      "PDF and editable Word formats",
      "1 small fix included",
      "Delivery: within 3 days of receiving complete information",
    ],
  },
  premium: {
    id: "premium",
    name: "Student Premium",
    price: 699,
    badge: "Resume preparation + personal guidance",
    summary: "For freshers who want personal guidance.",
    features: [
      "Everything in Standard, plus a 15-20 minute personal call",
      "Call at a confirmed time slot, via WhatsApp or Google Meet",
      "Resume tailored to your education, skills and career goals",
      "PDF and editable Word formats",
      "1 revision included",
      "Delivery: within 3 days after the call",
    ],
  },
};

export const ADDONS: Record<AddonId, AddonDefinition> = {
  linkedin: {
    id: "linkedin",
    name: "LinkedIn Headline & Summary",
    shortLabel: "LinkedIn Add-on",
    price: 99,
    description: "Make your LinkedIn introduction clear and professional.",
  },
  cover_letter: {
    id: "cover_letter",
    name: "Cover Letter Template",
    shortLabel: "Cover Letter Add-on",
    price: 99,
    description: "Get an editable cover letter template to customise for job applications.",
  },
};

export function normalizePlanId(value: string | null | undefined): PlanId | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "standard" || normalized === "student standard") return "standard";
  if (normalized === "premium" || normalized === "student premium") return "premium";
  return null;
}

function normalizeAddons(values: unknown): AddonId[] {
  if (!Array.isArray(values)) return [];
  const valid = new Set<AddonId>();
  for (const item of values) {
    if (typeof item !== "string") continue;
    const norm = item.trim().toLowerCase();
    if (norm === "linkedin" || norm === "linkedin headline & summary") {
      valid.add("linkedin");
    } else if (norm === "cover_letter" || norm === "cover letter template") {
      valid.add("cover_letter");
    }
  }
  return Array.from(valid);
}

export function calculateOrderTotal(
  planValue: string | null | undefined,
  addonsValue: unknown
): number {
  const planId = normalizePlanId(planValue);
  if (!planId) return 0;
  const planPrice = PLANS[planId].price;
  const addons = normalizeAddons(addonsValue);
  const addonsTotal = addons.reduce((sum, id) => sum + ADDONS[id].price, 0);
  return planPrice + addonsTotal;
}

export function getPlanLabel(planValue: string | null | undefined): string {
  const planId = normalizePlanId(planValue);
  return planId ? PLANS[planId].name : String(planValue ?? "Unknown");
}

export function getAddonLabels(addonsValue: unknown): string[] {
  const addons = normalizeAddons(addonsValue);
  return addons.map((id) => ADDONS[id].name);
}

export function getDbPlanValue(planId: PlanId): string {
  return PLANS[planId].name;
}

export function getDbAddonValues(addonsValue: unknown): string[] {
  return getAddonLabels(addonsValue);
}

export function formatRupees(amount: number): string {
  return `₹${amount}`;
}
