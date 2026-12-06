"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { isDevLoginEnabled } from "@/features/auth/dev-login-config";
import { DEV_USER, ensureDevUser } from "@/features/auth/dev-user";

export async function devLogin() {
  // Garde-fou côté serveur : la vérification ne dépend jamais du client
  if (!isDevLoginEnabled()) throw new Error("Connexion de développement désactivée");

  await ensureDevUser();

  await auth.api.signInEmail({
    body: { email: DEV_USER.email, password: DEV_USER.password },
    headers: await headers(),
  });
}
