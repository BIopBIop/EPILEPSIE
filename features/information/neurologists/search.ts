import { getDepartment, isRegionSlug, REGION_SLUGS, type RegionSlug } from "@/features/information/neurologists/regions";
import type { Neurologist, NeurologistFilters, PracticeSite, SortOrder } from "@/features/information/neurologists/types";

// Lecture des filtres de /annuaire/neurologues depuis l'URL et recherche dans les données.
// ?region=bretagne&departement=35&ville=rennes&tri=ville&page=2
// Toute valeur inconnue est ignorée : l'URL ne peut rien demander d'autre qu'un filtre prévu.

type Params = Record<string, string | string[] | undefined>;

const MAX_CITY_LENGTH = 80;
/** Neurologues par page : l'Île-de-France en compte plusieurs centaines */
export const PAGE_SIZE = 30;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseFilters(params: Params): NeurologistFilters {
  const regionParam = single(params.region)?.trim().toLowerCase();
  const region = isRegionSlug(regionParam) ? regionParam : null;
  const unknownRegion = Boolean(regionParam) && region === null;

  // Le département n'est gardé que s'il appartient à la région choisie
  const departmentParam = single(params.departement)?.trim().toUpperCase() ?? "";
  const department = region && getDepartment(departmentParam)?.region === region ? departmentParam : null;

  const city = (single(params.ville) ?? "").trim().slice(0, MAX_CITY_LENGTH);
  const sort: SortOrder = single(params.tri) === "ville" ? "city" : "name";
  // Entier positif, sinon la première page ; le maximum est appliqué par paginate()
  const pageParam = Number(single(params.page));
  const page = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;
  return { region, unknownRegion, department, city, sort, page };
}

// Texte comparable : sans accents, sans casse, tirets et apostrophes remplacés par des espaces,
// « st »/« ste » lus comme « saint »/« sainte » (« St-Malo » trouve « Saint-Malo »)
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bste\b/g, "sainte")
    .replace(/\bst\b/g, "saint");
}

function matchesSite(site: PracticeSite, filters: NeurologistFilters, city: string): boolean {
  return (
    site.region === filters.region &&
    (!filters.department || site.department === filters.department) &&
    (!city || normalizeText(site.city).includes(city) || site.postalCode.startsWith(city))
  );
}

// Neurologues de la région choisie. Chaque résultat ne garde que ses lieux d'exercice qui
// correspondent aux filtres (un praticien qui exerce à Rennes et à Paris n'apparaît en
// Bretagne qu'avec son adresse de Rennes).
export function searchNeurologists(neurologists: Neurologist[], filters: NeurologistFilters): Neurologist[] {
  if (!filters.region) return [];
  const city = normalizeText(filters.city);
  const results: Neurologist[] = [];
  for (const neurologist of neurologists) {
    const sites = neurologist.sites.filter((site) => matchesSite(site, filters, city));
    if (sites.length > 0) results.push({ ...neurologist, sites });
  }
  if (filters.sort === "name") return results; // les données sont déjà triées par nom
  const collator = new Intl.Collator("fr", { sensitivity: "base" });
  return results.toSorted(
    (a, b) =>
      collator.compare(a.sites[0].city, b.sites[0].city) ||
      collator.compare(a.lastName, b.lastName) ||
      collator.compare(a.firstName, b.firstName),
  );
}

/** Nombre de neurologues par région (un praticien compte une fois par région où il exerce) */
export function countByRegion(neurologists: Neurologist[]): Record<RegionSlug, number> {
  const counts = Object.fromEntries(REGION_SLUGS.map((slug) => [slug, 0])) as Record<RegionSlug, number>;
  for (const neurologist of neurologists) {
    for (const region of new Set(neurologist.sites.map((site) => site.region))) counts[region]++;
  }
  return counts;
}

export const NEUROLOGISTS_PATH = "/annuaire/neurologues";
/** Ancre de la liste : après un clic sur la carte, la page s'ouvre sur les résultats */
export const RESULTS_ID = "resultats";

export function regionHref(region: RegionSlug): string {
  return `${NEUROLOGISTS_PATH}?region=${region}#${RESULTS_ID}`;
}

// Adresse d'une page de résultats en gardant les filtres actuels
export function filtersHref(filters: NeurologistFilters, page: number): string {
  const params = new URLSearchParams();
  if (filters.region) params.set("region", filters.region);
  if (filters.department) params.set("departement", filters.department);
  if (filters.city) params.set("ville", filters.city);
  if (filters.sort === "city") params.set("tri", "ville");
  if (page > 1) params.set("page", String(page));
  return `${NEUROLOGISTS_PATH}?${params}#${RESULTS_ID}`;
}

export type Pagination<T> = { items: T[]; page: number; pageCount: number; first: number; last: number };

// Découpe une liste en pages ; une page trop grande devient la dernière page
export function paginate<T>(items: T[], requestedPage: number, size = PAGE_SIZE): Pagination<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const start = (page - 1) * size;
  const pageItems = items.slice(start, start + size);
  return { items: pageItems, page, pageCount, first: start + 1, last: start + pageItems.length };
}

// « 0299284321 » → « 02 99 28 43 21 »
export function formatPhone(digits: string): string {
  return digits.replace(/(\d{2})(?=\d)/g, "$1 ");
}
