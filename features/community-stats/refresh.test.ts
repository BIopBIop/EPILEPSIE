import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { isAuthorizedRefresh, refreshCommunityStats } from "@/features/community-stats/refresh";

const SECRET = "s".repeat(32);

describe("isAuthorizedRefresh", () => {
  it("accepte uniquement « Bearer <secret> »", () => {
    expect(isAuthorizedRefresh(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(isAuthorizedRefresh(SECRET, SECRET)).toBe(false);
    expect(isAuthorizedRefresh(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(isAuthorizedRefresh(null, SECRET)).toBe(false);
  });

  it("refuse tout sans secret configuré ou avec un secret trop court", () => {
    expect(isAuthorizedRefresh("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedRefresh("Bearer ", "")).toBe(false);
    expect(isAuthorizedRefresh("Bearer court", "court")).toBe(false);
  });
});

describe("refreshCommunityStats", () => {
  const now = new Date("2026-12-05T03:00:00Z");

  it("lit les données, calcule et enregistre l'instantané du jour", async () => {
    const load = vi.fn().mockResolvedValue({ registeredUsers: 3, participants: [] });
    const save = vi.fn().mockResolvedValue("2026-12-05");
    const result = await refreshCommunityStats({ load, save }, now);

    expect(load).toHaveBeenCalledWith(now);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ registeredUsers: 3, contributors: 0 }), now);
    expect(result).toEqual({ day: "2026-12-05", computedAt: now.toISOString(), contributors: 0 });
  });

  it("n'enregistre rien si la lecture échoue", async () => {
    const save = vi.fn();
    await expect(
      refreshCommunityStats({ load: vi.fn().mockRejectedValue(new Error("base")), save }, now),
    ).rejects.toThrow("base");
    expect(save).not.toHaveBeenCalled();
  });
});

describe("tâche planifiée", () => {
  it("vercel.json déclenche la route d'actualisation une fois par jour", () => {
    const config = JSON.parse(readFileSync("vercel.json", "utf8"));
    const cron = config.crons.find((c: { path: string }) => c.path === "/api/statistiques-globales/actualiser");
    expect(cron).toBeDefined();
    // minute heure * * * : une exécution quotidienne à heure fixe
    expect(cron.schedule).toMatch(/^\d{1,2} \d{1,2} \* \* \*$/);
  });
});
