import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";

// Conversion des crises enregistrées avant la migration 20261209120000_structure_seizures
// (date, heure, type, déclencheur en texte) vers le modèle structuré.
//
// La migration fait cette conversion en SQL ; ce module en est la référence côté application,
// utilisée par le test d'intégration et par `pnpm run prisma:verifier-crises`.
// Toute modification ici doit rester cohérente avec le SQL de la migration (voir prisma/README.md).
//
// Aucun import à l'exécution (le script de vérification tourne avec Node seul) : les fonctions
// de date sont fournies par l'appelant (validate-date.ts et lib/time-zone.ts).

// Fuseau des crises saisies avant l'enregistrement du fuseau
export const LEGACY_TIME_ZONE = "Europe/Paris";

export const LEGACY_TYPE_CODES: Readonly<Record<string, SeizureTypeCode>> = {
  Absence: "ABSENCE",
  "Crise focale": "FOCAL",
  Myoclonie: "MYOCLONIC",
  "Crise tonico-clonique": "TONIC_CLONIC",
  Autre: "OTHER",
};

export const LEGACY_TRIGGER_CODES: Readonly<Record<string, readonly SeizureTriggerCode[]>> = {
  "Aucun identifié": [],
  Fatigue: ["FATIGUE"],
  "Manque de sommeil": ["SLEEP_DEPRIVATION"],
  Stress: ["STRESS"],
  "Oubli de traitement": ["MISSED_MEDICATION"],
  Autre: ["OTHER"],
};

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export type LegacySeizureRow = {
  date: string | null;
  time: string | null;
  type: string | null;
  trigger: string | null;
  createdAt: Date;
};

export type LegacyConversion = {
  occurredAt: Date;
  timeZone: string;
  type: SeizureTypeCode;
  triggers: SeizureTriggerCode[];
  // Cas non convertis tels quels, comptés par le script de vérification
  issues: {
    // Date ou heure illisible : la date d'enregistrement (createdAt) est utilisée
    dateFallback: boolean;
    // Type inconnu : "OTHER"
    unknownType: boolean;
    // Déclencheur inconnu : ["OTHER"]
    unknownTrigger: boolean;
  };
};

export type LegacyDateTools = {
  isValidDate: (key: string) => boolean;
  toInstant: (date: string, time: string, timeZone: string) => Date;
};

export function convertLegacySeizure(row: LegacySeizureRow, tools: LegacyDateTools): LegacyConversion {
  const readable =
    row.date !== null && row.time !== null && tools.isValidDate(row.date) && TIME_REGEX.test(row.time);
  const knownType = row.type !== null && Object.hasOwn(LEGACY_TYPE_CODES, row.type);
  const knownTrigger = row.trigger !== null && Object.hasOwn(LEGACY_TRIGGER_CODES, row.trigger);

  return {
    occurredAt: readable ? tools.toInstant(row.date!, row.time!, LEGACY_TIME_ZONE) : row.createdAt,
    timeZone: LEGACY_TIME_ZONE,
    type: knownType ? LEGACY_TYPE_CODES[row.type!] : "OTHER",
    triggers: knownTrigger ? [...LEGACY_TRIGGER_CODES[row.trigger!]] : ["OTHER"],
    issues: { dateFallback: !readable, unknownType: !knownType, unknownTrigger: !knownTrigger },
  };
}
