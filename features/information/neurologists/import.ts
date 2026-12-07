import { departmentFromCommune } from "@/features/information/neurologists/regions";
import type { Neurologist, PracticeSite } from "@/features/information/neurologists/types";

// Fonctions pures du script d'import (scripts/import-neurologists.ts) : lecture d'une ligne
// de l'extraction « PS_LibreAcces_Personne_activite » de l'Annuaire Santé et regroupement
// des lieux d'exercice par praticien. Seuls les champs affichés sont conservés : ni e-mail,
// ni fax, ni SIRET, ni mode d'exercice.

/** Spécialités ordinales retenues (nomenclature TRE_R38) : SM32 = Neurologie */
export const NEUROLOGY_SPECIALTIES = ["SM32"];

// Colonnes utilisées, repérées par leur nom dans la ligne d'en-tête du fichier
export const COLUMNS = {
  rpps: "Identifiant PP",
  civility: "Code civilité d'exercice",
  lastName: "Nom d'exercice",
  firstName: "Prénom d'exercice",
  specialty: "Code savoir-faire",
  siteName: "Raison sociale site",
  siteBrand: "Enseigne commerciale site",
  addressee: "Complément destinataire (coord. structure)",
  place: "Complément point géographique (coord. structure)",
  number: "Numéro Voie (coord. structure)",
  repetition: "Indice répétition voie (coord. structure)",
  streetType: "Libellé type de voie (coord. structure)",
  street: "Libellé Voie (coord. structure)",
  distribution: "Mention distribution (coord. structure)",
  postalCode: "Code postal (coord. structure)",
  commune: "Code commune (coord. structure)",
  city: "Libellé commune (coord. structure)",
  phone: "Téléphone (coord. structure)",
  phone2: "Téléphone 2 (coord. structure)",
} as const;

export type ColumnIndex = Record<keyof typeof COLUMNS, number>;

export function columnIndex(header: string): ColumnIndex {
  const names = header.replace(/^﻿/, "").split("|").map((name) => name.trim());
  const entries = Object.entries(COLUMNS).map(([key, name]) => {
    const index = names.indexOf(name);
    if (index === -1) throw new Error(`Colonne « ${name} » absente de l'en-tête : le format du fichier a changé.`);
    return [key, index];
  });
  return Object.fromEntries(entries) as ColumnIndex;
}

const clean = (value: string | undefined) => (value ?? "").replace(/\s+/g, " ").trim();

// « JEAN LOUIS » ou « marie-odile » → « Jean Louis », « Marie-Odile »
export function capitalizeName(value: string): string {
  return clean(value)
    .toLocaleLowerCase("fr")
    .replace(/(^|[\s'-])(\p{L})/gu, (_, separator: string, letter: string) => separator + letter.toLocaleUpperCase("fr"));
}

// Numéro français à 10 chiffres, sinon rien (numéro absent ou mal saisi)
export function normalizePhone(value: string): string | undefined {
  const digits = value.replace(/\D/g, "");
  return /^0\d{9}$/.test(digits) ? digits : undefined;
}

export type Activity = Omit<Neurologist, "sites"> & { site: PracticeSite };

// Une ligne de l'extraction = une activité d'un professionnel. Renvoie null si ce n'est pas
// un neurologue ou si le lieu d'exercice n'est pas situé dans une région couverte.
export function parseActivity(line: string, columns: ColumnIndex): Activity | null {
  const fields = line.split("|");
  const get = (key: keyof ColumnIndex) => clean(fields[columns[key]]);

  if (!NEUROLOGY_SPECIALTIES.includes(get("specialty"))) return null;
  const department = departmentFromCommune(get("commune"));
  const postalCode = get("postalCode");
  const city = get("city");
  if (!department || !postalCode || !city) return null;

  const street = [get("number"), get("repetition"), get("streetType"), get("street")].filter(Boolean).join(" ");
  const address = [get("addressee"), get("place"), street, get("distribution")].filter(Boolean);
  const name = get("siteBrand") || get("siteName");
  const phone = normalizePhone(get("phone")) ?? normalizePhone(get("phone2"));

  return {
    rpps: get("rpps"),
    doctor: get("civility") === "DR",
    lastName: get("lastName").toLocaleUpperCase("fr"),
    firstName: capitalizeName(get("firstName")),
    site: {
      ...(name ? { name } : {}),
      address,
      postalCode,
      city,
      department: department.code,
      region: department.region,
      ...(phone ? { phone } : {}),
    },
  };
}

// Un lieu est identifié par son adresse : un même cabinet peut être publié plusieurs fois sous
// des raisons sociales différentes (« Cabinet du Dr A », « Cabinet du Dr B » à la même adresse)
const siteKey = (site: PracticeSite) =>
  [...site.address, site.postalCode, site.city].join("|").toLocaleLowerCase("fr");

// Fusionne deux publications du même lieu : la raison sociale n'est gardée que si elles
// concordent (sinon elle désignerait le cabinet d'un confrère), le premier téléphone connu l'est.
function mergeSites(known: PracticeSite, other: PracticeSite): PracticeSite {
  const { name, phone, ...rest } = known;
  const sameName = name?.toLocaleLowerCase("fr") === other.name?.toLocaleLowerCase("fr");
  const mergedPhone = phone ?? other.phone;
  return { ...(sameName && name ? { name } : {}), ...rest, ...(mergedPhone ? { phone: mergedPhone } : {}) };
}

// Regroupe les activités par praticien (un neurologue peut exercer dans plusieurs lieux) et
// fusionne les lieux en double. Résultat trié par nom puis prénom : fichier stable d'un import
// à l'autre, donc des différences Git lisibles.
export function groupActivities(activities: Iterable<Activity>): Neurologist[] {
  const byRpps = new Map<string, Neurologist>();
  for (const { site, ...person } of activities) {
    const existing = byRpps.get(person.rpps);
    if (!existing) {
      byRpps.set(person.rpps, { ...person, sites: [site] });
      continue;
    }
    const index = existing.sites.findIndex((known) => siteKey(known) === siteKey(site));
    if (index === -1) existing.sites.push(site);
    else existing.sites[index] = mergeSites(existing.sites[index], site);
  }
  const collator = new Intl.Collator("fr", { sensitivity: "base" });
  return [...byRpps.values()]
    .map((neurologist) => ({
      ...neurologist,
      sites: neurologist.sites.toSorted((a, b) => collator.compare(siteKey(a), siteKey(b))),
    }))
    .toSorted(
      (a, b) =>
        collator.compare(a.lastName, b.lastName) ||
        collator.compare(a.firstName, b.firstName) ||
        a.rpps.localeCompare(b.rpps),
    );
}
