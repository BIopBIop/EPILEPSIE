import { describe, expect, it } from "vitest";
import { formatDateKey, formatMonthKey, monthNames, weekdayNamesLong, weekdayNamesNarrow, weekdayNamesShort } from "@/lib/i18n/dates";

describe("noms de mois et de jours", () => {
  it("suivent la langue, avec majuscule", () => {
    expect(monthNames("fr-FR")[0]).toBe("Janvier");
    expect(monthNames("fr-FR")[11]).toBe("Décembre");
    expect(monthNames("en-GB")[0]).toBe("January");
    expect(monthNames("en-GB")).toHaveLength(12);
  });

  it("commencent le lundi, sans point d'abréviation", () => {
    expect(weekdayNamesShort("fr-FR")).toEqual(["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]);
    expect(weekdayNamesShort("en-GB")).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(weekdayNamesLong("fr-FR")[0]).toBe("lundi");
    expect(weekdayNamesLong("en-GB")[6]).toBe("Sunday");
  });
});

describe("formatDateKey", () => {
  it("affiche jour/mois/année en français et en anglais britannique", () => {
    expect(formatDateKey("2026-11-24", "fr-FR")).toBe("24/11/2026");
    expect(formatDateKey("2026-11-24", "en-GB")).toBe("24/11/2026");
  });

  it("ne décale jamais la date (calcul en UTC)", () => {
    expect(formatDateKey("2026-01-01", "fr-FR")).toBe("01/01/2026");
    expect(formatDateKey("2026-12-31", "en-GB")).toBe("31/12/2026");
  });

  it("accepte un autre style", () => {
    expect(formatDateKey("2026-11-24", "fr-FR", { dateStyle: "long" })).toBe("24 novembre 2026");
    expect(formatDateKey("2026-11-24", "en-GB", { dateStyle: "long" })).toBe("24 November 2026");
  });
});

describe("formatMonthKey", () => {
  it("affiche le mois court ou long", () => {
    expect(formatMonthKey("2026-11", "fr-FR", "long")).toBe("novembre 2026");
    expect(formatMonthKey("2026-11", "en-GB", "long")).toBe("November 2026");
    expect(formatMonthKey("2026-02", "fr-FR")).toBe("févr. 2026");
    expect(formatMonthKey("2026-02", "en-GB")).toBe("Feb 2026");
  });
});

describe("weekdayNamesNarrow", () => {
  it("donne l'initiale de chaque jour, lundi en premier", () => {
    expect(weekdayNamesNarrow("fr-FR")).toEqual(["L", "M", "M", "J", "V", "S", "D"]);
    expect(weekdayNamesNarrow("en-GB")).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
  });
});
