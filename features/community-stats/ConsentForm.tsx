"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { saveMyStatsConsent } from "@/features/community-stats/actions";
import { MIN_BIRTH_YEAR } from "@/features/community-stats/options";
import { statsConsentSchema } from "@/features/community-stats/schemas";

export type ConsentFormProps = {
  // null : la question n'a pas encore reçu de réponse (aucun choix présélectionné)
  initial: { consented: boolean; birthYear: number | null } | null;
};

// Choix explicite : « oui » n'est jamais présélectionné. L'année de naissance est facultative.
export default function ConsentForm({ initial }: ConsentFormProps) {
  const router = useRouter();
  const id = useId();
  const [choice, setChoice] = useState<"yes" | "no" | null>(
    initial === null ? null : initial.consented ? "yes" : "no",
  );
  const [birthYear, setBirthYear] = useState(initial?.birthYear ? String(initial.birthYear) : "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const currentYear = new Date().getFullYear();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setMessage("");
    setError("");
    if (choice === null) {
      setError("Choisis si tu acceptes de contribuer ou non.");
      return;
    }

    const consented = choice === "yes";
    const trimmed = birthYear.trim();
    const input = { consented, birthYear: consented && trimmed !== "" ? Number(trimmed) : null };
    // Contrôle immédiat ; le serveur refait la même validation
    const check = statsConsentSchema(currentYear).safeParse(input);
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? "Informations invalides.");
      return;
    }

    setLoading(true);
    const result = await saveMyStatsConsent(check.data);
    setLoading(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    if (!result.data.consented) setBirthYear("");
    setMessage(
      result.data.consented
        ? "Merci ! Tes données anonymisées seront prises en compte au prochain calcul."
        : "Ton choix est enregistré : tes données ne sont pas utilisées pour les statistiques globales.",
    );
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">Contribuer aux statistiques globales anonymisées ?</legend>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name={`${id}-choix`}
            value="yes"
            checked={choice === "yes"}
            onChange={() => setChoice("yes")}
            className="mt-1"
          />
          <span>Oui, j&apos;accepte que mes données soient utilisées de façon anonyme</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name={`${id}-choix`}
            value="no"
            checked={choice === "no"}
            onChange={() => setChoice("no")}
            className="mt-1"
          />
          <span>Non, je ne souhaite pas contribuer</span>
        </label>
      </fieldset>

      {choice === "yes" && (
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Année de naissance de la personne suivie (facultatif)</span>
          <span id={`${id}-aide`} className="mb-1 block text-xs text-zinc-600 dark:text-zinc-400">
            Sert uniquement à classer les crises par tranche d&apos;âge. Laisse vide pour ne pas la donner.
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_BIRTH_YEAR}
            max={currentYear}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            aria-describedby={`${id}-aide`}
            aria-invalid={error ? true : undefined}
            className="w-32 rounded border bg-transparent p-2"
          />
        </label>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Enregistrement…" : "Valider mon choix"}
      </button>
      {message && <p role="status" className="text-sm text-green-700 dark:text-green-400">✓ {message}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
