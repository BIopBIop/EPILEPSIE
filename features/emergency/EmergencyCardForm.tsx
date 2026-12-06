"use client";

import { useState } from "react";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { cardClasses } from "@/components/ui/Card";
import { Field, Input, Textarea } from "@/components/ui/Field";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/components/ui/cn";
import { saveEmergencyCard } from "@/features/emergency/actions";
import { emergencyCardSchema } from "@/features/emergency/schemas";
import type { EmergencyCardData } from "@/features/emergency/types";
import { firstIssueMessage } from "@/lib/action-result";
import { useI18n } from "@/lib/i18n/I18nProvider";

// Libellé de chaque champ : t.emergency.form[key]
const FIELDS: { key: keyof EmergencyCardData; multiline?: boolean; type?: string }[] = [
  { key: "fullName" },
  { key: "contactName" },
  { key: "contactPhone", type: "tel" },
  { key: "epilepsyType" },
  { key: "usualDuration" },
  { key: "doList", multiline: true },
  { key: "dontList", multiline: true },
  { key: "medications", multiline: true },
  { key: "allergies", multiline: true },
  { key: "neurologistName" },
  { key: "neurologistPhone", type: "tel" },
];

export default function EmergencyCardForm({ initial }: { initial: EmergencyCardData }) {
  const { t, error: translateError } = useI18n();
  const [data, setData] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    // Même schéma que le serveur : erreur affichée sans aller-retour
    const parsed = emergencyCardSchema.safeParse(data);
    if (!parsed.success) {
      setError(translateError(firstIssueMessage(parsed.error)));
      return;
    }
    setSaving(true);
    try {
      const result = await saveEmergencyCard(data);
      if (!result.ok) {
        setError(translateError(result.error.message));
        setSaving(false);
        return;
      }
      // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/urgence");
    } catch {
      // Erreur réseau : l'action n'a pas pu répondre
      setError(t.emergency.saveError);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn(cardClasses({ padding: "lg", raised: true }), "w-full max-w-2xl space-y-5")}>
      <div className="flex items-center gap-3">
        <IconTile name="firstAid" tone="red" />
        <h1 className="text-2xl font-bold text-ink">{t.emergency.formTitle}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(({ key, multiline, type }) => (
          <Field key={key} label={t.emergency.form[key]} className={multiline ? "sm:col-span-2" : undefined}>
            {multiline ? (
              <Textarea rows={4} value={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.value })} />
            ) : (
              <Input
                type={type ?? "text"}
                required={key === "fullName"}
                value={data[key]}
                onChange={(e) => setData({ ...data, [key]: e.target.value })}
              />
            )}
          </Field>
        ))}
      </div>

      {error && <FormMessage tone="error">{error}</FormMessage>}

      <Button type="submit" block disabled={saving}>
        {saving ? t.common.saving : t.common.save}
      </Button>
    </form>
  );
}
