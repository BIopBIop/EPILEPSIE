"use client";

import { useState } from "react";
import { exportMyData } from "@/features/account/actions";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function ExportButton() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleExport() {
    setLoading(true);
    setError("");
    try {
      const data = await exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t.account.exportFileName}-${data.exportedAt.slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t.account.exportError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleExport}
        disabled={loading}
        className="rounded border px-4 py-2 hover:bg-gray-200 disabled:opacity-50 dark:hover:bg-gray-800"
      >
        {loading ? t.account.exporting : t.account.exportButton}
      </button>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}