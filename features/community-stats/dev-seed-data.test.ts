import { describe, expect, it } from "vitest";
import { computeCommunityStats } from "@/features/community-stats/compute";
import {
  DEV_STATS_EMAIL_DOMAIN,
  DEV_STATS_USER_PREFIX,
  buildFakeUsers,
} from "@/features/community-stats/dev-seed-data";

const NOW = new Date("2026-12-05T12:00:00Z");

describe("buildFakeUsers", () => {
  it("génère des comptes reconnaissables, toujours identiques pour une même graine", () => {
    const users = buildFakeUsers(40, NOW);
    expect(users).toHaveLength(40);
    expect(users.every((u) => u.id.startsWith(DEV_STATS_USER_PREFIX))).toBe(true);
    expect(users.every((u) => u.email.endsWith(`@${DEV_STATS_EMAIL_DOMAIN}`))).toBe(true);
    expect(new Set(users.map((u) => u.id)).size).toBe(40);
    expect(buildFakeUsers(40, NOW)).toEqual(users);
  });

  it("mélange accords, refus et absences de réponse", () => {
    const users = buildFakeUsers(40, NOW);
    expect(users.filter((u) => u.consented === true)).toHaveLength(36);
    expect(users.filter((u) => u.consented === false)).toHaveLength(2);
    expect(users.filter((u) => u.consented === null)).toHaveLength(2);
  });

  it("ne crée que des crises passées, des 400 derniers jours", () => {
    for (const user of buildFakeUsers(40, NOW)) {
      for (const s of user.seizures) {
        expect(s.occurredAt.getTime()).toBeLessThan(NOW.getTime());
        expect(s.occurredAt.getTime()).toBeGreaterThan(NOW.getTime() - 401 * 86_400_000);
      }
    }
  });

  it("suffit à dépasser les seuils : la page affiche des répartitions et des traitements", () => {
    const participants = buildFakeUsers(40, NOW)
      .filter((u) => u.consented === true)
      .map((u) => ({
        birthYear: u.birthYear,
        medicationNames: u.medicationNames,
        seizures: u.seizures.map((s) => ({ ...s, timeZone: "Europe/Paris" })),
      }));
    const stats = computeCommunityStats({ registeredUsers: 50, participants }, NOW);
    const overall = stats.views["all|all|all"]!;
    expect(overall.byType.items.length).toBeGreaterThanOrEqual(3);
    expect(overall.byTrigger.items.length).toBeGreaterThanOrEqual(3);
    expect(stats.treatments!.byMedication.items.length).toBeGreaterThanOrEqual(1);
    expect(overall.byAge.items.map((i) => i.code).sort()).toEqual(["12_17", "26_35", "46_60"]);
  });
});
