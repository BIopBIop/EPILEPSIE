import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    appointment: { create: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), count: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { ACTION_ERROR_MESSAGES } from "@/lib/action-result";
import { addAppointment, deleteAppointment, updateAppointment } from "@/features/appointments/actions";
import { APPOINTMENT_WRITE_RATE_LIMIT, MAX_APPOINTMENTS_PER_USER } from "@/features/appointments/limits";
import { fakeAppointment } from "@/features/appointments/fixtures";

const getSession = vi.mocked(auth.api.getSession);
const create = vi.mocked(prisma.appointment.create);
const update = vi.mocked(prisma.appointment.update);
const deleteMany = vi.mocked(prisma.appointment.deleteMany);
const count = vi.mocked(prisma.appointment.count);
const queryRaw = vi.mocked(prisma.$queryRaw);

// Simule la table ActionRateLimit : un compteur par couple (userId, action)
let counters = new Map<string, number>();
function simulateRateLimitTable() {
  counters = new Map();
  queryRaw.mockImplementation((async (_sql: TemplateStringsArray, userId: string, action: string) => {
    const key = `${userId}:${action}`;
    const next = (counters.get(key) ?? 0) + 1;
    counters.set(key, next);
    return [{ count: next }];
  }) as never);
}

const { id: _id, ...valid } = fakeAppointment({ notes: "Note très personnelle" });
void _id;

const error = (code: keyof typeof ACTION_ERROR_MESSAGES) => ({
  ok: false,
  error: { code, message: ACTION_ERROR_MESSAGES[code] },
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  create.mockResolvedValue(fakeAppointment() as never);
  update.mockResolvedValue(fakeAppointment() as never);
  deleteMany.mockResolvedValue({ count: 1 });
  count.mockResolvedValue(0);
  simulateRateLimitTable();
});

describe("addAppointment", () => {
  it("refuse sans session, sans toucher à la base", async () => {
    getSession.mockResolvedValue(null);
    expect(await addAppointment(valid)).toEqual(error("unauthenticated"));
    expect(create).not.toHaveBeenCalled();
  });

  it("impose le userId de la session, jamais celui du navigateur", async () => {
    await addAppointment({ ...valid, userId: "user-b" } as never);
    expect(create.mock.calls[0][0].data.userId).toBe("user-a");
  });

  it("refuse une entrée invalide", async () => {
    const result = await addAppointment({ ...valid, time: "99:99" });
    expect(result).toEqual({ ok: false, error: { code: "invalid_input", message: "Heure invalide" } });
    expect(create).not.toHaveBeenCalled();
  });

  it("refuse au-delà du plafond", async () => {
    count.mockResolvedValue(MAX_APPOINTMENTS_PER_USER);
    expect(await addAppointment(valid)).toMatchObject({ ok: false, error: { code: "limit_reached" } });
  });

  it("applique la limite de débit par utilisateur", async () => {
    for (let i = 0; i < APPOINTMENT_WRITE_RATE_LIMIT.max; i++) {
      expect((await addAppointment(valid)).ok).toBe(true);
    }
    expect(await addAppointment(valid)).toEqual(error("rate_limited"));
  });

  it("renvoie internal et ne journalise aucune donnée du rendez-vous", async () => {
    create.mockRejectedValue(new Error(`insert failed: ${valid.notes} ${valid.professional}`));
    expect(await addAppointment(valid)).toEqual(error("internal"));
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toContain("addAppointment");
    expect(logged).not.toContain("personnelle");
    expect(logged).not.toContain("Exemple");
  });
});

describe("updateAppointment", () => {
  it("filtre la mise à jour par l'utilisateur de la session", async () => {
    await updateAppointment("a1", valid);
    expect(update.mock.calls[0][0].where).toEqual({ id: "a1", userId: "user-a" });
  });

  it("renvoie not_found quand le rendez-vous appartient à un autre utilisateur", async () => {
    update.mockRejectedValue(Object.assign(new Error("No record"), { code: "P2025" }));
    expect(await updateAppointment("a1", valid)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("deleteAppointment", () => {
  it("filtre la suppression par l'utilisateur de la session", async () => {
    expect(await deleteAppointment("a1")).toEqual({ ok: true, data: null });
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: "a1", userId: "user-a" } });
  });

  it("renvoie not_found si rien n'a été supprimé", async () => {
    deleteMany.mockResolvedValue({ count: 0 });
    expect(await deleteAppointment("a1")).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null);
    expect(await deleteAppointment("a1")).toEqual(error("unauthenticated"));
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
