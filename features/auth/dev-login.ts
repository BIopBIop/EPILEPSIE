"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import {
  DEV_DB_NOT_READY,
  DEV_DB_UNREACHABLE,
  DEV_LOGIN_DISABLED,
  isDevLoginEnabled,
} from "@/features/auth/dev-login-config";
import { DEV_USER, ensureDevUser } from "@/features/auth/dev-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";

// Codes d'erreur Prisma et réseau d'une base arrêtée ou injoignable
const UNREACHABLE_CODES = new Set(["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "P1001", "P1002", "P1003"]);
// Table ou colonne absente : migrations non appliquées
const NOT_READY_CODES = new Set(["P2021", "P2022"]);

function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const { code, cause } = error as { code?: unknown; cause?: unknown };
  if (typeof code === "string") return code;
  return cause === undefined ? undefined : errorCode(cause);
}

export async function devLogin(): Promise<ActionResult> {
  // Garde-fou côté serveur : la vérification ne dépend jamais du client
  if (!isDevLoginEnabled()) return fail("unauthenticated", DEV_LOGIN_DISABLED);

  try {
    await ensureDevUser();

    await auth.api.signInEmail({
      body: { email: DEV_USER.email, password: DEV_USER.password },
      headers: await headers(),
    });
    return ok(null);
  } catch (error) {
    const code = errorCode(error);
    // Journal sans le message d'origine : seulement le type et le code de l'erreur
    console.error(
      `[devLogin] échec : ${error instanceof Error ? error.name : typeof error}${code ? ` (${code})` : ""}`,
    );
    if (code && UNREACHABLE_CODES.has(code)) return fail("internal", DEV_DB_UNREACHABLE);
    if (code && NOT_READY_CODES.has(code)) return fail("internal", DEV_DB_NOT_READY);
    return fail("internal");
  }
}
