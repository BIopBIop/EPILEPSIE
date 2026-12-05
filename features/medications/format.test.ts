import { describe, expect, it } from "vitest";
import { fakeMedication } from "@/features/medications/fixtures";
import { describePeriod, describeSchedule, formatDose, formatRecordedAt } from "@/features/medications/format";

describe("format", () => {
  it("affiche la dose avec une virgule décimale", () => {
    expect(formatDose({ dose: "12.5", doseUnit: "mg" })).toBe("12,5 mg");
  });

  it("décrit la fréquence et les horaires", () => {
    expect(describeSchedule(fakeMedication())).toBe("Tous les jours à 08:00 et 20:00");
    expect(describeSchedule(fakeMedication({ frequency: "weekly", weekDays: [1, 3, 5], times: ["09:00"] }))).toBe(
      "Lundi, mercredi et vendredi à 09:00",
    );
    expect(describeSchedule(fakeMedication({ frequency: "as_needed", times: [] }))).toBe("Si besoin (sans horaire fixe)");
  });

  it("décrit la période du traitement", () => {
    expect(describePeriod({ startDate: "2026-11-01", endDate: null })).toBe("Depuis le 01/11/2026");
    expect(describePeriod({ startDate: "2026-11-01", endDate: "2026-11-30" })).toBe("Du 01/11/2026 au 30/11/2026");
  });

  it("affiche l'instant d'enregistrement à l'heure de Paris", () => {
    expect(formatRecordedAt("2026-12-05T23:30:00.000Z")).toBe("06/12/2026 à 00:30");
    expect(formatRecordedAt("2026-07-01T06:05:00.000Z")).toBe("01/07/2026 à 08:05");
  });
});
