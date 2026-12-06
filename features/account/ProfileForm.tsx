"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateMyProfile } from "@/features/account/actions";
import { NAME_MAX_LENGTH, validateName } from "@/features/account/validate";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function ProfileForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const { t, error: translateError } = useI18n();
  const [name, setName] = useState(initialName);
  const [saved, setSaved] = useState(initialName);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setMessage("");
    setError("");

    // Contrôle immédiat pour l'utilisateur ; le serveur refait la même validation
    const check = validateName(name);
    if (!check.ok) {
      setError(translateError(check.error));
      return;
    }

    setLoading(true);
    const result = await updateMyProfile({ name: check.value });
    setLoading(false);
    if (!result.ok) {
      setError(translateError(result.error));
      return;
    }
    setName(check.value);
    setSaved(check.value);
    setMessage(t.account.profileSaved);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <Field label={t.account.displayName} className="sm:max-w-sm">
        <Input
          type="text"
          name="name"
          autoComplete="given-name"
          required
          maxLength={NAME_MAX_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={error ? true : undefined}
        />
      </Field>
      <Button type="submit" disabled={loading || name.trim() === saved}>
        {loading ? t.common.saving : t.common.save}
      </Button>
      {message && <FormMessage tone="success">{message}</FormMessage>}
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </form>
  );
}
