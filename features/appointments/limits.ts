import type { RateLimitRule } from "@/lib/rate-limit";

// Nombre maximal de rendez-vous enregistrés par utilisateur (vérifié côté serveur)
export const MAX_APPOINTMENTS_PER_USER = 2_000;

export const APPOINTMENT_LIMIT_MESSAGE =
  "Limite de 2 000 rendez-vous atteinte. Supprime d'anciens rendez-vous avant d'en ajouter.";

// Limite de débit par utilisateur des Server Actions d'écriture des rendez-vous
export const APPOINTMENT_WRITE_RATE_LIMIT: RateLimitRule = { max: 30, windowSeconds: 60 };
