import { afterEach, describe, expect, it, vi } from "vitest";
import { seizureIdSchema, seizureInputSchema } from "@/features/calendar/schemas";
import { firstIssueMessage } from "@/lib/action-result";

const valid = {
  date: "2026-11-25",
  time: "08:30",
  type: "Absence",
  duration: "20 s",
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
    expect(seizureInputSchema.parse(valid)).toEqual(valid);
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
    ["durée non textuelle", { duration: 12 }, "Durée invalide"],
  ])("refuse : %s", (_label, override, message) => {
    expect(messageFor({ ...valid, ...override })).toBe(message);
  });

  it.each([
    ["date", "Date invalide"],
    ["time", "Heure invalide"],
    ["type", "Type invalide"],
    ["trigger", "Déclencheur invalide"],
    ["duration", "Durée invalide"],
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

  it("utilise « Non précisée » quand la durée est vide", () => {
    expect(seizureInputSchema.parse({ ...valid, duration: "   " }).duration).toBe("Non précisée");
  });

  it("nettoie et tronque la durée à 50 caractères", () => {
    expect(seizureInputSchema.parse({ ...valid, duration: "  45 s  " }).duration).toBe("45 s");
    expect(seizureInputSchema.parse({ ...valid, duration: "x".repeat(80) }).duration).toHaveLength(50);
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
