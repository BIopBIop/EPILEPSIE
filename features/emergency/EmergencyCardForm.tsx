"use client";

import { useState } from "react";
import { saveEmergencyCard } from "@/features/emergency/actions";
import { emergencyCardSchema } from "@/features/emergency/schemas";
import type { EmergencyCardData } from "@/features/emergency/types";
import { firstIssueMessage } from "@/lib/action-result";

const FIELDS: { key: keyof EmergencyCardData; label: string; multiline?: boolean; type?: string }[] = [
  { key: "fullName", label: "Mon nom complet" },
  { key: "contactName", label: "Personne à contacter" },
  { key: "contactPhone", label: "Téléphone de cette personne", type: "tel" },
  { key: "epilepsyType", label: "Type d'épilepsie" },
  { key: "usualDuration", label: "Durée habituelle de mes crises" },
  { key: "doList", label: "Gestes à faire (une ligne par geste)", multiline: true },
  { key: "dontList", label: "Gestes à éviter (une ligne par geste)", multiline: true },
  { key: "medications", label: "Médicaments importants", multiline: true },
  { key: "allergies", label: "Allergies", multiline: true },
  { key: "neurologistName", label: "Nom du neurologue" },
  { key: "neurologistPhone", label: "Téléphone du neurologue", type: "tel" },
];

export default function EmergencyCardForm({ initial }: { initial: EmergencyCardData }) {
  const [data, setData] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    // Même schéma que le serveur : erreur affichée sans aller-retour
    const parsed = emergencyCardSchema.safeParse(data);
    if (!parsed.success) {
      setError(firstIssueMessage(parsed.error));
      return;
    }
    setSaving(true);
    try {
      const result = await saveEmergencyCard(data);
      if (!result.ok) {
        setError(result.error.message);
        setSaving(false);
        return;
      }
      // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/urgence");
    } catch {
      // Erreur réseau : l'action n'a pas pu répondre
      setError("Impossible d'enregistrer la fiche. Réessaie.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg space-y-4 rounded-xl border p-6">
      <h1 className="text-2xl font-bold">Ma fiche d&apos;urgence</h1>

      {FIELDS.map(({ key, label, multiline, type }) => (
        <label key={key} className="block text-sm">
          <span className="mb-1 block">{label}</span>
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

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}