import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidDateKey, isWithinFutureLimit } from "@/features/calendar/validate-date";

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

describe("isWithinFutureLimit", () => {
  afterEach(() => vi.useRealTimers());

  // Midi UTC le 26 novembre 2026
  const NOW = new Date("2026-11-26T12:00:00Z");

  it("accepte aujourd'hui et le passé", () => {
    expect(isWithinFutureLimit("2026-11-26", NOW)).toBe(true);
    expect(isWithinFutureLimit("2020-01-01", NOW)).toBe(true);
  });

  it("tolère demain (décalage de fuseau horaire)", () => {
    expect(isWithinFutureLimit("2026-11-27", NOW)).toBe(true);
  });

  it("refuse après-demain et au-delà", () => {
    expect(isWithinFutureLimit("2026-11-28", NOW)).toBe(false);
    expect(isWithinFutureLimit("2999-01-01", NOW)).toBe(false);
  });

  it("utilise la date courante par défaut", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(isWithinFutureLimit("2026-11-28")).toBe(false);
    expect(isWithinFutureLimit("2026-11-27")).toBe(true);
  });
});
