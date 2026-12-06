"use client";

import { useId, useState } from "react";
import { changeMyPassword } from "@/features/account/actions";
import { PASSWORD_MIN_LENGTH, validatePasswordChange } from "@/features/account/validate";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n/I18nProvider";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ChangePasswordForm() {
  const { t, format, error: translateError } = useI18n();
  const [fields, setFields] = useState(EMPTY);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const hintId = useId();

  function update(key: keyof typeof EMPTY) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setFields((current) => ({ ...current, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setMessage("");
    setError("");

    // Contrôles immédiats ; le serveur revalide et Better Auth vérifie l'ancien mot de passe
    const check = validatePasswordChange(fields);
    if (!check.ok) {
      setError(translateError(check.error));
      return;
    }
    if (fields.newPassword !== fields.confirmPassword) {
      setError(t.account.confirmMismatch);
      return;
    }

    setLoading(true);
    const result = await changeMyPassword(check.value);
    setLoading(false);
    if (!result.ok) {
      setError(translateError(result.error));
      return;
    }
    setFields(EMPTY);
    setMessage(t.account.passwordChanged);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:max-w-sm" noValidate>
      <Field label={t.account.currentPassword}>
        <Input
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
          value={fields.currentPassword}
          onChange={update("currentPassword")}
        />
      </Field>
      {/* L'indication est hors du label : elle décrit le champ sans faire partie de son nom */}
      <Field label={t.account.newPassword} hint={format(t.account.passwordHint, { min: PASSWORD_MIN_LENGTH })} hintId={hintId}>
        <Input
          type="password"
          name="newPassword"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          value={fields.newPassword}
          onChange={update("newPassword")}
          aria-describedby={hintId}
        />
      </Field>
      <Field label={t.account.confirmPassword}>
        <Input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          value={fields.confirmPassword}
          onChange={update("confirmPassword")}
        />
      </Field>
      <Button type="submit" disabled={loading}>
        {loading ? t.account.changingPassword : t.account.changePassword}
      </Button>
      {message && <FormMessage tone="success">{message}</FormMessage>}
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </form>
  );
}
