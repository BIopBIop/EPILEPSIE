import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { addAppointment, deleteAppointment, updateAppointment } from "@/features/appointments/actions";
import { listAppointments } from "@/features/appointments/repository";
import { fakeAppointment } from "@/features/appointments/fixtures";

const getSession = vi.mocked(auth.api.getSession);
const connectedAs = (id: string) => getSession.mockResolvedValue({ user: { id } } as never);

const USERS = ["test-rdv-user-a", "test-rdv-user-b"];
const { id: _id, ...input } = fakeAppointment();
void _id;

// Crée un rendez-vous au nom de l'utilisateur et renvoie son id
async function createAs(userId: string): Promise<string> {
  connectedAs(userId);
  const result = await addAppointment(input);
  if (!result.ok) throw new Error("Le rendez-vous n'a pas été créé");
  return result.data.id;
}

async function cleanUp() {
  // onDelete: Cascade supprime aussi leurs rendez-vous
  await prisma.user.deleteMany({ where: { id: { in: USERS } } });
}

beforeAll(async () => {
  await cleanUp();
  for (const id of USERS) {
    await prisma.user.create({ data: { id, name: id, email: `${id}@test.local`, emailVerified: true } });
  }
});

afterAll(cleanUp);

beforeEach(() => vi.clearAllMocks());

describe("isolation des rendez-vous entre utilisateurs", () => {
  it("B ne peut ni modifier ni supprimer le rendez-vous de A", async () => {
    const id = await createAs("test-rdv-user-a");

    connectedAs("test-rdv-user-b");
    expect(await updateAppointment(id, { ...input, notes: "piratage" })).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(await deleteAppointment(id)).toMatchObject({ ok: false, error: { code: "not_found" } });

    const row = await prisma.appointment.findUnique({ where: { id } });
    expect(row?.notes).toBe("");
    expect(row?.userId).toBe("test-rdv-user-a");
  });

  it("A peut modifier puis supprimer son propre rendez-vous", async () => {
    const id = await createAs("test-rdv-user-a");

    expect(await updateAppointment(id, { ...input, observations: "RAS" })).toMatchObject({
      ok: true,
      data: { id, observations: "RAS" },
    });
    expect(await deleteAppointment(id)).toEqual({ ok: true, data: null });
    expect(await prisma.appointment.findUnique({ where: { id } })).toBeNull();
  });

  it("la liste ne contient que les rendez-vous de l'utilisateur demandé", async () => {
    await createAs("test-rdv-user-a");
    const idB = await createAs("test-rdv-user-b");

    const listB = await listAppointments("test-rdv-user-b");
    expect(listB.map((a) => a.id)).toEqual([idB]);
    expect(listB[0]).not.toHaveProperty("userId");
  });
});
