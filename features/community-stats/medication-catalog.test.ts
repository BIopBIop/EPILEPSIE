import { describe, expect, it } from "vitest";
import {
  MEDICATION_CATALOG,
  MEDICATION_CATEGORIES,
  normalizeMedication,
  normalizeMedicationText,
} from "@/features/community-stats/medication-catalog";

describe("normalizeMedication", () => {
  it.each([
    ["Keppra 500 mg", "levetiracetam"],
    ["LÉVÉTIRACÉTAM", "levetiracetam"],
    ["levetiracetam 1000mg LP", "levetiracetam"],
    ["Dépakine® Chrono 500", "valproate"],
    ["Depakote", "valproate"],
    ["Lamictal 25 mg comprimés", "lamotrigine"],
    ["Di-Hydan", "phenytoine"],
    ["Urbanyl 10mg", "clobazam"],
  ])("%s -> %s", (name, code) => {
    expect(normalizeMedication(name).code).toBe(code);
  });

  it("ne reconnaît pas un nom partiel ou inconnu et ne le recopie jamais", () => {
    expect(normalizeMedication("Keppraxyz")).toEqual({
      code: "other",
      label: "Autre traitement (non reconnu)",
      category: "OTHER",
    });
    expect(normalizeMedication("Mon médicament secret").label).not.toContain("secret");
  });

  it("supprime accents, chiffres, unités et ponctuation", () => {
    expect(normalizeMedicationText("  Dépakine®  CHRONO 500 mg ")).toBe("depakine chrono");
  });

  it("chaque entrée a une famille connue et des alias déjà normalisés et uniques", () => {
    const aliases = MEDICATION_CATALOG.flatMap((entry) => entry.aliases);
    expect(new Set(aliases).size).toBe(aliases.length);
    for (const entry of MEDICATION_CATALOG) {
      expect(MEDICATION_CATEGORIES[entry.category]).toBeDefined();
      for (const alias of entry.aliases) expect(normalizeMedicationText(alias)).toBe(alias);
    }
  });
});
