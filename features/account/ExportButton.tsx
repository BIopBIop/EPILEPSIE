"use client";

import { useState } from "react";
import { exportMyData } from "@/features/account/actions";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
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
      <Button variant="secondary" icon="download" onClick={handleExport} disabled={loading}>
        {loading ? t.account.exporting : t.account.exportButton}
      </Button>
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </div>
  );
}