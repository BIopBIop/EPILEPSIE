"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";

export default function PrintButton() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
    >
      {t.emergency.print}
    </button>
  );
}