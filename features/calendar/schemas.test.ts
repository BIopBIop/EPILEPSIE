import { afterEach, describe, expect, it, vi } from "vitest";
import { seizureIdSchema, seizureInputSchema } from "@/features/calendar/schemas";
import { firstIssueMessage } from "@/lib/action-result";

const valid = {
  date: "2026-11-25",
  time: "08:30",
  timeZone: "Europe/Paris",
  type: "ABSENCE",
  durationSeconds: 20,
  triggers: ["FATIGUE"],
  notes: null,
};

// Données normalisées attendues pour `valid` (08:30 à Paris en novembre = 07:30 UTC)
const normalized = {
  occurredAt: new Date("2026-11-25T07:30:00.000Z"),
  timeZone: "Europe/Paris",
  type: "ABSENCE",
  durationSeconds: 20,
  triggers: ["FATIGUE"],
  notes: null,
};

// Message renvoyé par le schéma, ou null si l'entrée est acceptée
function messageFor(input: unknown): string | null {
  const parsed = seizureInputSchema.safeParse(input);
  return parsed.success ? null : firstIssueMessage(parsed.error);
}

describe("seizureInputSchema", () => {
  afterEach(() => vi.useRealTimers());

  it("accepte une crise valide et calcule l'instant dans le fuseau de la saisie", () => {
    expect(seizureInputSchema.parse(valid)).toEqual(normalized);
  });

  it("calcule l'instant avec le fuseau envoyé", () => {
    const data = seizureInputSchema.parse({ ...valid, timeZone: "America/New_York" });
    expect(data.occurredAt.toISOString()).toBe("2026-11-25T13:30:00.000Z");
    expect(data.timeZone).toBe("America/New_York");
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
    ["type envoyé en libellé", { type: "Absence" }, "Type invalide"],
    ["type d'une autre casse", { type: "absence" }, "Type invalide"],
    ["déclencheur hors liste", { triggers: ["Inconnu"] }, "Déclencheur invalide"],
    ["déclencheur envoyé en libellé", { triggers: ["Fatigue"] }, "Déclencheur invalide"],
    ["déclencheurs qui ne sont pas une liste", { triggers: "FATIGUE" }, "Déclencheur invalide"],
    ["trop de déclencheurs", { triggers: Array(21).fill("FATIGUE") }, "Déclencheur invalide"],
    ["fuseau inconnu", { timeZone: "Europe/Atlantide" }, "Fuseau horaire invalide"],
    ["fuseau vide", { timeZone: "" }, "Fuseau horaire invalide"],
    ["fuseau trop long", { timeZone: "a".repeat(65) }, "Fuseau horaire invalide"],
    ["notes trop longues", { notes: "a".repeat(501) }, "Notes trop longues (500 caractères maximum)"],
    ["notes qui ne sont pas du texte", { notes: 42 }, "Notes invalides"],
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
    ["timeZone", "Fuseau horaire invalide"],
    ["type", "Type invalide"],
    ["triggers", "Déclencheur invalide"],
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

  it("accepte une durée non précisée (null)", () => {
    expect(seizureInputSchema.parse({ ...valid, durationSeconds: null }).durationSeconds).toBeNull();
  });

  it.each([1, 86_400])("accepte la durée limite %i s", (durationSeconds) => {
    expect(messageFor({ ...valid, durationSeconds })).toBeNull();
  });

  it("accepte une liste de déclencheurs vide (aucun identifié)", () => {
    expect(seizureInputSchema.parse({ ...valid, triggers: [] }).triggers).toEqual([]);
  });

  it("retire les doublons et range les déclencheurs", () => {
    const data = seizureInputSchema.parse({ ...valid, triggers: ["STRESS", "FATIGUE", "STRESS"] });
    expect(data.triggers).toEqual(["FATIGUE", "STRESS"]);
  });

  it("enregistre les notes sans les espaces autour", () => {
    expect(seizureInputSchema.parse({ ...valid, notes: "  Note fictive  " }).notes).toBe("Note fictive");
  });

  it.each([
    ["absentes", undefined],
    ["vides", ""],
    ["faites d'espaces", "   "],
  ])("enregistre null pour des notes %s", (_label, notes) => {
    expect(seizureInputSchema.parse({ ...valid, notes }).notes).toBeNull();
  });

  it("accepte 500 caractères de notes, espaces autour non comptés", () => {
    expect(messageFor({ ...valid, notes: ` ${"a".repeat(500)} ` })).toBeNull();
  });

  it("retire les champs inconnus : userId injecté, ancien texte de durée, ancien déclencheur", () => {
    const data = seizureInputSchema.parse({
      ...valid,
      userId: "pirate",
      id: "x",
      duration: "30 seccc",
      trigger: "Stress",
      occurredAt: "2000-01-01T00:00:00Z",
    });
    expect(data).toEqual(normalized);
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
