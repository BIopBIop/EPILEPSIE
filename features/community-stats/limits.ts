import type { RateLimitRule } from "@/lib/rate-limit";

// Limite de débit par utilisateur de l'enregistrement du choix de participation
export const STATS_CONSENT_RATE_LIMIT: RateLimitRule = { max: 10, windowSeconds: 60 };
