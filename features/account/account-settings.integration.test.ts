import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Les Server Actions lisent la session via next/headers : on y place le cookie du compte testé.
// Better Auth et Prisma sont réels et travaillent sur la base de test.
let requestHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { hashPassword } from "better-auth/crypto";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { changeMyPassword, deleteMyAccount, updateMyProfile } from "@/features/account/actions";

const ME = "test-settings-me";
const OTHER = "test-settings-other";
const PASSWORD = "ancien-mdp-123";
const NEW_PASSWORD = "nouveau-mdp-456";
const email = (id: string) => `${id}@test.local`;

async function createUser(id: string) {
  await prisma.user.create({
    data: {
      id, name: id, email: email(id), emailVerified: true,
      accounts: {
        create: { id: `${id}-a`, accountId: id, providerId: "credential", password: await hashPassword(PASSWORD) },
      },
      seizures: { create: { occurredAt: new Date("2026-11-01T07:00:00Z"), timeZone: "Europe/Paris", type: "ABSENCE", triggers: ["STRESS"] } },
    },
  });
}

// Connexion par Better Auth et récupération du cookie de session
async function signIn(id: string, password: string) {
  const { headers } = await auth.api.signInEmail({
    body: { email: email(id), password },
    returnHeaders: true,
  });
  const cookie = headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return new Headers({ cookie });
}

async function cleanUp() {
  await prisma.user.deleteMany({ where: { id: { in: [ME, OTHER] } } });
}

beforeAll(cleanUp);
afterAll(cleanUp);

beforeEach(async () => {
  await cleanUp();
  await createUser(ME);
  await createUser(OTHER);
  requestHeaders = await signIn(ME, PASSWORD);
});

describe("gestion du compte sur la base de test", () => {
  it("refuse toute opération sans session", async () => {
    requestHeaders = new Headers();
    await expect(updateMyProfile({ name: "Pirate" })).rejects.toThrow("Non connecté");
    await expect(changeMyPassword({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })).rejects.toThrow();
    await expect(deleteMyAccount(PASSWORD)).rejects.toThrow();
    expect(await prisma.user.count({ where: { id: { in: [ME, OTHER] } } })).toBe(2);
  });

  it("modifie le nom de l'utilisateur de la session uniquement", async () => {
    expect(await updateMyProfile({ name: "Nouveau nom", userId: OTHER } as never)).toEqual({ ok: true });

    expect((await prisma.user.findUnique({ where: { id: ME } }))?.name).toBe("Nouveau nom");
    expect((await prisma.user.findUnique({ where: { id: OTHER } }))?.name).toBe(OTHER);
  });

  it("refuse un ancien mot de passe faux, puis change le mot de passe avec le bon", async () => {
    expect(await changeMyPassword({ currentPassword: "faux-mdp-000", newPassword: NEW_PASSWORD })).toEqual({
      ok: false,
      error: "Mot de passe actuel incorrect.",
    });
    await expect(signIn(ME, NEW_PASSWORD)).rejects.toThrow();

    expect(await changeMyPassword({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })).toEqual({ ok: true });

    await expect(signIn(ME, PASSWORD)).rejects.toThrow();
    await expect(signIn(ME, NEW_PASSWORD)).resolves.toBeInstanceOf(Headers);
    // L'autre compte garde son mot de passe
    await expect(signIn(OTHER, PASSWORD)).resolves.toBeInstanceOf(Headers);
  });

  it("déconnecte les autres appareils et garde la session courante valide avec le même cookie", async () => {
    const otherDevice = await signIn(ME, PASSWORD);
    const otherAccount = await signIn(OTHER, PASSWORD);
    expect(await auth.api.getSession({ headers: otherDevice })).not.toBeNull();

    expect(await changeMyPassword({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })).toEqual({ ok: true });

    expect(await auth.api.getSession({ headers: otherDevice })).toBeNull();
    // La page réaffichée par la Server Action lit ce cookie : il doit rester valide
    expect((await auth.api.getSession({ headers: requestHeaders }))?.user.id).toBe(ME);
    // Les sessions d'un autre compte ne sont pas touchées
    expect(await auth.api.getSession({ headers: otherAccount })).not.toBeNull();
  });

  it("supprime le compte et ses données avec le bon mot de passe, sans toucher l'autre compte", async () => {
    expect(await deleteMyAccount("faux-mdp-000")).toEqual({ ok: false, error: "Mot de passe incorrect." });
    expect(await prisma.user.count({ where: { id: ME } })).toBe(1);

    expect(await deleteMyAccount(PASSWORD)).toEqual({ ok: true });

    const [user, sessions, seizures] = await Promise.all([
      prisma.user.count({ where: { id: ME } }),
      prisma.session.count({ where: { userId: ME } }),
      prisma.seizure.count({ where: { userId: ME } }),
    ]);
    expect([user, sessions, seizures]).toEqual([0, 0, 0]);
    expect(await prisma.seizure.count({ where: { userId: OTHER } })).toBe(1);
  });
});
