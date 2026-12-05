import { describe, expect, it } from "vitest";
import { buildConsultationRecap, monthsBefore, previousConsultation } from "@/features/appointments/recap";
import { fakeAppointment } from "@/features/appointments/fixtures";
import type { RecapSeizure } from "@/features/appointments/types";

const now = { date: "2026-12-05", time: "12:00" };

const lastVisit = fakeAppointment({ id: "old", date: "2026-10-01", time: "10:00" });
const eeg = fakeAppointment({ id: "eeg", type: "EEG", date: "2026-11-15", time: "08:00" });
const next = fakeAppointment({ id: "next", date: "2026-12-20", time: "09:30", questions: "Adapter le traitement ?" });

const seizures: RecapSeizure[] = [
  { date: "2026-09-20", time: "08:00", type: "ABSENCE", triggers: ["STRESS"] }, // avant la dernière consultation
  { date: "2026-10-01", time: "09:00", type: "ABSENCE", triggers: ["STRESS"] }, // le même jour, avant l'heure
  { date: "2026-10-03", time: "07:00", type: "ABSENCE", triggers: ["FATIGUE"] },
  { date: "2026-11-02", time: "21:00", type: "FOCAL", triggers: ["FATIGUE"] },
  { date: "2026-11-28", time: "06:30", type: "ABSENCE", triggers: ["SLEEP_DEPRIVATION"] },
];

describe("monthsBefore", () => {
  it("recule de n mois en ramenant le jour au dernier jour du mois", () => {
    expect(monthsBefore("2026-12-05", 3)).toBe("2026-09-05");
    expect(monthsBefore("2026-05-31", 3)).toBe("2026-02-28");
    expect(monthsBefore("2027-01-15", 3)).toBe("2026-10-15");
  });
});

describe("previousConsultation", () => {
  it("ignore les examens et le rendez-vous lui-même", () => {
    expect(previousConsultation(next, [lastVisit, eeg, next])?.id).toBe("old");
  });

  it("renvoie null sans consultation antérieure", () => {
    expect(previousConsultation(lastVisit, [lastVisit, eeg, next])).toBeNull();
  });
});

describe("buildConsultationRecap", () => {
  it("résume les crises depuis la dernière consultation jusqu'à maintenant", () => {
    const text = buildConsultationRecap({ appointment: next, appointments: [lastVisit, eeg, next], seizures, now });

    expect(text).toContain("Période : depuis la dernière consultation du 01/10/2026");
    expect(text).toContain("jusqu'au 05/12/2026");
    expect(text).toContain("Nombre de crises enregistrées : 3");
    expect(text).toContain("Dernières crises : 28/11/2026 à 06:30, 02/11/2026 à 21:00, 03/10/2026 à 07:00");
    expect(text).toContain("Types de crises déclarés : Absence (2), Crise focale (1)");
    expect(text).toContain("Évolution par mois : 10/2026 (1), 11/2026 (2), 12/2026 (0)");
    expect(text).toContain("Facteurs associés déclarés : Fatigue (2), Manque de sommeil (1)");
    expect(text).toContain("Adapter le traitement ?");
  });

  it("sans consultation précédente, couvre les 3 derniers mois", () => {
    const text = buildConsultationRecap({ appointment: next, appointments: [next], seizures, now });
    expect(text).toContain("3 derniers mois, du 05/09/2026 au 05/12/2026");
    expect(text).toContain("Nombre de crises enregistrées : 5");
  });

  it("pour un rendez-vous passé, s'arrête à la date du rendez-vous", () => {
    const visit = fakeAppointment({ id: "visit", date: "2026-11-10", time: "10:00" });
    const text = buildConsultationRecap({ appointment: visit, appointments: [lastVisit, visit], seizures, now });
    expect(text).toContain("jusqu'au 10/11/2026");
    expect(text).toContain("Nombre de crises enregistrées : 2");
  });

  it("compte chaque déclencheur d'une crise, « Aucun identifié » pour une liste vide", () => {
    const text = buildConsultationRecap({
      appointment: next,
      appointments: [next],
      seizures: [
        { date: "2026-11-02", time: "21:00", type: "MYOCLONIC", triggers: ["FATIGUE", "STRESS"] },
        { date: "2026-11-03", time: "21:00", type: "MYOCLONIC", triggers: [] },
      ],
      now,
    });
    expect(text).toContain("Types de crises déclarés : Myoclonie (2)");
    expect(text).toContain("Facteurs associés déclarés : Aucun identifié (1), Fatigue (1), Stress (1)");
  });

  it("indique l'absence de crise et de question", () => {
    const text = buildConsultationRecap({ appointment: { ...next, questions: "  " }, appointments: [next], seizures: [], now });
    expect(text).toContain("Nombre de crises enregistrées : 0");
    expect(text).not.toContain("Dernières crises");
    expect(text).toContain("(aucune question préparée)");
  });
});
