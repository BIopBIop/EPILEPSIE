import { describe, expect, it } from "vitest";
import { byOccurrence, toSeizure } from "@/features/calendar/seizure";
import { fakeSeizure } from "@/features/calendar/fixtures";

describe("toSeizure", () => {
  const fields = {
    occurredAt: new Date("2026-06-30T22:15:00.000Z"),
    timeZone: "Europe/Paris",
    type: "FOCAL" as const,
    durationSeconds: 90,
    triggers: ["STRESS" as const],
    notes: "Note fictive",
  };

  it("calcule la date et l'heure locales dans le fuseau de la crise", () => {
    expect(toSeizure({ id: "s1", ...fields })).toEqual({
      id: "s1",
      occurredAt: "2026-06-30T22:15:00.000Z",
      timeZone: "Europe/Paris",
      date: "2026-07-01",
      time: "00:15",
      type: "FOCAL",
      durationSeconds: 90,
      triggers: ["STRESS"],
      notes: "Note fictive",
    });
  });

  it("garde l'heure vécue par l'utilisateur dans un autre fuseau", () => {
    const seizure = toSeizure({ ...fields, timeZone: "America/New_York" });
    expect([seizure.date, seizure.time]).toEqual(["2026-06-30", "18:15"]);
  });

  it("n'ajoute pas d'id absent", () => {
    expect(toSeizure(fields)).not.toHaveProperty("id");
  });
});

describe("byOccurrence", () => {
  it("trie par instant réel, pas par heure locale", () => {
    // 09:00 à New York (14:00 UTC) a lieu après 12:00 à Paris (11:00 UTC)
    const newYork = fakeSeizure({ id: "ny", time: "09:00", timeZone: "America/New_York" });
    const paris = fakeSeizure({ id: "paris", time: "12:00" });
    expect([newYork, paris].sort(byOccurrence).map((s) => s.id)).toEqual(["paris", "ny"]);
  });
});
