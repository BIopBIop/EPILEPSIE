"use client";

import { useState } from "react";
import { authClient } from "@/features/auth/auth-client";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import AuthCard from "@/features/auth/AuthCard";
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
    <AuthCard title={t.auth.forgotTitle}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label={t.auth.email}>
          <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>

        {sent && (
          <p role="status" className="text-sm text-success-text">
            {t.auth.resetLinkSent}
          </p>
        )}

        <Button type="submit" size="lg" block disabled={loading}>
          {loading ? t.auth.sending : t.auth.sendLink}
        </Button>
      </form>
    </AuthCard>
  );
}
