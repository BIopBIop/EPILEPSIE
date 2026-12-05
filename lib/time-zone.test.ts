import { describe, expect, it } from "vitest";
import {
  currentTimeZone,
  isValidTimeZone,
  localDateTime,
  zonedDateTimeToInstant,
} from "@/lib/time-zone";

describe("zonedDateTimeToInstant", () => {
  it.each([
    ["heure d'hiver à Paris (+01:00)", "2026-01-15", "08:30", "Europe/Paris", "2026-01-15T07:30:00.000Z"],
    ["heure d'été à Paris (+02:00)", "2026-07-01", "12:00", "Europe/Paris", "2026-07-01T10:00:00.000Z"],
    ["minuit, la veille en UTC", "2026-07-01", "00:15", "Europe/Paris", "2026-06-30T22:15:00.000Z"],
    ["fuseau UTC", "2026-07-01", "12:00", "UTC", "2026-07-01T12:00:00.000Z"],
    ["fuseau américain (-05:00)", "2026-01-15", "08:30", "America/New_York", "2026-01-15T13:30:00.000Z"],
    ["fuseau à demi-heure (+05:30)", "2026-01-15", "08:30", "Asia/Kolkata", "2026-01-15T03:00:00.000Z"],
  ])("%s", (_label, date, time, zone, iso) => {
    expect(zonedDateTimeToInstant(date, time, zone).toISOString()).toBe(iso);
  });

  // Mêmes résultats que PostgreSQL (`timestamp AT TIME ZONE`), vérifiés sur la base de test
  it("heure inexistante (passage à l'heure d'été) : décalage d'avant le changement", () => {
    expect(zonedDateTimeToInstant("2026-03-29", "02:30", "Europe/Paris").toISOString()).toBe(
      "2026-03-29T01:30:00.000Z",
    );
  });

  it("heure ambiguë (passage à l'heure d'hiver) : seconde occurrence", () => {
    expect(zonedDateTimeToInstant("2026-10-25", "02:30", "Europe/Paris").toISOString()).toBe(
      "2026-10-25T01:30:00.000Z",
    );
  });

  it("heures voisines des changements d'heure", () => {
    expect(zonedDateTimeToInstant("2026-03-29", "01:59", "Europe/Paris").toISOString()).toBe(
      "2026-03-29T00:59:00.000Z",
    );
    expect(zonedDateTimeToInstant("2026-03-29", "03:00", "Europe/Paris").toISOString()).toBe(
      "2026-03-29T01:00:00.000Z",
    );
    expect(zonedDateTimeToInstant("2026-10-25", "01:59", "Europe/Paris").toISOString()).toBe(
      "2026-10-24T23:59:00.000Z",
    );
    expect(zonedDateTimeToInstant("2026-10-25", "03:00", "Europe/Paris").toISOString()).toBe(
      "2026-10-25T02:00:00.000Z",
    );
  });
});

describe("localDateTime", () => {
  it("donne la date et l'heure locales dans le fuseau", () => {
    const instant = new Date("2026-06-30T22:15:00.000Z");
    expect(localDateTime(instant, "Europe/Paris")).toEqual({ date: "2026-07-01", time: "00:15" });
    expect(localDateTime(instant, "UTC")).toEqual({ date: "2026-06-30", time: "22:15" });
  });

  it("fait l'aller-retour avec zonedDateTimeToInstant sur une année entière", () => {
    for (let day = 0; day < 365; day++) {
      const d = new Date(Date.UTC(2026, 0, 1 + day));
      const date = d.toISOString().slice(0, 10);
      for (const time of ["00:00", "08:15", "12:00", "23:59"]) {
        for (const zone of ["Europe/Paris", "America/New_York", "Australia/Sydney"]) {
          expect(localDateTime(zonedDateTimeToInstant(date, time, zone), zone)).toEqual({ date, time });
        }
      }
    }
  });
});

describe("isValidTimeZone", () => {
  it.each(["Europe/Paris", "UTC", "America/New_York", "Asia/Kolkata"])("accepte %s", (zone) => {
    expect(isValidTimeZone(zone)).toBe(true);
  });

  it.each([
    ["vide", ""],
    ["inconnu", "Europe/Atlantide"],
    ["trop long", "a".repeat(65)],
    ["non textuel", 42],
    ["null", null],
  ])("refuse : %s", (_label, zone) => {
    expect(isValidTimeZone(zone)).toBe(false);
  });
});

describe("currentTimeZone", () => {
  it("renvoie un fuseau valide", () => {
    expect(isValidTimeZone(currentTimeZone())).toBe(true);
  });
});
