import { describe, expect, it } from "vitest";
import { SEIZURE_TRIGGERS, SEIZURE_TYPES } from "@/features/calendar/options";
import { APPOINTMENT_TYPES } from "@/features/appointments/options";
import { DOSE_UNIT_VALUES, FREQUENCIES } from "@/features/medications/options";
import { buildDevSeedData, DEV_SEED_DAYS } from "@/prisma/scripts/dev-seed-data";

const NOW = new Date("2026-12-06T12:00:00Z");

describe("buildDevSeedData", () => {
  const data = buildDevSeedData(NOW);

  it("donne le même jeu pour une même date", () => {
    expect(buildDevSeedData(NOW)).toEqual(data);
  });

  it("place les crises dans les six derniers mois, jamais dans le futur", () => {
    expect(data.seizures.length).toBeGreaterThan(5);
    const oldest = NOW.getTime() - (DEV_SEED_DAYS + 1) * 86_400_000;
    for (const seizure of data.seizures) {
      expect(seizure.occurredAt.getTime()).toBeLessThan(NOW.getTime());
      expect(seizure.occurredAt.getTime()).toBeGreaterThan(oldest);
    }
  });

  it("n'utilise que des codes acceptés par l'application", () => {
    const types = SEIZURE_TYPES as readonly string[];
    const triggers = SEIZURE_TRIGGERS as readonly string[];
    for (const seizure of data.seizures) {
      expect(types).toContain(seizure.type);
      seizure.triggers.forEach((trigger) => expect(triggers).toContain(trigger));
      if (seizure.durationSeconds !== null) {
        expect(seizure.durationSeconds).toBeGreaterThanOrEqual(1);
        expect(seizure.durationSeconds).toBeLessThanOrEqual(86_400);
      }
    }
    data.appointments.forEach((a) => expect(APPOINTMENT_TYPES).toContain(a.type));
    for (const medication of data.medications) {
      expect(FREQUENCIES).toContain(medication.frequency);
      expect(DOSE_UNIT_VALUES).toContain(medication.doseUnit);
    }
  });

  it("prévoit des rendez-vous passés et à venir", () => {
    const dates = data.appointments.map((a) => a.date);
    expect(dates.some((d) => d < "2026-12-06")).toBe(true);
    expect(dates.some((d) => d > "2026-12-06")).toBe(true);
  });

  it("n'enregistre qu'une prise par horaire et par jour", () => {
    const intakes = data.medications.flatMap((m) => m.intakes);
    const keys = intakes.map((i) => `${i.scheduledDate} ${i.scheduledTime}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(intakes.some((i) => i.status === "missed")).toBe(true);
  });
});
