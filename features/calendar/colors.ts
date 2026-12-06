import type { SeizureTypeCode } from "@/features/calendar/options";

// Couleur de chaque type de crise dans le calendrier (points des jours et légende). Ce sont
// des variables de thème (app/globals.css) : elles s'adaptent au thème sombre. La couleur
// accompagne toujours un texte (légende, détail du jour, nom accessible du jour).
export const SEIZURE_TYPE_COLORS: Record<SeizureTypeCode, string> = {
  TONIC_CLONIC: "var(--seizure-tonic-clonic)",
  ABSENCE: "var(--seizure-absence)",
  FOCAL: "var(--seizure-focal)",
  MYOCLONIC: "var(--seizure-myoclonic)",
  OTHER: "var(--seizure-other)",
};
