import { describe, expect, it } from "vitest";
import { zonedDateTimeToInstant } from "@/lib/time-zone";
import { convertLegacySeizure, type LegacySeizureRow } from "@/features/calendar/legacy";
import { isValidDateKey } from "@/features/calendar/validate-date";

const tools = { isValidDate: isValidDateKey, toInstant: zonedDateTimeToInstant };
const CREATED_AT = new Date("2026-11-20T09:00:00.000Z");

const row = (over: Partial<LegacySeizureRow> = {}): LegacySeizureRow => ({
  date: "2026-11-10",
  time: "08:15",
  type: "Absence",
  trigger: "Fatigue",
  createdAt: CREATED_AT,
  ...over,
});

const convert = (over: Partial<LegacySeizureRow> = {}) => convertLegacySeizure(row(over), tools);

describe("convertLegacySeizure", () => {
  it("convertit une crise complète, heure de Paris", () => {
    expect(convert()).toEqual({
      occurredAt: new Date("2026-11-10T07:15:00.000Z"),
      timeZone: "Europe/Paris",
      type: "ABSENCE",
      triggers: ["FATIGUE"],
      issues: { dateFallback: false, unknownType: false, unknownTrigger: false },
    });
  });

  it("tient compte de l'heure d'été", () => {
    expect(convert({ date: "2026-07-01", time: "12:00" }).occurredAt.toISOString()).toBe(
      "2026-07-01T10:00:00.000Z",
    );
  });

  it.each([
    ["Absence", "ABSENCE"],
    ["Crise focale", "FOCAL"],
    ["Myoclonie", "MYOCLONIC"],
    ["Crise tonico-clonique", "TONIC_CLONIC"],
    ["Autre", "OTHER"],
  ])("type %s -> %s", (type, code) => {
    expect(convert({ type }).type).toBe(code);
  });

  it.each([
    ["Aucun identifié", []],
    ["Fatigue", ["FATIGUE"]],
    ["Manque de sommeil", ["SLEEP_DEPRIVATION"]],
    ["Stress", ["STRESS"]],
    ["Oubli de traitement", ["MISSED_MEDICATION"]],
    ["Autre", ["OTHER"]],
  ])("déclencheur %s -> %j", (trigger, codes) => {
    expect(convert({ trigger }).triggers).toEqual(codes);
  });

  it.each([
    ["libellé d'une autre casse", "absence"],
    ["libellé inconnu", "Crise inconnue"],
    ["texte vide", ""],
    ["propriété d'objet JavaScript", "constructor"],
    ["valeur absente", null],
  ])("type inconnu (%s) : OTHER, compté", (_label, type) => {
    const result = convert({ type });
    expect(result.type).toBe("OTHER");
    expect(result.issues.unknownType).toBe(true);
  });

  it.each([
    ["libellé inconnu", "Chaleur"],
    ["texte vide", ""],
    ["propriété d'objet JavaScript", "toString"],
    ["valeur absente", null],
  ])("déclencheur inconnu (%s) : [OTHER], compté", (_label, trigger) => {
    const result = convert({ trigger });
    expect(result.triggers).toEqual(["OTHER"]);
    expect(result.issues.unknownTrigger).toBe(true);
  });

  it.each([
    ["date mal formée", { date: "10/11/2026" }],
    ["date inexistante", { date: "2026-02-30" }],
    ["mois 13", { date: "2026-13-01" }],
    ["année avant 1900", { date: "1899-12-31" }],
    ["date vide", { date: "" }],
    ["date absente", { date: null }],
    ["heure vide", { time: "" }],
    ["heure hors plage", { time: "24:00" }],
    ["heure sans zéro", { time: "8:15" }],
    ["heure avec secondes", { time: "08:15:00" }],
    ["heure absente", { time: null }],
  ])("date ou heure illisible (%s) : date d'enregistrement, comptée", (_label, over) => {
    const result = convert(over);
    expect(result.occurredAt).toEqual(CREATED_AT);
    expect(result.issues.dateFallback).toBe(true);
  });

  it("accepte le 29 février d'une année bissextile", () => {
    expect(convert({ date: "2028-02-29" }).issues.dateFallback).toBe(false);
  });
});
