"use client";

import { useState } from "react";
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
    <form onSubmit={handleSubmit} className="w-full max-w-lg space-y-4 rounded-xl border p-6">
      <h1 className="text-2xl font-bold">{t.emergency.formTitle}</h1>

      {FIELDS.map(({ key, multiline, type }) => (
        <label key={key} className="block text-sm">
          <span className="mb-1 block">{t.emergency.form[key]}</span>
          {multiline ? (
            <textarea
              rows={4}
              value={data[key]}
              onChange={(e) => setData({ ...data, [key]: e.target.value })}
              className="w-full rounded border bg-transparent p-2"
            />
          ) : (
            <input
              type={type ?? "text"}
              required={key === "fullName"}
              value={data[key]}
              onChange={(e) => setData({ ...data, [key]: e.target.value })}
              className="w-full rounded border bg-transparent p-2"
            />
          )}
        </label>
      ))}

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? t.common.saving : t.common.save}
      </button>
    </form>
  );
}