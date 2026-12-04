import { afterAll, describe, expect, it } from "vitest";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";

// Adresse de documentation (RFC 5737), unique par exécution pour ne pas hériter
// des compteurs d'une exécution précédente.
const IP = `192.0.2.${Math.floor(Math.random() * 254) + 1}`;
const RUN = Date.now();
const BASE_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

// Passe par le handler HTTP (comme /api/auth/[...all]) : c'est lui qui applique la limite.
function failedSignIn() {
  return auth.handler(
    new Request(`${BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE_URL, "x-forwarded-for": IP },
      body: JSON.stringify({ email: `inconnu-${RUN}@test.local`, password: "mauvais-mdp-123" }),
    }),
  );
}

afterAll(async () => {
  await prisma.rateLimit.deleteMany({ where: { key: { contains: IP } } });
});

describe("limite de débit de Better Auth", () => {
  it("répond 429 après des tentatives de connexion échouées répétées", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 10; i++) statuses.push((await failedSignIn()).status);

    // 5 échecs « identifiants invalides », puis la limite bloque les suivants
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses.slice(5)).toEqual([429, 429, 429, 429, 429]);
    // Chaque échec prend près d'une seconde (hachage factice et latence de Neon)
  }, 60_000);

  it("stocke les compteurs en base (partagés entre instances serverless)", async () => {
    expect(await prisma.rateLimit.count({ where: { key: { contains: IP } } })).toBeGreaterThan(0);
  });
});
