import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/community-stats/repository", () => ({
  loadCommunityStatsInput: vi.fn(),
  saveSnapshot: vi.fn(),
}));

import { GET, POST } from "@/app/api/statistiques-globales/actualiser/route";
import { loadCommunityStatsInput, saveSnapshot } from "@/features/community-stats/repository";

const SECRET = "un-secret-de-test-suffisamment-long-0123";
const request = (authorization?: string) =>
  new Request("http://localhost/api/statistiques-globales/actualiser", {
    headers: authorization ? { authorization } : {},
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.mocked(loadCommunityStatsInput).mockResolvedValue({ registeredUsers: 2, participants: [] });
  vi.mocked(saveSnapshot).mockResolvedValue("2026-12-05");
});

afterEach(() => vi.unstubAllEnvs());

describe("route d'actualisation des statistiques globales", () => {
  it("répond 503 sans secret configuré, sans rien calculer", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const response = await GET(request(`Bearer ${SECRET}`));
    expect(response.status).toBe(503);
    expect(loadCommunityStatsInput).not.toHaveBeenCalled();
  });

  it("répond 401 sans le bon secret", async () => {
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request("Bearer mauvais"))).status).toBe(401);
    expect(loadCommunityStatsInput).not.toHaveBeenCalled();
  });

  it("calcule et renvoie seulement des compteurs (GET de la tâche planifiée, POST manuel)", async () => {
    for (const handler of [GET, POST]) {
      const response = await handler(request(`Bearer ${SECRET}`));
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body).toEqual({ ok: true, day: "2026-12-05", computedAt: expect.any(String), contributors: 0 });
    }
    expect(saveSnapshot).toHaveBeenCalledTimes(2);
  });

  it("répond 500 avec un message générique et ne journalise pas le détail de l'erreur", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(saveSnapshot).mockRejectedValue(new Error("valeur sensible : crise du 12/03"));

    const response = await GET(request(`Bearer ${SECRET}`));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("sensible");
    expect(log.mock.calls.flat().join(" ")).not.toContain("sensible");
    log.mockRestore();
  });
});
