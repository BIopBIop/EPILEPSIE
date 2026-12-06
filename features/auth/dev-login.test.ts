import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.fn();
const update = vi.fn();
const signUpEmail = vi.fn();
const signInEmail = vi.fn();

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: (a: unknown) => findUnique(a), update: (a: unknown) => update(a) } },
}));
vi.mock("@/features/auth/auth", () => ({
  auth: {
    api: {
      signUpEmail: (a: unknown) => signUpEmail(a),
      signInEmail: (a: unknown) => signInEmail(a),
    },
  },
}));

import { devLogin } from "@/features/auth/dev-login";

describe("devLogin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    update.mockResolvedValue({ id: "user-1" });
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_LOGIN", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe("quand la connexion de développement est désactivée", () => {
    it.each([
      ["production", "true"],
      ["development", undefined],
      ["development", "false"],
    ])("refuse (NODE_ENV=%s, ENABLE_DEV_LOGIN=%s) sans toucher à la base ni à l'auth", async (env, flag) => {
      vi.stubEnv("NODE_ENV", env);
      vi.stubEnv("ENABLE_DEV_LOGIN", flag);

      expect(await devLogin()).toEqual({
        ok: false,
        error: { code: "unauthenticated", message: "Connexion de développement désactivée." },
      });

      expect(findUnique).not.toHaveBeenCalled();
      expect(signUpEmail).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(signInEmail).not.toHaveBeenCalled();
    });
  });

  describe("quand elle est activée", () => {
    it("crée le compte de test s'il n'existe pas, le vérifie puis le connecte", async () => {
      findUnique.mockResolvedValue(null);

      expect(await devLogin()).toEqual({ ok: true, data: null });

      expect(signUpEmail).toHaveBeenCalledWith({
        body: expect.objectContaining({ email: "dev@example.com" }),
      });
      expect(update).toHaveBeenCalledWith({
        where: { email: "dev@example.com" },
        data: { emailVerified: true },
        select: { id: true },
      });
      expect(signInEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({ email: "dev@example.com" }),
        }),
      );
    });

    it("ne recrée pas le compte s'il existe déjà", async () => {
      findUnique.mockResolvedValue({ id: "user-1" });

      await devLogin();

      expect(signUpEmail).not.toHaveBeenCalled();
      expect(signInEmail).toHaveBeenCalledTimes(1);
    });

    it("ne modifie que le compte de développement", async () => {
      findUnique.mockResolvedValue({ id: "user-1" });

      await devLogin();

      expect(update).toHaveBeenCalledTimes(1);
      expect(update.mock.calls[0][0].where).toEqual({ email: "dev@example.com" });
    });
  });

  describe("quand la base pose problème", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    // Erreur au format Prisma : nom, code, et un message qui ne doit jamais être journalisé
    function prismaError(code: string) {
      return Object.assign(new Error("détail technique à ne pas journaliser"), {
        name: "PrismaClientKnownRequestError",
        code,
      });
    }

    it.each(["ECONNREFUSED", "P1001"])("base arrêtée (%s) : dit de lancer npm run db:up", async (code) => {
      findUnique.mockRejectedValue(prismaError(code));

      const result = await devLogin();

      expect(result).toEqual({ ok: false, error: { code: "internal", message: expect.stringContaining("npm run db:up") } });
      expect(signInEmail).not.toHaveBeenCalled();
    });

    it("tables absentes (P2021) : dit de lancer npm run db:setup", async () => {
      findUnique.mockRejectedValue(prismaError("P2021"));

      expect(await devLogin()).toEqual({
        ok: false,
        error: { code: "internal", message: expect.stringContaining("npm run db:setup") },
      });
    });

    it("lit le code dans la cause de l'erreur", async () => {
      findUnique.mockRejectedValue(new Error("échec", { cause: { code: "ECONNREFUSED" } }));

      const result = await devLogin();

      expect(result.ok === false && result.error.message).toContain("npm run db:up");
    });

    it("autre erreur : message générique, journal sans le message d'origine", async () => {
      findUnique.mockResolvedValue({ id: "user-1" });
      signInEmail.mockRejectedValue(prismaError("P9999"));

      expect(await devLogin()).toEqual({
        ok: false,
        error: { code: "internal", message: "Une erreur est survenue. Réessaie dans quelques instants." },
      });
      expect(console.error).toHaveBeenCalledWith("[devLogin] échec : PrismaClientKnownRequestError (P9999)");
      expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("détail technique");
    });
  });
});