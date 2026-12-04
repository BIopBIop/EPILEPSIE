import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: { $queryRaw: vi.fn() } }));

import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";

const queryRaw = vi.mocked(prisma.$queryRaw);
const rule = { max: 3, windowSeconds: 60 };

beforeEach(() => vi.clearAllMocks());

describe("consumeRateLimit", () => {
  it.each([
    [1, true],
    [3, true],
    [4, false],
  ])("compteur à %i → autorisé : %s", async (count, allowed) => {
    queryRaw.mockResolvedValue([{ count }] as never);
    expect(await consumeRateLimit("user-a", "addSeizure", rule)).toBe(allowed);
  });

  it("transmet l'utilisateur, l'action et la fenêtre comme paramètres SQL", async () => {
    queryRaw.mockResolvedValue([{ count: 1 }] as never);
    await consumeRateLimit("user-a", "addSeizure", rule);
    const [, ...values] = queryRaw.mock.calls[0] as unknown[];
    expect(values).toEqual(["user-a", "addSeizure", 60, 60]);
  });

  it("refuse si la base ne renvoie aucun compteur", async () => {
    queryRaw.mockResolvedValue([] as never);
    expect(await consumeRateLimit("user-a", "addSeizure", rule)).toBe(false);
  });
});
