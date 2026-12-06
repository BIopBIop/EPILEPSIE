"use client";

import { useState } from "react";
import { authClient } from "@/features/auth/auth-client";
import { FormMessage } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import AuthCard from "@/features/auth/AuthCard";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function ResetPasswordForm({ token }: { token: string }) {
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await authClient.resetPassword({ newPassword: password, token });

    setLoading(false);
    if (error) {
      setError(t.auth.resetLinkInvalid);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <AuthCard title={t.auth.newPasswordTitle}>
        <p role="status" className="text-sm text-success-text">{t.auth.passwordChanged}</p>
        <ButtonLink href="/connexion" block>{t.auth.signInButton}</ButtonLink>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.auth.newPasswordTitle}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label={t.auth.passwordLabel}>
          <Input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        {error && <FormMessage tone="error">{error}</FormMessage>}

        <Button type="submit" size="lg" block disabled={loading}>
          {loading ? t.auth.pleaseWait : t.common.save}
        </Button>
      </form>
    </AuthCard>
  );
}
