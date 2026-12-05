import { createHash, timingSafeEqual } from "node:crypto";
import { computeCommunityStats } from "@/features/community-stats/compute";
import type { CommunityStatsInput, CommunityStatsSnapshot } from "@/features/community-stats/types";

// Actualisation quotidienne des statistiques globales : lecture des données consenties,
// calcul anonymisé, enregistrement de l'instantané du jour. Serveur uniquement.

// Longueur minimale du secret de la tâche planifiée
export const MIN_CRON_SECRET_LENGTH = 32;

export type RefreshDeps = {
  load: (now: Date) => Promise<CommunityStatsInput>;
  save: (snapshot: CommunityStatsSnapshot, now: Date) => Promise<string>;
};

export type RefreshResult = { day: string; computedAt: string; contributors: number };

export async function refreshCommunityStats(deps: RefreshDeps, now = new Date()): Promise<RefreshResult> {
  const input = await deps.load(now);
  const snapshot = computeCommunityStats(input, now);
  const day = await deps.save(snapshot, now);
  return { day, computedAt: snapshot.computedAt, contributors: snapshot.contributors };
}

/**
 * Vérifie l'en-tête `Authorization: Bearer <CRON_SECRET>` envoyé par la tâche planifiée
 * (Vercel Cron l'ajoute automatiquement) ou par un relancement manuel.
 * Comparaison en temps constant sur des empreintes de même longueur.
 * Sans secret configuré (ou trop court), aucune requête n'est acceptée.
 */
export function isAuthorizedRefresh(authorization: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < MIN_CRON_SECRET_LENGTH || !authorization) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
}
