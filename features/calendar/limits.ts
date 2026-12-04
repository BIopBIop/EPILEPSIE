import type { RateLimitRule } from "@/lib/rate-limit";

// Nombre maximal de crises enregistrées par utilisateur (vérifié côté serveur)
export const MAX_SEIZURES_PER_USER = 10_000;

export const SEIZURE_LIMIT_MESSAGE =
  "Limite de 10 000 crises atteinte. Supprime d'anciennes crises avant d'en ajouter.";

// Limite de débit par utilisateur des Server Actions d'écriture du calendrier
export const SEIZURE_WRITE_RATE_LIMIT: RateLimitRule = { max: 30, windowSeconds: 60 };
