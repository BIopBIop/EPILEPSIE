import { describe, expect, it } from "vitest";
import { localNow } from "@/features/appointments/time";
import { fakeIntake, fakeMedication } from "@/features/medications/fixtures";
import {
  addDays,
  daysBetween,
  dosesOn,
  dueReminders,
  isoWeekday,
  isScheduledOn,
  nextDoses,
  reminderTime,
} from "@/features/medications/schedule";

describe("arithmétique des dates", () => {
  it("ajoute des jours en changeant de mois et d'année", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2026-12-01", "2026-12-08")).toBe(7);
  });

  it("donne le jour ISO de la semaine", () => {
    expect(isoWeekday("2026-12-07")).toBe(1); // lundi
    expect(isoWeekday("2026-12-06")).toBe(7); // dimanche
  });
});

describe("isScheduledOn et dosesOn", () => {
  it("respecte les dates de début et de fin (incluses)", () => {
    const medication = fakeMedication({ startDate: "2026-12-01", endDate: "2026-12-10" });
    expect(isScheduledOn(medication, "2026-11-30")).toBe(false);
    expect(isScheduledOn(medication, "2026-12-01")).toBe(true);
    expect(isScheduledOn(medication, "2026-12-10")).toBe(true);
    expect(isScheduledOn(medication, "2026-12-11")).toBe(false);
  });

  it("un jour sur deux à partir du début, et certains jours de la semaine", () => {
    const alternate = fakeMedication({ frequency: "every_other_day", startDate: "2026-12-01" });
    expect(["2026-12-01", "2026-12-02", "2026-12-03"].map((d) => isScheduledOn(alternate, d))).toEqual([true, false, true]);

    const weekly = fakeMedication({ frequency: "weekly", weekDays: [1, 4] }); // lundi, jeudi
    expect(isScheduledOn(weekly, "2026-12-07")).toBe(true);
    expect(isScheduledOn(weekly, "2026-12-10")).toBe(true);
    expect(isScheduledOn(weekly, "2026-12-08")).toBe(false);
  });

  it("aucune prise prévue pour un traitement archivé ou « si besoin »", () => {
    expect(dosesOn(fakeMedication({ archived: true }), "2026-12-05")).toEqual([]);
    expect(dosesOn(fakeMedication({ frequency: "as_needed", times: [] }), "2026-12-05")).toEqual([]);
  });

  it("liste les prises du jour dans l'ordre des horaires", () => {
    expect(dosesOn(fakeMedication({ times: ["20:00", "08:00"] }), "2026-12-05").map((d) => d.time)).toEqual(["08:00", "20:00"]);
  });
});

describe("nextDoses : calcul des prochaines prises", () => {
  const now = { date: "2026-12-05", time: "12:00" };

  it("ignore les prises déjà passées aujourd'hui", () => {
    expect(nextDoses(fakeMedication(), now)).toEqual([
      { medicationId: "m1", date: "2026-12-05", time: "20:00" },
      { medicationId: "m1", date: "2026-12-06", time: "08:00" },
      { medicationId: "m1", date: "2026-12-06", time: "20:00" },
    ]);
  });

  it("une prise à l'heure exacte de maintenant n'est plus « à venir »", () => {
    expect(nextDoses(fakeMedication({ times: ["12:00"] }), now, 1)).toEqual([
      { medicationId: "m1", date: "2026-12-06", time: "12:00" },
    ]);
  });

  it("commence au début du traitement et s'arrête à sa fin", () => {
    const future = fakeMedication({ startDate: "2027-01-10", endDate: "2027-01-10", times: ["09:00"] });
    expect(nextDoses(future, now)).toEqual([{ medicationId: "m1", date: "2027-01-10", time: "09:00" }]);
    expect(nextDoses(fakeMedication({ endDate: "2026-12-04" }), now)).toEqual([]);
  });

  it("trouve la prochaine prise hebdomadaire et rien pour un traitement archivé", () => {
    const weekly = fakeMedication({ frequency: "weekly", weekDays: [1], times: ["09:00"] });
    expect(nextDoses(weekly, now, 2).map((d) => d.date)).toEqual(["2026-12-07", "2026-12-14"]);
    expect(nextDoses(fakeMedication({ archived: true }), now)).toEqual([]);
  });
});

describe("changements de fuseau horaire et d'heure", () => {
  // Passage à l'heure d'été en France : 29 mars 2026 à 2 h du matin (UTC+1 -> UTC+2)
  it("l'alternance un jour sur deux ne glisse pas au changement d'heure", () => {
    const alternate = fakeMedication({ frequency: "every_other_day", startDate: "2026-03-27" });
    expect(["2026-03-27", "2026-03-29", "2026-03-31", "2026-04-02"].every((d) => isScheduledOn(alternate, d))).toBe(true);
    expect(isScheduledOn(alternate, "2026-03-30")).toBe(false);
    // Passage à l'heure d'hiver : 25 octobre 2026
    const autumn = fakeMedication({ frequency: "every_other_day", startDate: "2026-10-24" });
    expect(isScheduledOn(autumn, "2026-10-26")).toBe(true);
  });

  it("une prise à 08:00 reste à 08:00 heure de Paris, quelle que soit la saison", () => {
    const medication = fakeMedication({ startDate: "2026-01-01", times: ["08:00"], remindersEnabled: true });
    // 06:59 UTC en été = 08:59 à Paris : rappel dû ; 06:59 UTC en hiver = 07:59 : pas encore
    expect(dueReminders([medication], [], localNow(new Date("2026-07-01T06:59:00Z")))).toHaveLength(1);
    expect(dueReminders([medication], [], localNow(new Date("2026-12-01T06:59:00Z")))).toHaveLength(0);
    expect(dueReminders([medication], [], localNow(new Date("2026-12-01T07:00:00Z")))).toHaveLength(1);
  });

  it("le jour de la prise suit le fuseau de l'application, pas celui du serveur", () => {
    // 23:30 UTC le 5 décembre = 00:30 le 6 à Paris : la prise de 00:15 du 6 est due
    const medication = fakeMedication({ times: ["00:15"], remindersEnabled: true });
    const reminders = dueReminders([medication], [], localNow(new Date("2026-12-05T23:30:00Z")));
    expect(reminders.map((r) => r.date)).toEqual(["2026-12-06"]);
  });
});

describe("dueReminders : rappels", () => {
  const now = { date: "2026-12-05", time: "08:10" };
  const withReminders = fakeMedication({ remindersEnabled: true });

  it("rappelle une prise atteinte et non renseignée, avec l'avance choisie", () => {
    expect(dueReminders([withReminders], [], now)).toMatchObject([{ time: "08:00", medicationName: "Médicament fictif A" }]);
    expect(reminderTime("08:00", 30)).toBe("07:30");
    expect(reminderTime("00:10", 60)).toBe("00:00"); // l'avance ne change pas de jour
    const early = fakeMedication({ remindersEnabled: true, reminderMinutesBefore: 60, times: ["09:00"] });
    expect(dueReminders([early], [], now)).toHaveLength(1);
  });

  it("aucun rappel si désactivé, archivé, « si besoin » ou hors période", () => {
    expect(dueReminders([fakeMedication()], [], now)).toEqual([]);
    expect(dueReminders([{ ...withReminders, archived: true }], [], now)).toEqual([]);
    expect(dueReminders([{ ...withReminders, frequency: "as_needed", times: [] }], [], now)).toEqual([]);
    expect(dueReminders([{ ...withReminders, startDate: "2026-12-06" }], [], now)).toEqual([]);
  });

  it("plus de rappel une fois la prise renseignée (effectuée ou oubliée)", () => {
    expect(dueReminders([withReminders], [fakeIntake({ status: "taken" })], now)).toEqual([]);
    expect(dueReminders([withReminders], [fakeIntake({ status: "missed" })], now)).toEqual([]);
    // Un enregistrement de la veille ne couvre pas la prise du jour
    expect(dueReminders([withReminders], [fakeIntake({ scheduledDate: "2026-12-04" })], now)).toHaveLength(1);
  });

  it("jamais deux rappels pour la même prise", () => {
    const duplicated = { ...withReminders, times: ["08:00", "08:00"] };
    expect(dueReminders([duplicated, withReminders], [], now)).toHaveLength(1);
    const two = fakeMedication({ id: "m2", name: "Médicament fictif B", remindersEnabled: true });
    expect(dueReminders([withReminders, two], [], now).map((r) => r.key)).toEqual(["m1|2026-12-05|08:00", "m2|2026-12-05|08:00"]);
  });

  it("ne modifie ni le traitement ni les prises", () => {
    const medication = Object.freeze({ ...withReminders, times: Object.freeze(["08:00", "20:00"]) as string[] });
    const intakes = Object.freeze([fakeIntake({ scheduledTime: "20:00" })]);
    expect(() => dueReminders([medication], intakes as never, now)).not.toThrow();
  });
});
