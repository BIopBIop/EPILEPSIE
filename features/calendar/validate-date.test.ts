import { afterEach, describe, expect, it, vi } from "vitest";
import { assertValidSeizureDate, isValidDateKey } from "@/features/calendar/validate-date";

describe("isValidDateKey", () => {
  it.each(["2026-02-28", "2028-02-29", "2026-12-31", "1900-01-01"])("accepte %s", (key) => {
    expect(isValidDateKey(key)).toBe(true);
  });

  it.each([
    "2026-02-30", // jour inexistant
    "2026-13-01", // mois inexistant
    "2026-00-10", // mois zéro
    "0000-01-01", // année trop ancienne
    "2027-02-29", // pas bissextile
    "2026-04-31", // avril n'a que 30 jours
    "2026-99-99",
    "26-02-10",
    "2026-2-1",
    "",
  ])("refuse %j", (key) => {
    expect(isValidDateKey(key)).toBe(false);
  });
});

describe("assertValidSeizureDate", () => {
  afterEach(() => vi.useRealTimers());

  // Midi UTC le 26 novembre 2026
  const NOW = new Date("2026-11-26T12:00:00Z");

  it("accepte aujourd'hui et le passé", () => {
    expect(() => assertValidSeizureDate("2026-11-26", NOW)).not.toThrow();
    expect(() => assertValidSeizureDate("2020-01-01", NOW)).not.toThrow();
  });

  it("tolère demain (décalage de fuseau horaire)", () => {
    expect(() => assertValidSeizureDate("2026-11-27", NOW)).not.toThrow();
  });

  it("refuse après-demain et au-delà", () => {
    expect(() => assertValidSeizureDate("2026-11-28", NOW)).toThrow(
      "Date trop éloignée dans le futur",
    );
    expect(() => assertValidSeizureDate("2999-01-01", NOW)).toThrow(
      "Date trop éloignée dans le futur",
    );
  });

  it("refuse une date inexistante avec « Date invalide »", () => {
    expect(() => assertValidSeizureDate("2026-02-30", NOW)).toThrow("Date invalide");
    expect(() => assertValidSeizureDate("2026-13-01", NOW)).toThrow("Date invalide");
    expect(() => assertValidSeizureDate("2027-02-29", NOW)).toThrow("Date invalide");
  });

  it("utilise la date courante par défaut", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(() => assertValidSeizureDate("2026-11-28")).toThrow();
    expect(() => assertValidSeizureDate("2026-11-27")).not.toThrow();
  });
});