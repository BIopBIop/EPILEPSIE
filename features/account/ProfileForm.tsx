"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateMyProfile } from "@/features/account/actions";
import { NAME_MAX_LENGTH, validateName } from "@/features/account/validate";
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
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{t.account.displayName}</span>
        <input
          type="text"
          name="name"
          autoComplete="given-name"
          required
          maxLength={NAME_MAX_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={error ? true : undefined}
          className="w-full rounded border bg-transparent p-2 sm:max-w-sm"
        />
      </label>
      <button
        type="submit"
        disabled={loading || name.trim() === saved}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? t.common.saving : t.common.save}
      </button>
      {message && <p role="status" className="text-sm text-green-700 dark:text-green-400">✓ {message}</p>}
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}
