import { describe, expect, it } from "vitest";
import {
  durationFromFields,
  durationToFields,
  formatSeconds,
  keepDigits,
  MAX_DURATION_SECONDS,
  parseDurationSeconds,
  seizureDurationSeconds,
} from "@/features/calendar/duration";

describe("keepDigits", () => {
  it.each([
    ["30", 2, "30"],
    ["30 seccc", 2, "30"],
    ["3a0", 2, "30"],
    ["1,5", 4, "15"],
    ["-12", 4, "12"],
    ["12345", 4, "1234"],
    ["abc", 2, ""],
  ])("garde les chiffres de %j", (value, max, expected) => {
    expect(keepDigits(value, max)).toBe(expected);
  });
});

describe("durationFromFields", () => {
  it.each([
    ["", "30", 30],
    ["0", "30", 30],
    ["1", "30", 90],
    ["2", "", 120],
    ["1440", "", MAX_DURATION_SECONDS],
  ])("%j min %j s -> %i s", (minutes, seconds, expected) => {
    expect(durationFromFields(minutes, seconds)).toEqual({ ok: true, seconds: expected });
  });

  it("renvoie null quand les deux champs sont vides", () => {
    expect(durationFromFields("", " ")).toEqual({ ok: true, seconds: null });
  });

  it.each([
    ["", "30 sec", "Durée : chiffres uniquement"],
    ["1.5", "", "Durée : chiffres uniquement"],
    ["-1", "", "Durée : chiffres uniquement"],
    ["1", "60", "Durée : les secondes vont de 0 à 59"],
    ["0", "0", "Durée : au moins 1 seconde"],
    ["1440", "1", "Durée trop longue (24 h maximum)"],
    ["9999", "", "Durée trop longue (24 h maximum)"],
  ])("refuse %j min %j s", (minutes, seconds, message) => {
    expect(durationFromFields(minutes, seconds)).toEqual({ ok: false, message });
  });
});

describe("durationToFields", () => {
  it.each([
    [null, "", ""],
    [30, "", "30"],
    [90, "1", "30"],
    [120, "2", ""],
  ])("%j s -> %j min %j s", (total, minutes, seconds) => {
    expect(durationToFields(total)).toEqual({ minutes, seconds });
  });
});

describe("formatSeconds", () => {
  it.each([
    [45, "45 s"],
    [120, "2 min"],
    [90, "1 min 30 s"],
  ])("formate %i s", (seconds, expected) => {
    expect(formatSeconds(seconds)).toBe(expected);
  });
});

describe("seizureDurationSeconds", () => {
  it("lit la colonne quand elle est présente, y compris null", () => {
    expect(seizureDurationSeconds({ duration: "1 min", durationSeconds: 75 })).toBe(75);
    expect(seizureDurationSeconds({ duration: "1 min", durationSeconds: null })).toBeNull();
  });

  it("lit le texte quand la colonne est absente (démonstration)", () => {
    expect(seizureDurationSeconds({ duration: "1 min 30 s" })).toBe(90);
  });
});

describe("parseDurationSeconds (anciennes saisies en texte)", () => {
  it.each([
    ["30 s", 30],
    ["30s", 30],
    ["2 min", 120],
    ["2 MIN", 120],
    ["1 min 30 s", 90],
    ["1,5 min", 90],
    ["45 secondes", 45],
    ["10 sec", 10],
    ["1min30", 60],
    ["30 s", 30],
  ])("interprète %j", (text, expected) => {
    expect(parseDurationSeconds(text)).toBe(expected);
  });

  it.each(["Non précisée", "", "longue", "30 secs"])("renvoie null pour %j", (text) => {
    expect(parseDurationSeconds(text)).toBeNull();
  });

  it("accepte 24 h et refuse au-delà", () => {
    expect(parseDurationSeconds("1440 min")).toBe(MAX_DURATION_SECONDS);
    expect(parseDurationSeconds("1440 min 1 s")).toBeNull();
    expect(parseDurationSeconds(`${"9".repeat(46)} min`)).toBeNull();
  });
});
