import { describe, expect, it } from "vitest";
import { buildAccountExport } from "@/features/account/export-data";
import { fakeSeizure } from "@/features/calendar/fixtures";
import { fakeIntake, fakeMedication } from "@/features/medications/fixtures";

const user = {
  id: "u1", name: "Alice", email: "alice@test.fr",
  emailVerified: true, createdAt: new Date("2026-11-01T10:00:00Z"),
};
const seizure = fakeSeizure({
  id: "s1", date: "2026-11-10", time: "09:15", durationSeconds: 20, triggers: ["STRESS"], notes: "Note fictive",
});
const appointment = {
  id: "a1", date: "2026-12-01", time: "10:00", type: "EEG", professional: "Hôpital test",
  address: "1 rue fictive", description: "", notes: "À jeun", questions: "", observations: "", reminder: "24h",
};

const medication = fakeMedication();
const intake = fakeIntake();
const none = { medications: [], medicationIntakes: [] };

describe("buildAccountExport", () => {
  it("contient le profil, les crises, les rendez-vous, les traitements et la fiche d'urgence", () => {
    const out = buildAccountExport(
      { user, seizures: [seizure], appointments: [appointment], medications: [medication], medicationIntakes: [intake], emergencyCard: null },
      new Date("2026-11-26T00:00:00Z"),
    );
    expect(out.user.email).toBe("alice@test.fr");
    expect(out.user.username).toBeNull();
    expect(out.seizures).toEqual([seizure]);
    expect(out.seizures[0]).toEqual({
      id: "s1",
      occurredAt: "2026-11-10T08:15:00.000Z",
      timeZone: "Europe/Paris",
      date: "2026-11-10",
      time: "09:15",
      type: "ABSENCE",
      durationSeconds: 20,
      triggers: ["STRESS"],
      notes: "Note fictive",
    });
    expect(out.appointments).toEqual([appointment]);
    expect(out.medications).toEqual([medication]);
    expect(out.medicationIntakes).toEqual([intake]);
    expect(out.emergencyCard).toBeNull();
    expect(out.exportedAt).toBe("2026-11-26T00:00:00.000Z");
  });

  it("contient le choix pour les statistiques globales, null sans réponse", () => {
    const base = { user, seizures: [], appointments: [], ...none, emergencyCard: null };
    expect(buildAccountExport(base).statsConsent).toBeNull();
    expect(
      buildAccountExport({ ...base, statsConsent: { consented: true, birthYear: 1990, userId: "u1" } as never })
        .statsConsent,
    ).toEqual({ consented: true, birthYear: 1990 });
  });

  it("compte inscrit avec un identifiant : exporte l'identifiant, jamais l'adresse factice", () => {
    const out = buildAccountExport({
      user: { ...user, username: "camille_42", email: "0b1c2d3e@no-email.invalid" },
      seizures: [],
      appointments: [],
      ...none,
      emergencyCard: null,
    });
    expect(out.user.username).toBe("camille_42");
    expect(out.user.email).toBeNull();
    expect(out.user.emailVerified).toBe(false);
    expect(JSON.stringify(out)).not.toContain("no-email.invalid");
  });

  it("ne contient ni mot de passe ni token, même si l'entrée en contient", () => {
    const polluted = {
      ...user,
      password: "hash-secret-123",
      accessToken: "tok-abc",
      sessions: [{ token: "session-token-xyz" }],
    };
    const json = JSON.stringify(
      buildAccountExport({
        user: polluted,
        seizures: [{ ...seizure, userId: "u1", token: "leak" } as never],
        appointments: [{ ...appointment, userId: "u1", token: "leak" } as never],
        medications: [{ ...medication, userId: "u1", token: "leak" } as never],
        medicationIntakes: [{ ...intake, userId: "u1", token: "leak" } as never],
        emergencyCard: null,
      }),
    );
    for (const secret of ["hash-secret-123", "tok-abc", "session-token-xyz", "leak"]) {
      expect(json).not.toContain(secret);
    }
    expect(json).not.toMatch(/password|token/i);
  });
});