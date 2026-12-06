"use client";

import { useState } from "react";
import { authClient } from "@/features/auth/auth-client";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function ForgotPasswordForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await authClient.requestPasswordReset({
      email,
      redirectTo: "/reinitialiser-mot-de-passe",
    });
    setLoading(false);
    // Message identique que le compte existe ou non (pas d'énumération de comptes).
    setSent(true);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-xl border p-6">
      <h1 className="text-2xl font-bold">{t.auth.forgotTitle}</h1>

      <label className="block text-sm">
        <span className="mb-1 block">{t.auth.email}</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border bg-transparent p-2"
        />
      </label>

      {sent && (
        <p role="status" className="text-sm">
          {t.auth.resetLinkSent}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? t.auth.sending : t.auth.sendLink}
      </button>
    </form>
  );
}