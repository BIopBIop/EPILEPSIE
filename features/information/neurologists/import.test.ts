import { describe, expect, it } from "vitest";
import {
  capitalizeName,
  COLUMNS,
  columnIndex,
  groupActivities,
  normalizePhone,
  parseActivity,
  type Activity,
} from "@/features/information/neurologists/import";

// Ligne fictive au format de l'extraction (aucun praticien réel) : seules les colonnes
// utilisées sont présentes, dans un ordre différent de l'original pour vérifier la lecture
// par nom de colonne.
const NAMES = Object.values(COLUMNS).toReversed();
const HEADER = NAMES.join("|");
const columns = columnIndex(HEADER);

function line(values: Partial<Record<keyof typeof COLUMNS, string>>): string {
  const byName = Object.fromEntries(
    Object.entries(COLUMNS).map(([key, name]) => [name, values[key as keyof typeof COLUMNS] ?? ""]),
  );
  return NAMES.map((name) => byName[name]).join("|");
}

const NEUROLOGIST = {
  rpps: "10000000001",
  civility: "DR",
  lastName: "Test",
  firstName: "JEAN-LOUIS",
  specialty: "SM32",
  siteName: "CENTRE HOSPITALIER TEST",
  number: "12",
  streetType: "Rue",
  street: "DE LA PAIX",
  postalCode: "35000",
  commune: "35238",
  city: "Rennes",
  phone: "02 99 00 00 00",
};

describe("columnIndex", () => {
  it("refuse un fichier dont une colonne a disparu", () => {
    expect(() => columnIndex("Identifiant PP|Nom d'exercice")).toThrow(/Colonne/);
  });
});

describe("parseActivity", () => {
  it("garde un neurologue avec les seuls champs affichés", () => {
    expect(parseActivity(line(NEUROLOGIST), columns)).toEqual({
      rpps: "10000000001",
      doctor: true,
      lastName: "TEST",
      firstName: "Jean-Louis",
      site: {
        name: "CENTRE HOSPITALIER TEST",
        address: ["12 Rue DE LA PAIX"],
        postalCode: "35000",
        city: "Rennes",
        department: "35",
        region: "bretagne",
        phone: "0299000000",
      },
    });
  });

  it("ignore les autres spécialités (SM42 est la psychiatrie)", () => {
    expect(parseActivity(line({ ...NEUROLOGIST, specialty: "SM42" }), columns)).toBeNull();
  });

  it("ignore une activité sans lieu d'exercice ou hors des régions couvertes", () => {
    expect(parseActivity(line({ ...NEUROLOGIST, commune: "", postalCode: "", city: "" }), columns)).toBeNull();
    expect(parseActivity(line({ ...NEUROLOGIST, commune: "97502" }), columns)).toBeNull(); // Saint-Pierre-et-Miquelon
  });

  it("range la Corse et l'outre-mer dans leur région", () => {
    expect(parseActivity(line({ ...NEUROLOGIST, commune: "2A004" }), columns)?.site.region).toBe("corse");
    expect(parseActivity(line({ ...NEUROLOGIST, commune: "97411" }), columns)?.site).toMatchObject({
      department: "974",
      region: "la-reunion",
    });
  });

  it("n'écrit pas de téléphone mal formé", () => {
    const activity = parseActivity(line({ ...NEUROLOGIST, phone: "123" }), columns);
    expect(activity?.site.phone).toBeUndefined();
  });
});

describe("groupActivities", () => {
  const activity = (rpps: string, lastName: string, city: string): Activity => ({
    rpps,
    doctor: true,
    lastName,
    firstName: "A",
    site: { address: ["1 RUE X"], postalCode: "35000", city, department: "35", region: "bretagne" },
  });

  it("regroupe les lieux d'un praticien, sans doublon, et trie par nom", () => {
    const grouped = groupActivities([
      activity("2", "ZOLA", "Rennes"),
      activity("1", "ADAM", "Rennes"),
      activity("2", "ZOLA", "Rennes"),
      activity("2", "ZOLA", "Brest"),
    ]);
    expect(grouped.map((n) => n.lastName)).toEqual(["ADAM", "ZOLA"]);
    expect(grouped[1].sites.map((s) => s.city)).toEqual(["Brest", "Rennes"]);
  });

  it("fusionne un lieu publié sous deux raisons sociales : sans raison sociale, avec le téléphone connu", () => {
    const first = activity("1", "ADAM", "Rennes");
    const second = activity("1", "ADAM", "Rennes");
    first.site.name = "CABINET DU DR X";
    second.site.name = "CABINET DU DR Y";
    second.site.phone = "0299000000";
    const [merged] = groupActivities([first, second]);
    expect(merged.sites).toEqual([
      { address: ["1 RUE X"], postalCode: "35000", city: "Rennes", department: "35", region: "bretagne", phone: "0299000000" },
    ]);
  });
});

describe("utilitaires", () => {
  it("met en forme un prénom", () => {
    expect(capitalizeName("MARIE ODILE")).toBe("Marie Odile");
    expect(capitalizeName("jean-pierre")).toBe("Jean-Pierre");
  });

  it("normalise un numéro de téléphone", () => {
    expect(normalizePhone("02.99.00.00.00")).toBe("0299000000");
    expect(normalizePhone("+33 2 99")).toBeUndefined();
  });
});
