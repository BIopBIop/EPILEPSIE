import { randomUUID } from "node:crypto";
import { APIError } from "better-auth/api";
import { isPlaceholderEmail, PLACEHOLDER_EMAIL_DOMAIN } from "@/features/auth/username";

type SignUpBody = { email?: unknown; username?: unknown } & Record<string, unknown>;

// Prépare le corps de /sign-up/email avant Better Auth :
// - identifiant sans email : ajoute une adresse factice générée ici, jamais par le navigateur ;
// - adresse factice envoyée par le navigateur : refusée, sinon on pourrait créer un compte
//   « vérifié » sans identifiant ou deviner l'adresse factice d'un autre compte.
// Renvoie le nouveau corps, ou null quand rien ne change.
export function withPlaceholderEmail(
  path: string | undefined,
  body: unknown,
  makeId: () => string = randomUUID,
): SignUpBody | null {
  if (path !== "/sign-up/email" || !body || typeof body !== "object") return null;
  const input = body as SignUpBody;

  if (isPlaceholderEmail(input.email)) {
    throw new APIError("BAD_REQUEST", { message: "Adresse email invalide", code: "INVALID_EMAIL" });
  }

  const hasEmail = typeof input.email === "string" && input.email.trim() !== "";
  if (hasEmail || typeof input.username !== "string") return null;

  return { ...input, email: `${makeId()}@${PLACEHOLDER_EMAIL_DOMAIN}` };
}

// /change-email sert uniquement à ajouter un email à un compte inscrit avec un identifiant.
// Un compte qui a déjà un vrai email ne peut pas en changer ici (pas de confirmation
// depuis l'ancienne adresse), et la nouvelle adresse ne peut pas être une adresse factice.
export function assertEmailChangeAllowed(
  path: string | undefined,
  currentEmail: string | undefined,
  body: unknown,
) {
  if (path !== "/change-email") return;
  if (!isPlaceholderEmail(currentEmail)) {
    throw new APIError("FORBIDDEN", { message: "Ton compte a déjà une adresse email." });
  }
  const newEmail = (body as { newEmail?: unknown } | null | undefined)?.newEmail;
  if (isPlaceholderEmail(newEmail)) {
    throw new APIError("BAD_REQUEST", { message: "Adresse email invalide", code: "INVALID_EMAIL" });
  }
}
