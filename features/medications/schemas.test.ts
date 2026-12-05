import { describe, expect, it } from "vitest";
import { fakeMedicationInput } from "@/features/medications/fixtures";
import { intakeInputSchema, medicationInputSchema, normalizeDose } from "@/features/medications/schemas";

const valid = fakeMedicationInput();
const parse = (overrides: Record<string, unknown>) => medicationInputSchema.safeParse({ ...valid, ...overrides });
const message = (overrides: Record<string, unknown>) => {
  const result = parse(overrides);
  return result.success ? null : result.error.issues[0].message;
};

describe("medicationInputSchema : dosage", () => {
  it("accepte un entier ou un décimal avec virgule ou point et le normalise", () => {
    expect(normalizeDose("0500")).toBe("500");
    expect(parse({ dose: "12,50" })).toMatchObject({ success: true, data: { dose: "12.5" } });
    expect(parse({ dose: " 0.25 " })).toMatchObject({ success: true, data: { dose: "0.25" } });
  });

  it("refuse une dose nulle, négative, non numérique ou démesurée", () => {
    expect(message({ dose: "0" })).toBe("La dose doit être supérieure à zéro.");
    expect(message({ dose: "-5" })).toMatch(/^Dose invalide/);
    expect(message({ dose: "500mg" })).toMatch(/^Dose invalide/);
    expect(message({ dose: "" })).toMatch(/^Dose invalide/);
    expect(message({ dose: "123456" })).toMatch(/^Dose invalide/);
    expect(message({ dose: "1.2345" })).toMatch(/^Dose invalide/);
  });

  it("refuse une unité hors de la liste", () => {
    expect(message({ doseUnit: "kg" })).toBe("Unité invalide");
  });
});

describe("medicationInputSchema : horaires et fréquence", () => {
  it("trie les horaires et refuse les doublons ou les heures impossibles", () => {
    expect(parse({ times: ["20:00", "08:00"] })).toMatchObject({ success: true, data: { times: ["08:00", "20:00"] } });
    expect(message({ times: ["08:00", "08:00"] })).toBe("Deux horaires de prise sont identiques.");
    expect(message({ times: ["24:00"] })).toBe("Horaire invalide");
    expect(message({ times: ["8:00"] })).toBe("Horaire invalide");
    expect(message({ times: [] })).toBe("Ajoute au moins un horaire de prise.");
    expect(message({ times: ["01:00", "02:00", "03:00", "04:00", "05:00", "06:00", "07:00"] })).toBe(
      "6 horaires de prise au maximum par jour.",
    );
  });

  it("« si besoin » : aucun horaire ni rappel n'est gardé", () => {
    expect(parse({ frequency: "as_needed", times: [], remindersEnabled: true })).toMatchObject({
      success: true,
      data: { times: [], remindersEnabled: false },
    });
  });

  it("« certains jours » : exige au moins un jour valide, trié et sans doublon", () => {
    expect(message({ frequency: "weekly", weekDays: [] })).toBe("Choisis au moins un jour de prise.");
    expect(message({ frequency: "weekly", weekDays: [0] })).toBe("Jour invalide");
    expect(parse({ frequency: "weekly", weekDays: [5, 1, 5] })).toMatchObject({ success: true, data: { weekDays: [1, 5] } });
    // Les jours sont ignorés pour une autre fréquence
    expect(parse({ frequency: "daily", weekDays: [3] })).toMatchObject({ success: true, data: { weekDays: [] } });
  });

  it("refuse une fréquence ou une avance de rappel inconnue", () => {
    expect(message({ frequency: "hourly" })).toBe("Fréquence invalide");
    expect(message({ reminderMinutesBefore: 45 })).toBe("Moment du rappel invalide");
  });
});

describe("medicationInputSchema : dates et textes", () => {
  it("accepte une fin vide (null) et refuse une fin avant le début", () => {
    expect(parse({ endDate: "" })).toMatchObject({ success: true, data: { endDate: null } });
    expect(parse({ endDate: "2026-11-01" })).toMatchObject({ success: true, data: { endDate: "2026-11-01" } });
    expect(message({ endDate: "2026-10-31" })).toBe("La date de fin doit être après la date de début.");
    expect(message({ startDate: "2026-02-30" })).toBe("Date de début invalide");
  });

  it("exige un nom, limite les longueurs et retire les champs inconnus", () => {
    expect(message({ name: "   " })).toBe("Indique le nom du médicament.");
    expect(message({ name: "x".repeat(121) })).toMatch(/120 caractères/);
    expect(message({ instructions: "x".repeat(501) })).toMatch(/500 caractères/);
    const result = parse({ userId: "user-b", archived: true });
    expect(result.success && "userId" in result.data).toBe(false);
    expect(result.success && "archived" in result.data).toBe(false);
  });
});

describe("intakeInputSchema", () => {
  it("n'accepte que les statuts effectuée ou oubliée", () => {
    expect(intakeInputSchema.safeParse({ medicationId: "m1", date: "2026-12-05", time: "08:00", status: "taken" }).success).toBe(true);
    expect(intakeInputSchema.safeParse({ medicationId: "m1", status: "skipped" }).success).toBe(false);
    expect(intakeInputSchema.safeParse({ medicationId: "m1", time: "25:00", status: "taken" }).success).toBe(false);
  });
});
