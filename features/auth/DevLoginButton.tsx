"use client";

import { useState } from "react";
import { FormMessage } from "@/components/ui/Alert";
import { devLogin } from "@/features/auth/dev-login";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function DevLoginButton() {
  const { t, error } = useI18n();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setMessage(null);
    try {
      const result = await devLogin();
      if (!result.ok) {
        // Cause affichée : base arrêtée, base non initialisée… avec la commande à lancer
        setMessage(result.error.message);
        setLoading(false);
        return;
      }
      // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/calendrier");
    } catch {
      // Serveur injoignable ou réponse inattendue
      setMessage(t.auth.devLoginFailed);
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        aria-describedby={message ? "dev-login-message" : undefined}
        className="w-full rounded-xl border border-dashed border-warning-line bg-warning-soft py-2.5 text-sm font-medium text-warning-text disabled:opacity-50"
      >
        {loading ? t.auth.devLoginPending : t.auth.devLogin}
      </button>
      {message && (
        <FormMessage tone="error" id="dev-login-message">
          {error(message)}
        </FormMessage>
      )}
    </div>
  );
}
