"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface AdminLoginFormProps {
  unauthorizedEmail?: string | null;
  misconfigured?: boolean;
}

export function AdminLoginForm({
  unauthorizedEmail,
  misconfigured = false,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sign in right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  if (misconfigured) {
    return (
      <div className="card admin-login-card">
        <h1>Admin Sign In</h1>
        <div className="form-error-banner" role="alert">
          ADMIN_EMAIL is not configured in environment variables.
        </div>
      </div>
    );
  }

  if (unauthorizedEmail) {
    return (
      <div className="card admin-login-card">
        <h1>Access Denied</h1>
        <p>
          Signed in as <strong>{unauthorizedEmail}</strong>, which is not on
          the authorized admin allowlist.
        </p>
        <button
          type="button"
          className="btn btn--secondary btn--full"
          disabled={loading}
          onClick={handleSignOut}
        >
          {loading ? "Signing Out..." : "Sign Out & Switch Account"}
        </button>
      </div>
    );
  }

  return (
    <form className="card admin-login-card" onSubmit={handleLogin}>
      <div className="admin-login-card__header">
        <h1>Admin Sign In</h1>
        <p className="field__hint">
          Sign in with your authorized Supabase account to verify payments,
          inspect resumes, and manage orders.
        </p>
      </div>

      {error && (
        <div className="form-error-banner" role="alert">
          {error}
        </div>
      )}

      <div className="field">
        <label htmlFor="admin-email" className="field__label">
          Admin Email
        </label>
        <input
          id="admin-email"
          type="email"
          autoComplete="email"
          className="field__input"
          placeholder="admin@example.com"
          value={email}
          disabled={loading}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="admin-password" className="field__label">
          Password
        </label>
        <div className="admin-password-wrap">
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="field__input"
            value={password}
            disabled={loading}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="admin-password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="btn btn--primary btn--full"
        disabled={loading}
      >
        {loading ? "Signing In..." : "Sign In to Workspace"}
      </button>
    </form>
  );
}
