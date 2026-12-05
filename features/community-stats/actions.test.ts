import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("@/lib/rate-limit", () => ({ consumeRateLimit: vi.fn() }));
vi.mock("@/features/community-stats/repository", () => ({ saveStatsConsent: vi.fn() }));

import { auth } from "@/features/auth/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { saveMyStatsConsent } from "@/features/community-stats/actions";
import { saveStatsConsent } from "@/features/community-stats/repository";

const getSession = vi.mocked(auth.api.getSession);

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  vi.mocked(consumeRateLimit).mockResolvedValue(true);
});

describe("saveMyStatsConsent", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null);
    const result = await saveMyStatsConsent({ consented: true, birthYear: null });
    expect(result).toMatchObject({ ok: false, error: { code: "unauthenticated" } });
    expect(saveStatsConsent).not.toHaveBeenCalled();
  });

  it("applique la limite de débit", async () => {
    vi.mocked(consumeRateLimit).mockResolvedValue(false);
    const result = await saveMyStatsConsent({ consented: true, birthYear: null });
    expect(result).toMatchObject({ ok: false, error: { code: "rate_limited" } });
  });

  it("enregistre le choix pour l'utilisateur de la session, jamais pour un identifiant envoyé", async () => {
    const injected = await saveMyStatsConsent({ consented: true, birthYear: 1990, userId: "user-b" });
    expect(injected).toMatchObject({ ok: false, error: { code: "invalid_input" } });

    const result = await saveMyStatsConsent({ consented: true, birthYear: 1990 });
    expect(result).toEqual({ ok: true, data: { consented: true, birthYear: 1990 } });
    expect(saveStatsConsent).toHaveBeenCalledExactlyOnceWith("user-a", true, 1990);
  });

  it("un retrait renvoie une année effacée", async () => {
    const result = await saveMyStatsConsent({ consented: false, birthYear: null });
    expect(result).toEqual({ ok: true, data: { consented: false, birthYear: null } });
    expect(saveStatsConsent).toHaveBeenCalledWith("user-a", false, null);
  });

  it("refuse une année invalide avec un message en français", async () => {
    const result = await saveMyStatsConsent({ consented: true, birthYear: 1800 });
    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    if (!result.ok) expect(result.error.message).toMatch(/année de naissance/i);
  });
});
