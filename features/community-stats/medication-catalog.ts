// Regroupement des traitements saisis librement (« Keppra 500 mg », « lévétiracétam »,
// « LEVETIRACETAM ») sous une substance active et une famille, pour les statistiques globales.
//
// Liste indicative des principaux antiépileptiques (DCI et quelques noms commerciaux courants
// en France et en Belgique). Les familles sont une présentation simplifiée par mécanisme
// d'action principal : elle reste à faire relire par un professionnel de santé, comme les
// fiches de features/information/traitements.ts. Aucune dose n'est conservée.
//
// Un nom non reconnu n'est jamais affiché tel quel : il est compté dans « Autre traitement ».

export const MEDICATION_CATEGORIES = {
  SODIUM: "Bloqueurs des canaux sodiques",
  SV2A: "Modulateurs de la protéine SV2A",
  BENZODIAZEPINE: "Benzodiazépines",
  GABA: "Autres traitements GABAergiques",
  CALCIUM: "Bloqueurs des canaux calciques",
  BROAD: "Mécanismes multiples ou autres",
  OTHER: "Non classé",
} as const;

export type MedicationCategory = keyof typeof MEDICATION_CATEGORIES;

type CatalogEntry = {
  code: string;
  label: string;
  category: MedicationCategory;
  // Noms reconnus, déjà normalisés (minuscules, sans accent)
  aliases: string[];
};

export const MEDICATION_CATALOG: CatalogEntry[] = [
  { code: "carbamazepine", label: "Carbamazépine", category: "SODIUM", aliases: ["carbamazepine", "tegretol"] },
  { code: "oxcarbazepine", label: "Oxcarbazépine", category: "SODIUM", aliases: ["oxcarbazepine", "trileptal"] },
  { code: "eslicarbazepine", label: "Eslicarbazépine", category: "SODIUM", aliases: ["eslicarbazepine", "zebinix"] },
  { code: "lamotrigine", label: "Lamotrigine", category: "SODIUM", aliases: ["lamotrigine", "lamictal"] },
  { code: "phenytoine", label: "Phénytoïne", category: "SODIUM", aliases: ["phenytoine", "phenytoin", "dihydan", "di hydan"] },
  { code: "lacosamide", label: "Lacosamide", category: "SODIUM", aliases: ["lacosamide", "vimpat"] },
  { code: "rufinamide", label: "Rufinamide", category: "SODIUM", aliases: ["rufinamide", "inovelon"] },
  { code: "cenobamate", label: "Cénobamate", category: "SODIUM", aliases: ["cenobamate", "ontozry"] },
  { code: "levetiracetam", label: "Lévétiracétam", category: "SV2A", aliases: ["levetiracetam", "keppra"] },
  { code: "brivaracetam", label: "Brivaracétam", category: "SV2A", aliases: ["brivaracetam", "briviact"] },
  { code: "clobazam", label: "Clobazam", category: "BENZODIAZEPINE", aliases: ["clobazam", "urbanyl", "likozam", "frisium"] },
  { code: "clonazepam", label: "Clonazépam", category: "BENZODIAZEPINE", aliases: ["clonazepam", "rivotril"] },
  { code: "diazepam", label: "Diazépam", category: "BENZODIAZEPINE", aliases: ["diazepam", "valium"] },
  { code: "midazolam", label: "Midazolam", category: "BENZODIAZEPINE", aliases: ["midazolam", "buccolam"] },
  { code: "phenobarbital", label: "Phénobarbital", category: "GABA", aliases: ["phenobarbital", "gardenal"] },
  { code: "primidone", label: "Primidone", category: "GABA", aliases: ["primidone", "mysoline"] },
  { code: "vigabatrin", label: "Vigabatrin", category: "GABA", aliases: ["vigabatrin", "sabril"] },
  { code: "tiagabine", label: "Tiagabine", category: "GABA", aliases: ["tiagabine", "gabitril"] },
  { code: "stiripentol", label: "Stiripentol", category: "GABA", aliases: ["stiripentol", "diacomit"] },
  { code: "ethosuximide", label: "Éthosuximide", category: "CALCIUM", aliases: ["ethosuximide", "zarontin"] },
  { code: "gabapentine", label: "Gabapentine", category: "CALCIUM", aliases: ["gabapentine", "gabapentin", "neurontin"] },
  { code: "pregabaline", label: "Prégabaline", category: "CALCIUM", aliases: ["pregabaline", "pregabalin", "lyrica"] },
  {
    code: "valproate",
    label: "Valproate",
    category: "BROAD",
    aliases: ["valproate", "valproique", "valproate de sodium", "depakine", "depakote", "micropakine", "depakine chrono"],
  },
  { code: "topiramate", label: "Topiramate", category: "BROAD", aliases: ["topiramate", "epitomax", "topamax"] },
  { code: "zonisamide", label: "Zonisamide", category: "BROAD", aliases: ["zonisamide", "zonegran"] },
  { code: "felbamate", label: "Felbamate", category: "BROAD", aliases: ["felbamate", "taloxa"] },
  { code: "perampanel", label: "Pérampanel", category: "BROAD", aliases: ["perampanel", "fycompa"] },
  { code: "cannabidiol", label: "Cannabidiol", category: "BROAD", aliases: ["cannabidiol", "epidyolex"] },
  { code: "fenfluramine", label: "Fenfluramine", category: "BROAD", aliases: ["fenfluramine", "fintepla"] },
];

export const OTHER_MEDICATION = { code: "other", label: "Autre traitement (non reconnu)", category: "OTHER" } as const;

export type NormalizedMedication = { code: string; label: string; category: MedicationCategory };

// « Dépakine® Chrono 500mg » -> "depakine chrono" : minuscules, sans accent, sans chiffre
// ni unité, ponctuation remplacée par des espaces
export function normalizeMedicationText(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\b(mg|g|µg|ug|ml|lp|cp|comprime|comprimes|gelule|gelules|sachet|sachets|sirop|buvable|solution)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Alias du plus long au plus court : « depakine chrono » avant « depakine »
const ALIASES = MEDICATION_CATALOG.flatMap((entry) => entry.aliases.map((alias) => ({ alias, entry }))).sort(
  (a, b) => b.alias.length - a.alias.length,
);

/**
 * Substance active et famille d'un nom saisi. Reconnaît un alias présent comme mot ou
 * groupe de mots entier (« keppra lp » -> Lévétiracétam). Sinon : « Autre traitement ».
 */
export function normalizeMedication(name: string): NormalizedMedication {
  const text = ` ${normalizeMedicationText(name)} `;
  const match = ALIASES.find(({ alias }) => text.includes(` ${alias} `));
  if (!match) return { ...OTHER_MEDICATION };
  const { code, label, category } = match.entry;
  return { code, label, category };
}
