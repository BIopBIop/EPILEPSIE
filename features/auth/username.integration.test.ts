import { afterAll, describe, expect, it } from "vitest";
import { createEmailVerificationToken } from "better-auth/api";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";

const RUN = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const USERNAME = `it_${RUN}`;
const EMAIL = `it-${RUN}@test.local`;
const PASSWORD = "motdepasse-it-123";
const BASE_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

// Adresse de documentation (RFC 5737) différente à chaque requête : la limite de débit
// par IP ne doit pas interférer avec ce test.
const randomIp = () => `198.51.100.${Math.floor(Math.random() * 254) + 1}`;

// Passe par le handler HTTP (comme /api/auth/[...all]) : hooks et plugins s'appliquent.
function post(path: string, body: unknown, cookie?: string) {
  return auth.handler(
    new Request(`${BASE_URL}/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: BASE_URL,
        "x-forwarded-for": randomIp(),
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    }),
  );
}

// Cookies de session renvoyés par une connexion, au format de l'en-tête Cookie
const cookieOf = (res: Response) => res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { OR: [{ username: { startsWith: `it_${RUN}` } }, { email: EMAIL }] },
  });
});

describe("inscription avec un simple identifiant", () => {
  it("crée un compte vérifié d'office, avec une adresse factice générée côté serveur", async () => {
    const res = await post("/sign-up/email", { name: USERNAME, email: "", username: USERNAME, password: PASSWORD });
    expect(res.status).toBe(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { username: USERNAME } });
    expect(user.email).toMatch(/^[0-9a-f-]{36}@no-email\.invalid$/);
    expect(user.emailVerified).toBe(true);
  });

  it("connexion immédiate par identifiant, sans tenir compte des majuscules", async () => {
    const res = await post("/sign-in/username", { username: USERNAME.toUpperCase(), password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain("session_token");
  });

  it("refuse un identifiant déjà pris avec un code explicite", async () => {
    const res = await post("/sign-up/email", { name: "x", email: "", username: USERNAME, password: PASSWORD });
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe("USERNAME_IS_ALREADY_TAKEN");
  });

  it("indique en direct si un identifiant est libre", async () => {
    expect(await (await post("/is-username-available", { username: USERNAME })).json()).toEqual({ available: false });
    expect(await (await post("/is-username-available", { username: `${USERNAME}_libre` })).json()).toEqual({ available: true });
  });

  it("refuse un mot réservé", async () => {
    const res = await post("/sign-up/email", { name: "x", email: "", username: "admin", password: PASSWORD });
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe("INVALID_USERNAME");
  });

  it("refuse une adresse factice choisie par le navigateur", async () => {
    const res = await post("/sign-up/email", {
      name: "x", email: `pirate-${RUN}@no-email.invalid`, password: PASSWORD,
    });
    expect(res.status).toBe(400);
    expect(await prisma.user.count({ where: { email: `pirate-${RUN}@no-email.invalid` } })).toBe(0);
  });

  it("les crises restent liées au compte et sont supprimées avec lui", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { username: USERNAME } });
    await prisma.seizure.create({
      data: { userId: user.id, occurredAt: new Date("2026-12-01T07:00:00Z"), timeZone: "Europe/Paris", type: "ABSENCE" },
    });
    await prisma.user.delete({ where: { id: user.id } });
    expect(await prisma.seizure.count({ where: { userId: user.id } })).toBe(0);
  });
});

describe("inscription avec un email (inchangée)", () => {
  it("le compte reste à vérifier : la connexion est refusée tant que l'email n'est pas confirmé", async () => {
    expect((await post("/sign-up/email", { name: "Alice", email: EMAIL, password: PASSWORD })).status).toBe(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } });
    expect(user.emailVerified).toBe(false);
    expect(user.username).toBeNull();

    expect((await post("/sign-in/email", { email: EMAIL, password: PASSWORD })).status).toBe(403);
  });
});

describe("ajout d'un email plus tard", () => {
  const username = `it_${RUN}_m`;
  const newEmail = `it-${RUN}-ajout@test.local`;

  it("l'email n'est enregistré qu'après le clic sur le lien, puis sert à se connecter", async () => {
    await post("/sign-up/email", { name: username, email: "", username, password: PASSWORD });
    const cookie = cookieOf(await post("/sign-in/username", { username, password: PASSWORD }));
    const before = await prisma.user.findUniqueOrThrow({ where: { username } });

    // Demande : rien ne change tant que le lien n'est pas utilisé
    expect((await post("/change-email", { newEmail, callbackURL: "/parametres/compte" }, cookie)).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { username } })).email).toBe(before.email);

    // Même jeton que celui du lien envoyé à la nouvelle adresse
    const { secret } = await auth.$context;
    const token = await createEmailVerificationToken(secret, before.email, newEmail, 3600, {
      requestType: "change-email-verification",
      userId: before.id,
    });
    await auth.handler(new Request(`${BASE_URL}/api/auth/verify-email?token=${token}`));

    const after = await prisma.user.findUniqueOrThrow({ where: { username } });
    expect(after.email).toBe(newEmail);
    expect(after.emailVerified).toBe(true);

    // Connexion possible avec l'email comme avec l'identifiant
    expect((await post("/sign-in/email", { email: newEmail, password: PASSWORD })).status).toBe(200);
    expect((await post("/sign-in/username", { username, password: PASSWORD })).status).toBe(200);

    // Le compte a maintenant un vrai email : /change-email est refusé
    const again = await post("/change-email", { newEmail: `autre-${newEmail}` }, cookie);
    expect(again.status).toBe(403);
    // Huit requêtes avec hachage de mot de passe et latence de Neon : plus que les 5 s par défaut
  }, 30_000);

  it("refuse /change-email pour un compte inscrit avec un email", async () => {
    // EMAIL a été créé non vérifié plus haut ; on le vérifie pour pouvoir se connecter
    await prisma.user.update({ where: { email: EMAIL }, data: { emailVerified: true } });
    const cookie = cookieOf(await post("/sign-in/email", { email: EMAIL, password: PASSWORD }));
    expect((await post("/change-email", { newEmail: `pirate-${RUN}@test.local` }, cookie)).status).toBe(403);
    expect((await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } })).email).toBe(EMAIL);
  }, 15_000);
});
