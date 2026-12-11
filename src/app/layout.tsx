import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%231F3A8A'/%3E%3Ctext x='16' y='22' text-anchor='middle' font-family='system-ui,sans-serif' font-size='18' font-weight='700' fill='%23FFFFFF'%3ER%3C/text%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: "ResumeHelp | Resume Writing for Freshers in India",
  description:
    "Get an ATS-friendly resume for your first job or internship. Affordable resume writing for students and freshers in India, paid plans from ₹249.",
  icons: {
    icon: FAVICON_DATA_URI,
  },
};

export const viewport: Viewport = {
  themeColor: "#1F3A8A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
