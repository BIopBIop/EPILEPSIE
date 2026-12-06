import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";

const USERS = ["test-rate-limit-a", "test-rate-limit-b"];
const rule = { max: 3, windowSeconds: 60 };

async function cleanUp() {
  // onDelete: Cascade supprime aussi leurs compteurs
  await prisma.user.deleteMany({ where: { id: { in: USERS } } });
}

beforeAll(async () => {
  await cleanUp();
  for (const id of USERS) {
    await prisma.user.create({ data: { id, name: id, email: `${id}@test.local`, emailVerified: true } });
  }
});

afterAll(cleanUp);

describe("limite de débit des Server Actions sur la base de test", () => {
  it("autorise max appels puis refuse, sans toucher aux autres utilisateurs ni actions", async () => {
    const [a, b] = USERS;
    const results = [];
    for (let i = 0; i < rule.max + 1; i++) results.push(await consumeRateLimit(a, "addSeizure", rule));
    expect(results).toEqual([true, true, true, false]);

    expect(await consumeRateLimit(b, "addSeizure", rule)).toBe(true);
    expect(await consumeRateLimit(a, "updateSeizure", rule)).toBe(true);
  });

  it("compte correctement des appels simultanés (requête atomique)", async () => {
    const [, b] = USERS;
    const results = await Promise.all(
      Array.from({ length: 10 }, () => consumeRateLimit(b, "saveEmergencyCard", rule)),
    );
    expect(results.filter(Boolean)).toHaveLength(rule.max);
  });

  it("repart à zéro quand la fenêtre est écoulée", async () => {
    const [a] = USERS;
    expect(await consumeRateLimit(a, "addSeizure", rule)).toBe(false);

    // Recule le début de la fenêtre au-delà de sa durée, avec l'horloge de la base
    // (celle de consumeRateLimit) : l'horloge locale peut avoir quelques secondes d'écart.
    await prisma.$executeRaw`
      UPDATE "ActionRateLimit"
      SET "windowStart" = now() - make_interval(secs => ${rule.windowSeconds + 1}::int)
      WHERE "userId" = ${a} AND "action" = 'addSeizure'`;

    expect(await consumeRateLimit(a, "addSeizure", rule)).toBe(true);
    const row = await prisma.actionRateLimit.findUnique({
      where: { userId_action: { userId: a, action: "addSeizure" } },
    });
    expect(row?.count).toBe(1);
  });

  it("supprime les compteurs avec le compte (cascade)", async () => {
    const [a] = USERS;
    await prisma.user.delete({ where: { id: a } });
    expect(await prisma.actionRateLimit.count({ where: { userId: a } })).toBe(0);
    await prisma.user.create({ data: { id: a, name: a, email: `${a}@test.local`, emailVerified: true } });
  });
});
