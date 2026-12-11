# ResumeHelp

ResumeHelp (`resumehelp.in`) built with Next.js App Router, Supabase Database + Private Storage, and Supabase Auth.

## Environment Variables

Copy `.env.example` to `.env.local` (and configure the same keys in Vercel Project Settings -> Environment Variables):

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL (`https://<project-ref>.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase Publishable Key (`sb_publishable_...`)
- `SUPABASE_SECRET_KEY` — Supabase Secret Key (`sb_secret_...`, **server-only; never expose in browser code or commit to Git**)
- `ADMIN_EMAIL` — Authorized admin email address(es) for `/admin` (comma-separated if multiple)
- `GEMINI_API_KEY` — Google AI Studio Gemini API Key (**server-only; never expose in browser code or commit to Git**)

## Routes

- `/` — Main landing page
- `/order` — Paid resume order form (`Student Standard ₹249`, `Student Premium ₹699`, optional ₹99 add-ons)
- `/free-resume-check` — AI-powered free resume check (PDF/DOCX instant 5-category report via Gemini)
- `/admin` — Protected admin dashboard (requires Supabase Auth login matching `ADMIN_EMAIL`)
- `/privacy` — Privacy Notice
- `/refund-policy` — Refund & Revision Policy

## Expected Supabase Schema Values

- `public.resume_orders`:
  - `selected_plan`: `"Student Standard"` or `"Student Premium"`
  - `addons`: `text[]` of `"LinkedIn Headline & Summary"` and/or `"Cover Letter Template"` (or `{}`)
  - `payment_status`: `"pending"`, `"paid"`, `"failed"`, `"refunded"`
  - `order_status`: `"new"`, `"in_progress"`, `"completed"`, `"cancelled"`
- `public.free_resume_checks`:
  - `feedback_status`: `"new"`, `"in_progress"`, `"completed"`
- Private Storage Bucket: `resumes` (`public = false`, max 10 MB, PDF/DOC/DOCX)
