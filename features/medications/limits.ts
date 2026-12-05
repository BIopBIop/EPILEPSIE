import type { RateLimitRule } from "@/lib/rate-limit";

// Nombre maximal de traitements enregistrés par utilisateur (vérifié côté serveur)
export const MAX_MEDICATIONS_PER_USER = 200;

export const MEDICATION_LIMIT_MESSAGE =
  "Limite de 200 traitements atteinte. Supprime d'anciens traitements avant d'en ajouter.";

// Nombre maximal de prises enregistrées par utilisateur (environ 10 ans à 25 prises par jour)
export const MAX_INTAKES_PER_USER = 100_000;

export const INTAKE_LIMIT_MESSAGE =
  "Limite de 100 000 prises enregistrées atteinte. Supprime d'anciens traitements pour libérer de la place.";

// Une prise oubliée ou effectuée peut être renseignée jusqu'à 7 jours après la date prévue
export const INTAKE_RECORD_WINDOW_DAYS = 7;

// Nombre de jours affichés dans l'historique des prises
export const INTAKE_HISTORY_DAYS = 30;

// Limites de débit par utilisateur des Server Actions d'écriture
export const MEDICATION_WRITE_RATE_LIMIT: RateLimitRule = { max: 30, windowSeconds: 60 };
export const INTAKE_WRITE_RATE_LIMIT: RateLimitRule = { max: 60, windowSeconds: 60 };
