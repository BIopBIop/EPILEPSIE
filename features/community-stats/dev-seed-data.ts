import { SEIZURE_TRIGGERS, SEIZURE_TYPES, type SeizureTriggerCode, type SeizureTypeCode } from "@/features/calendar/options";

// Données FICTIVES pour tester les statistiques globales en développement (outil de dev).
// Aucune donnée réelle : noms, emails et crises sont générés. Fonctions pures, sans base.

// Préfixe des identifiants et domaine réservé (.invalid) : les comptes fictifs sont
// reconnaissables et supprimables sans toucher aux vrais comptes.
export const DEV_STATS_USER_PREFIX = "dev-stats-";
export const DEV_STATS_EMAIL_DOMAIN = "dev-stats.invalid";
export const DEV_STATS_USER_COUNT = 40;

// Générateur pseudo-aléatoire à graine (mulberry32) : mêmes données à chaque génération
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

// Noms saisis de façon variée pour montrer le regroupement par substance active.
// Trois profils sur dix sans traitement : assez pour que « sans traitement » dépasse le seuil
// de 10 personnes, sinon tout le bloc des traitements serait masqué.
const MEDICATION_NAMES = [
  ["Keppra 500 mg"],
  ["lévétiracétam 1000mg"],
  ["Lamictal 100 mg", "Urbanyl 10 mg"],
  ["Dépakine Chrono 500", "Traitement maison fictif"],
  [],
  ["LAMOTRIGINE"],
  ["Zonegran", "Keppra"],
  [],
  ["Tégrétol LP 200", "Vimpat 50mg"],
  [],
];

// Trois années seulement (12 à 17 ans, 26 à 35 ans, 46 à 60 ans) : chaque tranche réunit
// environ 12 personnes et s'affiche ; les autres tranches restent masquées, ce qui montre
// aussi les filtres désactivés pour effectif insuffisant.
const BIRTH_YEARS = [2012, 1998, 1975];

export type FakeSeizure = {
  occurredAt: Date;
  type: SeizureTypeCode;
  triggers: SeizureTriggerCode[];
};

export type FakeUser = {
  id: string;
  name: string;
  email: string;
  // true : accepte, false : refuse, null : n'a pas répondu (montre le filtrage du consentement)
  consented: boolean | null;
  birthYear: number | null;
  medicationNames: string[];
  seizures: FakeSeizure[];
};

const DAY_MS = 86_400_000;

/**
 * `count` utilisateurs fictifs : environ 85 % acceptent, quelques-uns refusent ou n'ont pas
 * répondu. Chacun a 3 à 14 crises sur les 400 derniers jours, un type dominant et 0 à 2 facteurs.
 */
export function buildFakeUsers(count = DEV_STATS_USER_COUNT, now = new Date(), seed = 106): FakeUser[] {
  const random = seededRandom(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];

  return Array.from({ length: count }, (_, i) => {
    const dominant = SEIZURE_TYPES[i % SEIZURE_TYPES.length];
    const seizureCount = 3 + Math.floor(random() * 12);
    const seizures: FakeSeizure[] = Array.from({ length: seizureCount }, () => {
      // Instant toujours passé : 0 à 399 jours, plus 1 à 23 heures, avant maintenant
      const daysAgo = Math.floor(random() * 400);
      const hoursAgo = 1 + Math.floor(random() * 23);
      const occurredAt = new Date(now.getTime() - daysAgo * DAY_MS - hoursAgo * 3_600_000);
      const triggerCount = Math.floor(random() * 3);
      const triggers = [...new Set(Array.from({ length: triggerCount }, () => pick(SEIZURE_TRIGGERS)))];
      return {
        occurredAt,
        type: random() < 0.6 ? dominant : pick(SEIZURE_TYPES),
        // Ordre de SEIZURE_TRIGGERS, comme l'application
        triggers: SEIZURE_TRIGGERS.filter((t) => triggers.includes(t)),
      };
    });

    const number = String(i + 1).padStart(2, "0");
    return {
      id: `${DEV_STATS_USER_PREFIX}${number}`,
      name: `Participant fictif ${number}`,
      email: `${DEV_STATS_USER_PREFIX}${number}@${DEV_STATS_EMAIL_DOMAIN}`,
      consented: i % 20 === 18 ? false : i % 20 === 19 ? null : true,
      birthYear: BIRTH_YEARS[i % BIRTH_YEARS.length],
      medicationNames: MEDICATION_NAMES[i % MEDICATION_NAMES.length],
      seizures,
    };
  });
}
