"use client";

import { useState } from "react";
import { addMyEmail } from "@/features/account/actions";
import { EMAIL_MAX_LENGTH, validateEmail } from "@/features/account/validate";
import { useI18n } from "@/lib/i18n/I18nProvider";

// Ajout d'un email par un compte inscrit avec un identifiant. L'adresse n'est enregistrée
// qu'après le clic sur le lien reçu : rien ne change dans la page avant cela.
export default function AddEmailForm() {
  const { t, format, error: translateError } = useI18n();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setMessage("");
    setError("");

    // Contrôle immédiat pour l'utilisateur ; le serveur refait la même validation
    const check = validateEmail(email);
    if (!check.ok) {
      setError(translateError(check.error));
      return;
    }

    setLoading(true);
    const result = await addMyEmail({ email: check.value });
    setLoading(false);
    if (!result.ok) {
      setError(translateError(result.error));
      return;
    }
    setMessage(format(t.account.emailLinkSent, { email: check.value }));
    setEmail("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{t.account.emailToAdd}</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={EMAIL_MAX_LENGTH}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          className="w-full rounded border bg-transparent p-2 sm:max-w-sm"
        />
      </label>
      <button
        type="submit"
        disabled={loading || email.trim() === ""}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? t.auth.sending : t.account.sendConfirmation}
      </button>
      {message && <p role="status" className="text-sm text-green-700 dark:text-green-400">✓ {message}</p>}
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}
