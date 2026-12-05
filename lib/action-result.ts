// Type de résultat unique des Server Actions du calendrier et de la fiche d'urgence.
// Aucune dépendance serveur : importable par les Client Components.
//
// Un refus est renvoyé, jamais levé : Next.js masque le message des erreurs levées
// en production, et une erreur levée pourrait contenir un détail technique.

export type ActionErrorCode =
  | "unauthenticated"
  | "invalid_input"
  | "not_found"
  | "rate_limited"
  | "limit_reached"
  | "internal";

export type ActionError = { code: ActionErrorCode; message: string };

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: ActionError };

// Messages par défaut, en français et sans détail technique
export const ACTION_ERROR_MESSAGES: Record<ActionErrorCode, string> = {
  unauthenticated: "Ta session a expiré. Reconnecte-toi pour continuer.",
  invalid_input: "Certaines informations sont invalides.",
  not_found: "Élément introuvable. Recharge la page.",
  rate_limited: "Trop de demandes en peu de temps. Patiente une minute puis réessaie.",
  limit_reached: "Limite atteinte.",
  internal: "Une erreur est survenue. Réessaie dans quelques instants.",
};

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail<T = never>(code: ActionErrorCode, message?: string): ActionResult<T> {
  return { ok: false, error: { code, message: message ?? ACTION_ERROR_MESSAGES[code] } };
}

// Premier message d'erreur d'un schéma Zod. Les schémas définissent des messages
// en français ; on garde un repli générique si un message manque.
export function firstIssueMessage(error: { issues: { message?: string }[] }): string {
  return error.issues[0]?.message || ACTION_ERROR_MESSAGES.invalid_input;
}
