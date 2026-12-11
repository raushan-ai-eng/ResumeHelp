import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Admin Workspace | ResumeHelp",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();

  return (
    <section className="section admin-page-section">
      <div
        className={
          session.authorized && session.email
            ? "container container--wide"
            : "container"
        }
      >
        {session.authorized && session.email ? (
          <AdminDashboard adminEmail={session.email} />
        ) : (
          <AdminLoginForm
            unauthorizedEmail={
              session.reason === "forbidden" ? session.email : null
            }
            misconfigured={session.reason === "misconfigured"}
          />
        )}
      </div>
    </section>
  );
}
