"use client";

import { useState } from "react";
import { devLogin } from "@/features/auth/dev-login";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function DevLoginButton() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      await devLogin();
      // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/calendrier");
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="w-full max-w-md rounded-xl border border-dashed border-warning-line bg-warning-soft py-2.5 text-sm font-medium text-warning-text disabled:opacity-50"
    >
      {loading ? t.auth.devLoginPending : t.auth.devLogin}
    </button>
  );
}