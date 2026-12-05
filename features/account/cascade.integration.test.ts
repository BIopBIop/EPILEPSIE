import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";

const ID = "test-delete-user";
const OTHER = "test-delete-other";

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [ID, OTHER] } } });
});

describe("suppression d'un utilisateur", () => {
  it("n'laisse aucune ligne pour son userId et épargne les autres comptes", async () => {
    await prisma.user.deleteMany({ where: { id: { in: [ID, OTHER] } } });
    for (const id of [ID, OTHER]) {
      await prisma.user.create({
        data: {
          id, name: id, email: `${id}@test.local`, emailVerified: true,
          sessions: { create: { id: `${id}-s`, token: `${id}-tok`, expiresAt: new Date(Date.now() + 1e6) } },
          accounts: { create: { id: `${id}-a`, accountId: id, providerId: "credential", password: "x" } },
          seizures: { create: { occurredAt: new Date("2026-11-01T07:00:00Z"), timeZone: "Europe/Paris", type: "ABSENCE", triggers: ["STRESS"] } },
          appointments: {
            create: {
              date: "2026-12-01", time: "09:00", type: "EEG", professional: "", address: "",
              description: "", notes: "", questions: "", observations: "",
            },
          },
          medications: {
            create: {
              name: "Médicament fictif", dose: "1", doseUnit: "mg", frequency: "daily", weekDays: [],
              times: ["08:00"], startDate: "2026-11-01", instructions: "",
              intakes: { create: { userId: id, scheduledDate: "2026-11-02", scheduledTime: "08:00", status: "taken" } },
            },
          },
          emergencyCard: {
            create: {
              fullName: id, contactName: "", contactPhone: "", epilepsyType: "", usualDuration: "",
              doList: "", dontList: "", medications: "", allergies: "", neurologistName: "", neurologistPhone: "",
            },
          },
        },
      });
    }

    await prisma.user.delete({ where: { id: ID } });

    const [user, sessions, accounts, seizures, appointments, medications, intakes, card] = await Promise.all([
      prisma.user.count({ where: { id: ID } }),
      prisma.session.count({ where: { userId: ID } }),
      prisma.account.count({ where: { userId: ID } }),
      prisma.seizure.count({ where: { userId: ID } }),
      prisma.appointment.count({ where: { userId: ID } }),
      prisma.medication.count({ where: { userId: ID } }),
      prisma.medicationIntake.count({ where: { userId: ID } }),
      prisma.emergencyCard.count({ where: { userId: ID } }),
    ]);
    expect([user, sessions, accounts, seizures, appointments, medications, intakes, card]).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);

    // L'autre utilisateur n'est pas touché (comptages en parallèle : un aller-retour réseau au lieu de cinq)
    const others = await Promise.all([
      prisma.seizure.count({ where: { userId: OTHER } }),
      prisma.appointment.count({ where: { userId: OTHER } }),
      prisma.medication.count({ where: { userId: OTHER } }),
      prisma.medicationIntake.count({ where: { userId: OTHER } }),
      prisma.emergencyCard.count({ where: { userId: OTHER } }),
    ]);
    expect(others).toEqual([1, 1, 1, 1, 1]);
    // Une vingtaine d'écritures et de lectures sur la base Neon distante : le délai par défaut
    // de 5 s est trop court en CI (même convention que les autres tests d'intégration lents).
  }, 30_000);
});