import { describe, expect, it } from "vitest";
import {
  APPOINTMENT_TEXT_LIMITS,
  appointmentIdSchema,
  appointmentInputSchema,
  isWithinYearsAhead,
} from "@/features/appointments/schemas";
import { fakeAppointment } from "@/features/appointments/fixtures";

const { id: _ignored, ...valid } = fakeAppointment();
void _ignored;

const message = (input: unknown) => {
  const result = appointmentInputSchema.safeParse(input);
  return result.success ? null : result.error.issues[0]?.message;
};

describe("appointmentInputSchema", () => {
  it("accepte un rendez-vous valide et retire les espaces", () => {
    const result = appointmentInputSchema.parse({ ...valid, professional: "  Dr Exemple  " });
    expect(result.professional).toBe("Dr Exemple");
  });

  it("retire les champs inconnus comme un userId injecté", () => {
    const result = appointmentInputSchema.parse({ ...valid, userId: "pirate" });
    expect(result).not.toHaveProperty("userId");
  });

  it("accepte un rendez-vous passé (historique)", () => {
    expect(message({ ...valid, date: "2001-03-15" })).toBeNull();
  });

  it.each([
    ["date impossible", { date: "2026-02-30" }, "Date invalide"],
    ["date mal formée", { date: "15/03/2026" }, "Date invalide"],
    ["date trop lointaine", { date: "2999-01-01" }, "Date trop éloignée dans le futur"],
    ["heure invalide", { time: "25:00" }, "Heure invalide"],
    ["type inconnu", { type: "Kiné" }, "Type de rendez-vous invalide"],
    ["rappel inconnu", { reminder: "1h" }, "Rappel invalide"],
    ["champ non textuel", { notes: 42 }, "Notes personnelles : texte invalide."],
  ])("refuse : %s", (_label, override, expected) => {
    expect(message({ ...valid, ...override })).toBe(expected);
  });

  it.each(Object.entries(APPOINTMENT_TEXT_LIMITS))("limite %s à %i caractères", (key, max) => {
    expect(message({ ...valid, [key]: "a".repeat(max) })).toBeNull();
    expect(message({ ...valid, [key]: "a".repeat(max + 1) })).toMatch(`${max} caractères au maximum`);
  });
});

describe("isWithinYearsAhead", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  it("accepte jusqu'au 31 décembre dans 5 ans", () => {
    expect(isWithinYearsAhead("2031-12-31", now)).toBe(true);
    expect(isWithinYearsAhead("2032-01-01", now)).toBe(false);
  });
});

describe("appointmentIdSchema", () => {
  it("refuse un identifiant vide ou trop long", () => {
    expect(appointmentIdSchema.safeParse("").success).toBe(false);
    expect(appointmentIdSchema.safeParse("x".repeat(65)).success).toBe(false);
    expect(appointmentIdSchema.safeParse("cuid123").success).toBe(true);
  });
});
