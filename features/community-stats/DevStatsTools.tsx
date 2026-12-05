"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  devRefreshCommunityStats,
  devRemoveCommunityUsers,
  devSeedCommunityUsers,
} from "@/features/community-stats/dev-tools";

// Boutons de développement de la page /statistiques-globales. Affichés seulement si la page
// a vérifié isDevLoginEnabled() ; chaque action revérifie ce garde-fou côté serveur.
export default function DevStatsTools() {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function run(name: string, action: () => Promise<string | { error: string }>) {
    if (pending) return;
    setPending(name);
    setMessage("");
    setError("");
    const result = await action();
    setPending(null);
    if (typeof result === "string") {
      setMessage(result);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  const seed = () =>
    run("seed", async () => {
      const r = await devSeedCommunityUsers();
      return r.ok
        ? `${r.data.users} utilisateurs fictifs créés (${r.data.consenting} consentants, ${r.data.seizures} crises). Actualise maintenant les statistiques.`
        : { error: r.error.message };
    });

  const refresh = () =>
    run("refresh", async () => {
      const r = await devRefreshCommunityStats();
      return r.ok
        ? `Statistiques recalculées : ${r.data.contributors} participant(s), instantané du ${r.data.day}.`
        : { error: r.error.message };
    });

  const remove = () =>
    run("remove", async () => {
      const r = await devRemoveCommunityUsers();
      return r.ok
        ? `${r.data.users} utilisateur(s) fictif(s) supprimé(s). Actualise les statistiques pour mettre la page à jour.`
        : { error: r.error.message };
    });

  const buttonClass =
    "rounded border border-dashed border-amber-500 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 disabled:opacity-50 dark:text-amber-400 dark:hover:bg-amber-950";

  return (
    <section
      aria-labelledby="outils-dev-stats"
      className="space-y-3 rounded-xl border border-dashed border-amber-500 p-4"
    >
      <h2 id="outils-dev-stats" className="text-sm font-semibold text-amber-700 dark:text-amber-400">
        🛠 Outils de développement (absents en production)
      </h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={seed} disabled={pending !== null} className={buttonClass}>
          {pending === "seed" ? "Création…" : "Ajouter des utilisateurs fictifs"}
        </button>
        <button type="button" onClick={refresh} disabled={pending !== null} className={buttonClass}>
          {pending === "refresh" ? "Calcul…" : "Actualiser les statistiques maintenant"}
        </button>
        <button type="button" onClick={remove} disabled={pending !== null} className={buttonClass}>
          {pending === "remove" ? "Suppression…" : "Supprimer les utilisateurs fictifs"}
        </button>
      </div>
      {message && <p role="status" className="text-sm">✓ {message}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
