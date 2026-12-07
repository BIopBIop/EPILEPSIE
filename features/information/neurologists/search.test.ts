import { describe, expect, it } from "vitest";
import {
  countByRegion,
  filtersHref,
  formatPhone,
  normalizeText,
  paginate,
  parseFilters,
  regionHref,
  searchNeurologists,
} from "@/features/information/neurologists/search";
import type { Neurologist, NeurologistFilters, PracticeSite } from "@/features/information/neurologists/types";

// Données fictives : aucun praticien réel
function site(overrides: Partial<PracticeSite>): PracticeSite {
  return { address: ["1 RUE DE TEST"], postalCode: "35000", city: "Rennes", department: "35", region: "bretagne", ...overrides };
}

const ALICE: Neurologist = { rpps: "1", doctor: true, lastName: "ARNAUD", firstName: "Alice", sites: [site({})] };
const BRUNO: Neurologist = {
  rpps: "2",
  doctor: true,
  lastName: "BERNARD",
  firstName: "Bruno",
  sites: [
    site({ postalCode: "35400", city: "Saint-Malo" }),
    site({ postalCode: "75013", city: "Paris", department: "75", region: "ile-de-france" }),
  ],
};
const CLAIRE: Neurologist = {
  rpps: "3",
  doctor: false,
  lastName: "COLIN",
  firstName: "Claire",
  sites: [site({ postalCode: "29200", city: "Brest", department: "29" })],
};
const DATA = [ALICE, BRUNO, CLAIRE];

const filters = (overrides: Partial<NeurologistFilters>): NeurologistFilters => ({
  region: "bretagne",
  unknownRegion: false,
  department: null,
  city: "",
  sort: "name",
  page: 1,
  ...overrides,
});

describe("parseFilters", () => {
  it("lit une région connue et ses filtres", () => {
    expect(parseFilters({ region: "bretagne", departement: "35", ville: " Rennes ", tri: "ville" })).toEqual({
      region: "bretagne",
      unknownRegion: false,
      department: "35",
      city: "Rennes",
      sort: "city",
      page: 1,
    });
  });

  it("signale une région inconnue sans rien filtrer", () => {
    expect(parseFilters({ region: "atlantide" })).toMatchObject({ region: null, unknownRegion: true });
  });

  it("sans région, n'affiche aucun avertissement", () => {
    expect(parseFilters({})).toMatchObject({ region: null, unknownRegion: false, sort: "name" });
  });

  it("ignore un département qui n'appartient pas à la région", () => {
    expect(parseFilters({ region: "bretagne", departement: "75" }).department).toBeNull();
    expect(parseFilters({ region: "corse", departement: "2a" }).department).toBe("2A");
  });

  it("prend la première valeur d'un paramètre répété et limite la longueur de la ville", () => {
    const parsed = parseFilters({ region: ["normandie", "bretagne"], ville: "x".repeat(200) });
    expect(parsed.region).toBe("normandie");
    expect(parsed.city).toHaveLength(80);
  });
});

describe("pagination", () => {
  it("lit une page valide et ignore une page invalide", () => {
    expect(parseFilters({ region: "bretagne", page: "3" }).page).toBe(3);
    for (const page of ["0", "-2", "1.5", "abc"]) expect(parseFilters({ region: "bretagne", page }).page).toBe(1);
  });

  it("découpe la liste et ramène une page trop grande à la dernière", () => {
    const items = Array.from({ length: 7 }, (_, i) => i);
    expect(paginate(items, 2, 3)).toEqual({ items: [3, 4, 5], page: 2, pageCount: 3, first: 4, last: 6 });
    expect(paginate(items, 99, 3)).toMatchObject({ items: [6], page: 3 });
    expect(paginate([], 1, 3)).toMatchObject({ items: [], page: 1, pageCount: 1 });
  });

  it("garde les filtres dans l'adresse d'une page", () => {
    expect(filtersHref(filters({ department: "35", city: "Saint Malo", sort: "city" }), 2)).toBe(
      "/annuaire/neurologues?region=bretagne&departement=35&ville=Saint+Malo&tri=ville&page=2#resultats",
    );
    expect(filtersHref(filters({}), 1)).toBe("/annuaire/neurologues?region=bretagne#resultats");
  });
});

describe("searchNeurologists", () => {
  it("ne garde que les neurologues de la région, avec leurs seuls lieux dans la région", () => {
    const results = searchNeurologists(DATA, filters({}));
    expect(results.map((n) => n.rpps)).toEqual(["1", "2", "3"]);
    expect(results[1].sites.map((s) => s.city)).toEqual(["Saint-Malo"]);

    const paris = searchNeurologists(DATA, filters({ region: "ile-de-france" }));
    expect(paris.map((n) => n.rpps)).toEqual(["2"]);
  });

  it("renvoie une liste vide pour une région sans neurologue ou sans région", () => {
    expect(searchNeurologists(DATA, filters({ region: "mayotte" }))).toEqual([]);
    expect(searchNeurologists(DATA, filters({ region: null }))).toEqual([]);
  });

  it("filtre par département", () => {
    expect(searchNeurologists(DATA, filters({ department: "29" })).map((n) => n.rpps)).toEqual(["3"]);
  });

  it("filtre par ville sans tenir compte des accents, de la casse ni de « St »", () => {
    expect(searchNeurologists(DATA, filters({ city: "st malo" })).map((n) => n.rpps)).toEqual(["2"]);
    expect(searchNeurologists(DATA, filters({ city: "RENNES" })).map((n) => n.rpps)).toEqual(["1"]);
    expect(searchNeurologists(DATA, filters({ city: "292" })).map((n) => n.rpps)).toEqual(["3"]);
  });

  it("trie par ville", () => {
    const results = searchNeurologists(DATA, filters({ sort: "city" }));
    expect(results.map((n) => n.sites[0].city)).toEqual(["Brest", "Rennes", "Saint-Malo"]);
  });
});

describe("comptages", () => {
  it("compte un praticien une fois par région où il exerce", () => {
    const counts = countByRegion(DATA);
    expect(counts.bretagne).toBe(3);
    expect(counts["ile-de-france"]).toBe(1);
    expect(counts.mayotte).toBe(0);
  });
});

describe("utilitaires", () => {
  it("normalise un texte pour la recherche", () => {
    expect(normalizeText("Ste-Foy-lès-Lyon")).toBe("sainte foy les lyon");
  });

  it("formate un numéro par paires", () => {
    expect(formatPhone("0299000000")).toBe("02 99 00 00 00");
  });

  it("construit l'adresse d'une région avec l'ancre des résultats", () => {
    expect(regionHref("bretagne")).toBe("/annuaire/neurologues?region=bretagne#resultats");
  });
});
