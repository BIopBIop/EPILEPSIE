// Régions et départements français utilisés par la carte des neurologues.
// Codes INSEE du Code officiel géographique. Les noms des régions sont traduits dans les
// dictionnaires (information.neurologists.regions) ; les noms des départements sont des noms
// propres, affichés tels quels.

export const REGION_SLUGS = [
  "auvergne-rhone-alpes",
  "bourgogne-franche-comte",
  "bretagne",
  "centre-val-de-loire",
  "corse",
  "grand-est",
  "hauts-de-france",
  "ile-de-france",
  "normandie",
  "nouvelle-aquitaine",
  "occitanie",
  "pays-de-la-loire",
  "provence-alpes-cote-d-azur",
  "guadeloupe",
  "martinique",
  "guyane",
  "la-reunion",
  "mayotte",
] as const;

export type RegionSlug = (typeof REGION_SLUGS)[number];

export type Region = {
  slug: RegionSlug;
  /** Code INSEE de la région */
  code: string;
  /** Région d'outre-mer : affichée en encart sous la carte */
  overseas: boolean;
};

export const REGIONS: Region[] = [
  { slug: "auvergne-rhone-alpes", code: "84", overseas: false },
  { slug: "bourgogne-franche-comte", code: "27", overseas: false },
  { slug: "bretagne", code: "53", overseas: false },
  { slug: "centre-val-de-loire", code: "24", overseas: false },
  { slug: "corse", code: "94", overseas: false },
  { slug: "grand-est", code: "44", overseas: false },
  { slug: "hauts-de-france", code: "32", overseas: false },
  { slug: "ile-de-france", code: "11", overseas: false },
  { slug: "normandie", code: "28", overseas: false },
  { slug: "nouvelle-aquitaine", code: "75", overseas: false },
  { slug: "occitanie", code: "76", overseas: false },
  { slug: "pays-de-la-loire", code: "52", overseas: false },
  { slug: "provence-alpes-cote-d-azur", code: "93", overseas: false },
  { slug: "guadeloupe", code: "01", overseas: true },
  { slug: "martinique", code: "02", overseas: true },
  { slug: "guyane", code: "03", overseas: true },
  { slug: "la-reunion", code: "04", overseas: true },
  { slug: "mayotte", code: "06", overseas: true },
];

export type Department = { code: string; name: string; region: RegionSlug };

export const DEPARTMENTS: Department[] = [
  { code: "01", name: "Ain", region: "auvergne-rhone-alpes" },
  { code: "02", name: "Aisne", region: "hauts-de-france" },
  { code: "03", name: "Allier", region: "auvergne-rhone-alpes" },
  { code: "04", name: "Alpes-de-Haute-Provence", region: "provence-alpes-cote-d-azur" },
  { code: "05", name: "Hautes-Alpes", region: "provence-alpes-cote-d-azur" },
  { code: "06", name: "Alpes-Maritimes", region: "provence-alpes-cote-d-azur" },
  { code: "07", name: "Ardèche", region: "auvergne-rhone-alpes" },
  { code: "08", name: "Ardennes", region: "grand-est" },
  { code: "09", name: "Ariège", region: "occitanie" },
  { code: "10", name: "Aube", region: "grand-est" },
  { code: "11", name: "Aude", region: "occitanie" },
  { code: "12", name: "Aveyron", region: "occitanie" },
  { code: "13", name: "Bouches-du-Rhône", region: "provence-alpes-cote-d-azur" },
  { code: "14", name: "Calvados", region: "normandie" },
  { code: "15", name: "Cantal", region: "auvergne-rhone-alpes" },
  { code: "16", name: "Charente", region: "nouvelle-aquitaine" },
  { code: "17", name: "Charente-Maritime", region: "nouvelle-aquitaine" },
  { code: "18", name: "Cher", region: "centre-val-de-loire" },
  { code: "19", name: "Corrèze", region: "nouvelle-aquitaine" },
  { code: "2A", name: "Corse-du-Sud", region: "corse" },
  { code: "2B", name: "Haute-Corse", region: "corse" },
  { code: "21", name: "Côte-d'Or", region: "bourgogne-franche-comte" },
  { code: "22", name: "Côtes-d'Armor", region: "bretagne" },
  { code: "23", name: "Creuse", region: "nouvelle-aquitaine" },
  { code: "24", name: "Dordogne", region: "nouvelle-aquitaine" },
  { code: "25", name: "Doubs", region: "bourgogne-franche-comte" },
  { code: "26", name: "Drôme", region: "auvergne-rhone-alpes" },
  { code: "27", name: "Eure", region: "normandie" },
  { code: "28", name: "Eure-et-Loir", region: "centre-val-de-loire" },
  { code: "29", name: "Finistère", region: "bretagne" },
  { code: "30", name: "Gard", region: "occitanie" },
  { code: "31", name: "Haute-Garonne", region: "occitanie" },
  { code: "32", name: "Gers", region: "occitanie" },
  { code: "33", name: "Gironde", region: "nouvelle-aquitaine" },
  { code: "34", name: "Hérault", region: "occitanie" },
  { code: "35", name: "Ille-et-Vilaine", region: "bretagne" },
  { code: "36", name: "Indre", region: "centre-val-de-loire" },
  { code: "37", name: "Indre-et-Loire", region: "centre-val-de-loire" },
  { code: "38", name: "Isère", region: "auvergne-rhone-alpes" },
  { code: "39", name: "Jura", region: "bourgogne-franche-comte" },
  { code: "40", name: "Landes", region: "nouvelle-aquitaine" },
  { code: "41", name: "Loir-et-Cher", region: "centre-val-de-loire" },
  { code: "42", name: "Loire", region: "auvergne-rhone-alpes" },
  { code: "43", name: "Haute-Loire", region: "auvergne-rhone-alpes" },
  { code: "44", name: "Loire-Atlantique", region: "pays-de-la-loire" },
  { code: "45", name: "Loiret", region: "centre-val-de-loire" },
  { code: "46", name: "Lot", region: "occitanie" },
  { code: "47", name: "Lot-et-Garonne", region: "nouvelle-aquitaine" },
  { code: "48", name: "Lozère", region: "occitanie" },
  { code: "49", name: "Maine-et-Loire", region: "pays-de-la-loire" },
  { code: "50", name: "Manche", region: "normandie" },
  { code: "51", name: "Marne", region: "grand-est" },
  { code: "52", name: "Haute-Marne", region: "grand-est" },
  { code: "53", name: "Mayenne", region: "pays-de-la-loire" },
  { code: "54", name: "Meurthe-et-Moselle", region: "grand-est" },
  { code: "55", name: "Meuse", region: "grand-est" },
  { code: "56", name: "Morbihan", region: "bretagne" },
  { code: "57", name: "Moselle", region: "grand-est" },
  { code: "58", name: "Nièvre", region: "bourgogne-franche-comte" },
  { code: "59", name: "Nord", region: "hauts-de-france" },
  { code: "60", name: "Oise", region: "hauts-de-france" },
  { code: "61", name: "Orne", region: "normandie" },
  { code: "62", name: "Pas-de-Calais", region: "hauts-de-france" },
  { code: "63", name: "Puy-de-Dôme", region: "auvergne-rhone-alpes" },
  { code: "64", name: "Pyrénées-Atlantiques", region: "nouvelle-aquitaine" },
  { code: "65", name: "Hautes-Pyrénées", region: "occitanie" },
  { code: "66", name: "Pyrénées-Orientales", region: "occitanie" },
  { code: "67", name: "Bas-Rhin", region: "grand-est" },
  { code: "68", name: "Haut-Rhin", region: "grand-est" },
  { code: "69", name: "Rhône", region: "auvergne-rhone-alpes" },
  { code: "70", name: "Haute-Saône", region: "bourgogne-franche-comte" },
  { code: "71", name: "Saône-et-Loire", region: "bourgogne-franche-comte" },
  { code: "72", name: "Sarthe", region: "pays-de-la-loire" },
  { code: "73", name: "Savoie", region: "auvergne-rhone-alpes" },
  { code: "74", name: "Haute-Savoie", region: "auvergne-rhone-alpes" },
  { code: "75", name: "Paris", region: "ile-de-france" },
  { code: "76", name: "Seine-Maritime", region: "normandie" },
  { code: "77", name: "Seine-et-Marne", region: "ile-de-france" },
  { code: "78", name: "Yvelines", region: "ile-de-france" },
  { code: "79", name: "Deux-Sèvres", region: "nouvelle-aquitaine" },
  { code: "80", name: "Somme", region: "hauts-de-france" },
  { code: "81", name: "Tarn", region: "occitanie" },
  { code: "82", name: "Tarn-et-Garonne", region: "occitanie" },
  { code: "83", name: "Var", region: "provence-alpes-cote-d-azur" },
  { code: "84", name: "Vaucluse", region: "provence-alpes-cote-d-azur" },
  { code: "85", name: "Vendée", region: "pays-de-la-loire" },
  { code: "86", name: "Vienne", region: "nouvelle-aquitaine" },
  { code: "87", name: "Haute-Vienne", region: "nouvelle-aquitaine" },
  { code: "88", name: "Vosges", region: "grand-est" },
  { code: "89", name: "Yonne", region: "bourgogne-franche-comte" },
  { code: "90", name: "Territoire de Belfort", region: "bourgogne-franche-comte" },
  { code: "91", name: "Essonne", region: "ile-de-france" },
  { code: "92", name: "Hauts-de-Seine", region: "ile-de-france" },
  { code: "93", name: "Seine-Saint-Denis", region: "ile-de-france" },
  { code: "94", name: "Val-de-Marne", region: "ile-de-france" },
  { code: "95", name: "Val-d'Oise", region: "ile-de-france" },
  { code: "971", name: "Guadeloupe", region: "guadeloupe" },
  { code: "972", name: "Martinique", region: "martinique" },
  { code: "973", name: "Guyane", region: "guyane" },
  { code: "974", name: "La Réunion", region: "la-reunion" },
  { code: "976", name: "Mayotte", region: "mayotte" },
];

const DEPARTMENT_BY_CODE = new Map(DEPARTMENTS.map((department) => [department.code, department]));

export function isRegionSlug(value: unknown): value is RegionSlug {
  return typeof value === "string" && (REGION_SLUGS as readonly string[]).includes(value);
}

export function getDepartment(code: string): Department | undefined {
  return DEPARTMENT_BY_CODE.get(code);
}

export function departmentsOf(region: RegionSlug): Department[] {
  return DEPARTMENTS.filter((department) => department.region === region);
}

// Département d'un lieu d'exercice, d'après son code commune INSEE (5 caractères) :
// 97x pour l'outre-mer, 2A/2B pour la Corse, sinon les deux premiers caractères.
// Les collectivités d'outre-mer (975, 977, 978…) et l'étranger ne sont pas couverts.
export function departmentFromCommune(communeCode: string): Department | undefined {
  const code = communeCode.trim().toUpperCase();
  if (!/^(\d{5}|2[AB]\d{3})$/.test(code)) return undefined;
  return getDepartment(code.startsWith("97") ? code.slice(0, 3) : code.slice(0, 2));
}
