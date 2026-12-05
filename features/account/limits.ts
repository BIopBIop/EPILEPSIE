import type { RateLimitRule } from "@/lib/rate-limit";

// Ajout d'un email : chaque demande envoie un message, 5 demandes par heure et par utilisateur
export const ADD_EMAIL_RATE_LIMIT: RateLimitRule = { max: 5, windowSeconds: 60 * 60 };
