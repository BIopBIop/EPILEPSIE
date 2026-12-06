"use client";

import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/I18nProvider";

// Ouvre la boîte d'impression du navigateur (la mise en page d'impression masque le reste du site)
export default function PrintButton() {
  const { t } = useI18n();
  return (
    <Button icon="printer" onClick={() => window.print()}>
      {t.emergency.print}
    </Button>
  );
}
