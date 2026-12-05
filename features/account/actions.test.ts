import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/auth/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(), updateUser: vi.fn(), changePassword: vi.fn(),
      revokeOtherSessions: vi.fn(), deleteUser: vi.fn(), changeEmail: vi.fn(),
    },
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/rate-limit", () => ({ consumeRateLimit: vi.fn() }));

import { auth } from "@/features/auth/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { addMyEmail, changeMyPassword, deleteMyAccount, updateMyProfile } from "@/features/account/actions";

const getSession = vi.mocked(auth.api.getSession);
const updateUser = vi.mocked(auth.api.updateUser);
const changePassword = vi.mocked(auth.api.changePassword);
const revokeOtherSessions = vi.mocked(auth.api.revokeOtherSessions);
const deleteUser = vi.mocked(auth.api.deleteUser);
const changeEmail = vi.mocked(auth.api.changeEmail);
const rateLimit = vi.mocked(consumeRateLimit);

const passwords = { currentPassword: "ancien-mdp-123", newPassword: "nouveau-mdp-456" };

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "user-a", email: "a@test.local" } } as never);
  updateUser.mockResolvedValue({ status: true } as never);
  changePassword.mockResolvedValue({ token: null } as never);
  revokeOtherSessions.mockResolvedValue({ status: true } as never);
  deleteUser.mockResolvedValue({ success: true } as never);
  changeEmail.mockResolvedValue({ status: true } as never);
  rateLimit.mockResolvedValue(true);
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

describe("addMyEmail", () => {
  const noEmailUser = { user: { id: "user-b", email: "0b1c@no-email.invalid" } };

  beforeEach(() => getSession.mockResolvedValue(noEmailUser as never));

  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(addMyEmail({ email: "b@test.local" })).rejects.toThrow("Non connecté");
    expect(changeEmail).not.toHaveBeenCalled();
  });

  it("refuse un compte qui a déjà un vrai email", async () => {
    getSession.mockResolvedValue({ user: { id: "user-a", email: "a@test.local" } } as never);
    expect(await addMyEmail({ email: "b@test.local" })).toEqual({
      ok: false,
      error: "Ton compte a déjà une adresse email.",
    });
    expect(changeEmail).not.toHaveBeenCalled();
  });

  it("refuse une adresse invalide sans appeler Better Auth ni consommer la limite", async () => {
    expect(await addMyEmail({ email: "pas-une-adresse" })).toEqual({ ok: false, error: "Adresse email invalide." });
    expect(rateLimit).not.toHaveBeenCalled();
    expect(changeEmail).not.toHaveBeenCalled();
  });

  it("envoie le lien de confirmation pour l'utilisateur de la session", async () => {
    expect(await addMyEmail({ email: " B@Test.local ", userId: "pirate" } as never)).toEqual({ ok: true });
    expect(rateLimit).toHaveBeenCalledWith("user-b", "addEmail", { max: 5, windowSeconds: 3600 });
    expect(changeEmail.mock.calls[0][0]?.body).toEqual({ newEmail: "b@test.local", callbackURL: "/parametres/compte" });
  });

  it("refuse au-delà de la limite de débit", async () => {
    rateLimit.mockResolvedValue(false);
    expect(await addMyEmail({ email: "b@test.local" })).toEqual({
      ok: false,
      error: "Trop de demandes. Réessaie dans une heure.",
    });
    expect(changeEmail).not.toHaveBeenCalled();
  });

  it("renvoie un message générique si Better Auth échoue", async () => {
    changeEmail.mockRejectedValue(new Error("boom"));
    expect(await addMyEmail({ email: "b@test.local" })).toEqual({
      ok: false,
      error: "Impossible d'envoyer le lien de confirmation. Réessaie.",
    });
  });
});
