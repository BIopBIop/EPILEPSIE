import { afterEach, describe, expect, it, vi } from "vitest";
import { seizureIdSchema, seizureInputSchema } from "@/features/calendar/schemas";
import { firstIssueMessage } from "@/lib/action-result";

const valid = {
  date: "2026-11-25",
  time: "08:30",
  type: "Absence",
  durationSeconds: 20,
  trigger: "Fatigue",
};

// Message renvoyé par le schéma, ou null si l'entrée est acceptée
function messageFor(input: unknown): string | null {
  const parsed = seizureInputSchema.safeParse(input);
  return parsed.success ? null : firstIssueMessage(parsed.error);
}

describe("seizureInputSchema", () => {
  afterEach(() => vi.useRealTimers());

  it("accepte une crise valide", () => {
    expect(seizureInputSchema.parse(valid)).toEqual({ ...valid, duration: "20 s" });
  });

  it.each([
    ["date mal formée", { date: "25/11/2026" }, "Date invalide"],
    ["date inexistante", { date: "2026-02-30" }, "Date invalide"],
    ["année trop ancienne", { date: "1899-12-31" }, "Date invalide"],
    ["date trop lointaine", { date: "2999-01-01" }, "Date trop éloignée dans le futur"],
    ["heure hors plage", { time: "24:00" }, "Heure invalide"],
    ["minutes hors plage", { time: "12:60" }, "Heure invalide"],
    ["heure sans zéro", { time: "8:30" }, "Heure invalide"],
    ["type hors liste", { type: "Inconnu" }, "Type invalide"],
    ["déclencheur hors liste", { trigger: "Inconnu" }, "Déclencheur invalide"],
    ["type d'une autre casse", { type: "absence" }, "Type invalide"],
    ["durée en texte", { durationSeconds: "30 sec" }, "Durée invalide"],
    ["durée en chiffres mais sous forme de texte", { durationSeconds: "30" }, "Durée invalide"],
    ["durée décimale", { durationSeconds: 1.5 }, "Durée invalide"],
    ["durée nulle", { durationSeconds: 0 }, "Durée : au moins 1 seconde"],
    ["durée négative", { durationSeconds: -30 }, "Durée : au moins 1 seconde"],
    ["durée de plus de 24 h", { durationSeconds: 86_401 }, "Durée trop longue (24 h maximum)"],
    ["durée infinie", { durationSeconds: Infinity }, "Durée invalide"],
    ["durée NaN", { durationSeconds: NaN }, "Durée invalide"],
  ])("refuse : %s", (_label, override, message) => {
    expect(messageFor({ ...valid, ...override })).toBe(message);
  });

  it.each([
    ["date", "Date invalide"],
    ["time", "Heure invalide"],
    ["type", "Type invalide"],
    ["trigger", "Déclencheur invalide"],
    ["durationSeconds", "Durée invalide"],
  ])("refuse le champ manquant %s", (field, message) => {
    const input: Record<string, unknown> = { ...valid };
    delete input[field];
    expect(messageFor(input)).toBe(message);
  });

  it("refuse une entrée qui n'est pas un objet", () => {
    expect(seizureInputSchema.safeParse(null).success).toBe(false);
    expect(seizureInputSchema.safeParse("crise").success).toBe(false);
  });

  it.each(["00:00", "23:59"])("accepte l'heure limite %s", (time) => {
    expect(messageFor({ ...valid, time })).toBeNull();
  });

  it("accepte le 1er janvier 1900, plus ancienne date autorisée", () => {
    expect(messageFor({ ...valid, date: "1900-01-01" })).toBeNull();
  });

  it("tolère demain et refuse après-demain, par rapport au moment de la validation", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));
    expect(messageFor({ ...valid, date: "2026-11-27" })).toBeNull();
    expect(messageFor({ ...valid, date: "2026-11-28" })).toBe("Date trop éloignée dans le futur");
  });

  it("génère « Non précisée » quand la durée est null", () => {
    expect(seizureInputSchema.parse({ ...valid, durationSeconds: null })).toMatchObject({
      durationSeconds: null,
      duration: "Non précisée",
    });
  });

  it.each([
    [1, "1 s"],
    [90, "1 min 30 s"],
    [120, "2 min"],
    [86_400, "1440 min"],
  ])("génère le texte affiché pour %i s", (durationSeconds, duration) => {
    expect(seizureInputSchema.parse({ ...valid, durationSeconds }).duration).toBe(duration);
  });

  it("ignore un texte de durée envoyé par le navigateur", () => {
    const data = seizureInputSchema.parse({ ...valid, duration: "30 seccc" });
    expect(data.duration).toBe("20 s");
  });

  it("retire les champs inconnus, dont un userId injecté", () => {
    const data = seizureInputSchema.parse({ ...valid, userId: "pirate", id: "x" });
    expect(data).not.toHaveProperty("userId");
    expect(data).not.toHaveProperty("id");
  });
});

describe("seizureIdSchema", () => {
  it("accepte un identifiant", () => {
    expect(seizureIdSchema.safeParse("cmabc123").success).toBe(true);
  });

  it.each([["vide", ""], ["trop long", "x".repeat(65)], ["non textuel", 42]])("refuse : %s", (_l, id) => {
    expect(seizureIdSchema.safeParse(id).success).toBe(false);
  });
});
