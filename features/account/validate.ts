// Validation des entrées de la page « Gestion du compte ».
// Utilisée côté serveur par les Server Actions (contrôle de référence) et côté client
// pour afficher l'erreur avant l'envoi. Aucune dépendance serveur : importable partout.

import { isPlaceholderEmail } from "@/features/auth/username";

export const NAME_MAX_LENGTH = 50;
// Alignés sur Better Auth : minPasswordLength dans features/auth/auth.ts, maximum par défaut.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

type Validation<T> = { ok: true; value: T } | { ok: false; error: string };

// Caractères de contrôle (retours à la ligne, tabulations, etc.) : refusés dans le nom.
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export function validateName(input: unknown): Validation<string> {
  if (typeof input !== "string") return { ok: false, error: "Nom invalide." };
  const name = input.trim();
  if (!name) return { ok: false, error: "Le nom ne peut pas être vide." };
  if (name.length > NAME_MAX_LENGTH) {
    return { ok: false, error: `Le nom ne doit pas dépasser ${NAME_MAX_LENGTH} caractères.` };
  }
  if (CONTROL_CHARS.test(name)) return { ok: false, error: "Le nom contient des caractères non autorisés." };
  return { ok: true, value: name };
}

export const EMAIL_MAX_LENGTH = 254;
// Contrôle simple : Better Auth refait une validation complète, et seul le clic sur le
// lien reçu prouve que l'adresse existe.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(input: unknown): Validation<string> {
  if (typeof input !== "string") return { ok: false, error: "Adresse email invalide." };
  const email = input.trim().toLowerCase();
  if (!email) return { ok: false, error: "Saisis ton adresse email." };
  if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email) || isPlaceholderEmail(email)) {
    return { ok: false, error: "Adresse email invalide." };
  }
  return { ok: true, value: email };
}

export type PasswordChange = { currentPassword: string; newPassword: string };

export function validatePasswordChange(input: unknown): Validation<PasswordChange> {
  const { currentPassword, newPassword } = (input ?? {}) as Record<string, unknown>;
  if (typeof currentPassword !== "string" || !currentPassword) {
    return { ok: false, error: "Saisis ton mot de passe actuel." };
  }
  if (currentPassword.length > PASSWORD_MAX_LENGTH) {
    return { ok: false, error: "Mot de passe actuel incorrect." };
  }
  if (typeof newPassword !== "string" || newPassword.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `Le nouveau mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`,
    };
  }
  if (newPassword.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      error: `Le nouveau mot de passe ne doit pas dépasser ${PASSWORD_MAX_LENGTH} caractères.`,
    };
  }
  if (newPassword === currentPassword) {
    return { ok: false, error: "Le nouveau mot de passe doit être différent de l'actuel." };
  }
  return { ok: true, value: { currentPassword, newPassword } };
}
