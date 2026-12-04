import type { RateLimitRule } from "@/lib/rate-limit";

// Limite de débit par utilisateur de l'enregistrement de la fiche d'urgence
export const EMERGENCY_CARD_RATE_LIMIT: RateLimitRule = { max: 10, windowSeconds: 60 };
