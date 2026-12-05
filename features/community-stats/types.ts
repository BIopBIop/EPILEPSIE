import type { AgeBracketCode, PeriodCode } from "@/features/community-stats/options";
import type { MedicationCategory } from "@/features/community-stats/medication-catalog";
import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";

// ─── Données d'entrée du calcul ───────────────────────────────────────────────
// Lues côté serveur pour les seuls utilisateurs ayant consenti. Aucun identifiant,
// nom ni email : un participant n'est qu'une position dans la liste.

export type ParticipantSeizure = {
  occurredAt: Date;
  timeZone: string;
  type: SeizureTypeCode;
  triggers: SeizureTriggerCode[];
};

export type Participant = {
  birthYear: number | null;
  // Noms des traitements en cours (non archivés, non terminés), tels que saisis
  medicationNames: string[];
  seizures: ParticipantSeizure[];
};

export type CommunityStatsInput = {
  registeredUsers: number;
  participants: Participant[];
};

// ─── Résultat publié (instantané) ─────────────────────────────────────────────
// Uniquement des agrégats dont chaque valeur affichée concerne au moins MIN_USERS
// utilisateurs distincts. C'est ce JSON qui est enregistré en base et lu par la page.

export type DistributionItem = { code: string; label: string; count: number };

export type Distribution = {
  // Dénominateur des pourcentages (crises ou utilisateurs de la vue)
  base: number;
  // Catégories affichables, de la plus fréquente à la moins fréquente
  items: DistributionItem[];
  // Total des catégories masquées regroupées, null si aucune n'est masquée
  grouped: number | null;
};

export type MonthPoint = { month: string; count: number | null }; // AAAA-MM ; null = masqué

export type QuarterDistribution = { quarter: string; distribution: Distribution | null }; // AAAA-T1

export type ViewStats = {
  users: number;
  seizures: number;
  byType: Distribution;
  byTrigger: Distribution;
  byAge: Distribution;
  // Évolutions : seulement pour la période « depuis le début »
  monthly: MonthPoint[] | null;
  typesByQuarter: QuarterDistribution[] | null;
  triggersByQuarter: QuarterDistribution[] | null;
};

export type TreatmentStats = {
  // Utilisateurs avec et sans traitement en cours renseigné
  withTreatment: Distribution;
  byMedication: Distribution;
  byCategory: Distribution;
};

export type AgeFilter = AgeBracketCode | "all";
export type TypeFilter = SeizureTypeCode | "all";

export type ViewKey = `${PeriodCode}|${AgeFilter}|${TypeFilter}`;

export type CommunityStatsSnapshot = {
  version: 1;
  computedAt: string; // instant ISO du calcul
  minUsers: number;
  registeredUsers: number;
  contributors: number;
  // null tant que les participants sont moins de MIN_USERS
  treatments: TreatmentStats | null;
  // Une vue par combinaison de filtres autorisée ; null si son effectif est insuffisant
  views: Partial<Record<ViewKey, ViewStats | null>>;
};

export type { MedicationCategory };
