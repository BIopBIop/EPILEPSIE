// Sans "use server" : utilitaire serveur, jamais exposé comme endpoint.
// Compte de développement partagé par le bouton de connexion de développement (dev-login.ts)
// et par le script de données fictives (prisma/scripts/seed-dev.ts).
import { auth } from "@/features/auth/auth";
import { DEV_USER_EMAIL } from "@/features/auth/dev-login-config";
import { prisma } from "@/lib/prisma";

// Mot de passe public, connu de tous les contributeurs : ce compte est refusé en production
// (voir dev-account-guard.ts).
export const DEV_USER = {
  name: "Dev",
  email: DEV_USER_EMAIL,
  password: "dev-password-local-only",
} as const;

/** Crée le compte de développement s'il n'existe pas, le marque vérifié et renvoie son id. */
export async function ensureDevUser(): Promise<string> {
  const existing = await prisma.user.findUnique({ where: { email: DEV_USER.email } });

  if (!existing) {
    await auth.api.signUpEmail({ body: { ...DEV_USER } });
  }

  // Court-circuite la vérification d'email pour ce compte uniquement
  const user = await prisma.user.update({
    where: { email: DEV_USER.email },
    data: { emailVerified: true },
    select: { id: true },
  });
  return user.id;
}
