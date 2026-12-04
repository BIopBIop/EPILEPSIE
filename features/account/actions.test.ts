import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/auth/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(), updateUser: vi.fn(), changePassword: vi.fn(),
      revokeOtherSessions: vi.fn(), deleteUser: vi.fn(),
    },
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { auth } from "@/features/auth/auth";
import { changeMyPassword, deleteMyAccount, updateMyProfile } from "@/features/account/actions";

const getSession = vi.mocked(auth.api.getSession);
const updateUser = vi.mocked(auth.api.updateUser);
const changePassword = vi.mocked(auth.api.changePassword);
const revokeOtherSessions = vi.mocked(auth.api.revokeOtherSessions);
const deleteUser = vi.mocked(auth.api.deleteUser);

const passwords = { currentPassword: "ancien-mdp-123", newPassword: "nouveau-mdp-456" };

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "user-a", email: "a@test.local" } } as never);
  updateUser.mockResolvedValue({ status: true } as never);
  changePassword.mockResolvedValue({ token: null } as never);
  revokeOtherSessions.mockResolvedValue({ status: true } as never);
  deleteUser.mockResolvedValue({ success: true } as never);
});

describe("updateMyProfile", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(updateMyProfile({ name: "Alice" })).rejects.toThrow("Non connecté");
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("refuse un nom invalide sans appeler Better Auth", async () => {
    expect(await updateMyProfile({ name: "  " })).toEqual({
      ok: false,
      error: "Le nom ne peut pas être vide.",
    });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("n'envoie que le nom nettoyé : email et userId injectés sont ignorés", async () => {
    const result = await updateMyProfile({ name: " Alice ", email: "x@y.z", userId: "pirate" } as never);
    expect(result).toEqual({ ok: true });
    expect(updateUser.mock.calls[0][0]?.body).toEqual({ name: "Alice" });
  });

  it("renvoie un message lisible sans détail technique en cas d'échec", async () => {
    updateUser.mockRejectedValue(new Error("détail interne"));
    expect(await updateMyProfile({ name: "Alice" })).toEqual({
      ok: false,
      error: "Impossible d'enregistrer tes informations. Réessaie.",
    });
  });
});

describe("changeMyPassword", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(changeMyPassword(passwords)).rejects.toThrow("Non connecté");
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("refuse un nouveau mot de passe trop court", async () => {
    const result = await changeMyPassword({ ...passwords, newPassword: "court" });
    expect(result.ok).toBe(false);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("fait vérifier l'ancien mot de passe sans remplacer la session courante, puis déconnecte les autres", async () => {
    expect(await changeMyPassword(passwords)).toEqual({ ok: true });
    // revokeOtherSessions: true recréerait la session courante : la page réaffichée par la
    // Server Action lirait encore l'ancien cookie et redirigerait vers /connexion
    expect(changePassword.mock.calls[0][0]?.body).toEqual({ ...passwords, revokeOtherSessions: false });
    expect(revokeOtherSessions).toHaveBeenCalledOnce();
  });

  it("renvoie un message générique quand l'ancien mot de passe est faux, sans déconnecter les autres", async () => {
    changePassword.mockRejectedValue(new Error("INVALID_PASSWORD"));
    expect(await changeMyPassword(passwords)).toEqual({ ok: false, error: "Mot de passe actuel incorrect." });
    expect(revokeOtherSessions).not.toHaveBeenCalled();
  });

  it("signale l'échec de la déconnexion des autres appareils", async () => {
    revokeOtherSessions.mockRejectedValue(new Error("boom"));
    expect(await changeMyPassword(passwords)).toEqual({
      ok: false,
      error: "Mot de passe modifié, mais la déconnexion de tes autres appareils a échoué.",
    });
  });

  it("refuse pour le compte de développement", async () => {
    getSession.mockResolvedValue({ user: { id: "dev", email: "dev@example.com" } } as never);
    const result = await changeMyPassword(passwords);
    expect(result.ok).toBe(false);
    expect(changePassword).not.toHaveBeenCalled();
  });
});

describe("deleteMyAccount", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(deleteMyAccount("mdp")).rejects.toThrow("Non connecté");
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("exige un mot de passe", async () => {
    expect(await deleteMyAccount("")).toEqual({ ok: false, error: "Mot de passe requis." });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("transmet le mot de passe à Better Auth, qui supprime l'utilisateur de la session", async () => {
    expect(await deleteMyAccount("mdp")).toEqual({ ok: true });
    expect(deleteUser.mock.calls[0][0]?.body).toEqual({ password: "mdp" });
  });

  it("renvoie un message générique en cas d'échec", async () => {
    deleteUser.mockRejectedValue(new Error("INVALID_PASSWORD"));
    expect(await deleteMyAccount("faux")).toEqual({ ok: false, error: "Mot de passe incorrect." });
  });
});
