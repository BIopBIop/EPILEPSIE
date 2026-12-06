// Types et déclencheurs de crise. La base stocke des codes stables (énumérations Prisma
// SeizureType et SeizureTrigger) ; les libellés français ne vivent que dans l'application.
// Sans import : aussi utilisé par le script de vérification de la migration (Node seul).
// Toute modification d'un code doit suivre prisma/schema.prisma (voir options.test.ts).

export const SEIZURE_TYPES = ["ABSENCE", "FOCAL", "MYOCLONIC", "TONIC_CLONIC", "OTHER"] as const;
export type SeizureTypeCode = (typeof SEIZURE_TYPES)[number];

export const SEIZURE_TYPE_LABELS: Record<SeizureTypeCode, string> = {
  ABSENCE: "Absence",
  FOCAL: "Crise focale",
  MYOCLONIC: "Myoclonie",
  TONIC_CLONIC: "Crise tonico-clonique",
  OTHER: "Autre",
};

export const SEIZURE_TRIGGERS = [
  "FATIGUE",
  "SLEEP_DEPRIVATION",
  "STRESS",
  "MISSED_MEDICATION",
  "OTHER",
] as const;
export type SeizureTriggerCode = (typeof SEIZURE_TRIGGERS)[number];

export const SEIZURE_TRIGGER_LABELS: Record<SeizureTriggerCode, string> = {
  FATIGUE: "Fatigue",
  SLEEP_DEPRIVATION: "Manque de sommeil",
  STRESS: "Stress",
  MISSED_MEDICATION: "Oubli de traitement",
  OTHER: "Autre",
};

// Libellé d'une crise sans déclencheur coché (liste vide en base)
export const NO_TRIGGER_LABEL = "Aucun identifié";

// Libellés affichés dans une langue. Les libellés français ci-dessus sont repris par le
// dictionnaire français (lib/i18n/messages/fr.ts, section seizure) ; chaque autre langue
// fournit les siens, passés à ces fonctions (i18n.t.seizure). Sans argument : français.
export type SeizureLabels = {
  types: Record<SeizureTypeCode, string>;
  triggers: Record<SeizureTriggerCode, string>;
  noTrigger: string;
};

export const FRENCH_SEIZURE_LABELS: SeizureLabels = {
  types: SEIZURE_TYPE_LABELS,
  triggers: SEIZURE_TRIGGER_LABELS,
  noTrigger: NO_TRIGGER_LABEL,
};

export function seizureTypeLabel(code: SeizureTypeCode, labels: SeizureLabels = FRENCH_SEIZURE_LABELS): string {
  return labels.types[code];
}

// ["STRESS"] -> ["Stress"] ; [] -> ["Aucun identifié"]
export function triggerLabels(
  triggers: readonly SeizureTriggerCode[],
  labels: SeizureLabels = FRENCH_SEIZURE_LABELS,
): string[] {
  return triggers.length === 0 ? [labels.noTrigger] : triggers.map((t) => labels.triggers[t]);
}

// ["FATIGUE", "STRESS"] -> "Fatigue, Stress"
export function formatTriggers(
  triggers: readonly SeizureTriggerCode[],
  labels: SeizureLabels = FRENCH_SEIZURE_LABELS,
): string {
  return triggerLabels(triggers, labels).join(", ");
}

// Déclencheurs sans doublon, dans l'ordre de SEIZURE_TRIGGERS : l'ordre de saisie n'a pas de sens
export function normalizeTriggers(triggers: readonly SeizureTriggerCode[]): SeizureTriggerCode[] {
  return SEIZURE_TRIGGERS.filter((t) => triggers.includes(t));
}
