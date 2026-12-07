import type { RegionSlug } from "@/features/information/neurologists/regions";

// Données publiques issues de l'Annuaire Santé (extraction RPPS en libre accès).
// Seuls les champs affichés sont conservés par le script d'import.

/** Lieu d'exercice d'un neurologue */
export type PracticeSite = {
  /** Raison sociale ou enseigne du lieu (hôpital, cabinet), si elle est publiée */
  name?: string;
  /** Lignes d'adresse avant le code postal (complément, numéro et voie) */
  address: string[];
  postalCode: string;
  city: string;
  /** Code du département (« 35 », « 2A », « 974 ») */
  department: string;
  region: RegionSlug;
  /** Téléphone public du lieu, chiffres seuls (« 0299284321 ») */
  phone?: string;
};

export type Neurologist = {
  /** Identifiant RPPS : clé stable, utile pour demander une correction */
  rpps: string;
  /** Exercice avec le titre de docteur */
  doctor: boolean;
  lastName: string;
  firstName: string;
  sites: PracticeSite[];
};

export type NeurologistDataset = {
  /** Date de l'extraction utilisée (AAAA-MM-JJ) */
  extractedAt: string;
  /** Page du jeu de données sur data.gouv.fr */
  sourceUrl: string;
  /** Codes de spécialité ordinale retenus (SM32 : neurologie) */
  specialties: string[];
  neurologists: Neurologist[];
};

export type SortOrder = "name" | "city";

/** Filtres de la page, lus dans l'URL */
export type NeurologistFilters = {
  region: RegionSlug | null;
  /** Une région inconnue était demandée dans l'URL */
  unknownRegion: boolean;
  /** Département de la région choisie, ou null pour toute la région */
  department: string | null;
  /** Recherche par ville (texte libre, vide = pas de filtre) */
  city: string;
  sort: SortOrder;
  /** Page de la liste, à partir de 1 */
  page: number;
};
