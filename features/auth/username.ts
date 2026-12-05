// Règles de l'inscription par identifiant, partagées par le serveur (auth.ts) et le
// navigateur (AuthForm, affichage du compte). Aucun import serveur ici.

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

// Lettres sans accent, chiffres, point, tiret et tiret bas. Commence par une lettre ou un chiffre.
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]*$/i;

// Identifiants qui pourraient laisser croire à un compte officiel ou technique
const RESERVED_USERNAMES = new Set([
  "admin", "administrateur", "administrator", "root", "system", "systeme", "support",
  "moderateur", "moderator", "staff", "contact", "aide", "help", "info", "dev",
  "api", "null", "undefined", "anonyme", "anonymous", "epilepsie", "calendrier",
]);

// Domaine réservé (RFC 2606) : aucune adresse en .invalid ne peut recevoir d'email.
export const PLACEHOLDER_EMAIL_DOMAIN = "no-email.invalid";

// Better Auth exige un email par compte : les comptes sans email reçoivent une adresse
// factice générée côté serveur, jamais affichée ni utilisée pour envoyer un message.
export function isPlaceholderEmail(email: unknown): boolean {
  return typeof email === "string" && email.trim().toLowerCase().endsWith(`@${PLACEHOLDER_EMAIL_DOMAIN}`);
}

// Email à afficher : null pour un compte inscrit avec un simple identifiant
export function visibleEmail(email: string | null | undefined): string | null {
  return email && !isPlaceholderEmail(email) ? email : null;
}

// Validateur passé au plugin username de Better Auth (la longueur est vérifiée par le plugin)
export function isAllowedUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username) && !RESERVED_USERNAMES.has(username.toLowerCase());
}

// Contrôle complet côté navigateur, avant tout appel réseau. Renvoie un message ou null.
export function usernameProblem(username: string): string | null {
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    return `L'identifiant doit faire entre ${USERNAME_MIN_LENGTH} et ${USERNAME_MAX_LENGTH} caractères.`;
  }
  if (!USERNAME_PATTERN.test(username)) {
    return "L'identifiant ne peut contenir que des lettres sans accent, des chiffres, « . », « - » et « _ », et doit commencer par une lettre ou un chiffre.";
  }
  if (RESERVED_USERNAMES.has(username.toLowerCase())) return "Cet identifiant est réservé. Choisis-en un autre.";
  return null;
}

// Traduction des codes d'erreur Better Auth renvoyés au navigateur
const ERROR_MESSAGES: Record<string, string> = {
  USERNAME_IS_ALREADY_TAKEN: "Cet identifiant est déjà pris. Choisis-en un autre.",
  USERNAME_TOO_SHORT: `L'identifiant doit faire au moins ${USERNAME_MIN_LENGTH} caractères.`,
  USERNAME_TOO_LONG: `L'identifiant doit faire au plus ${USERNAME_MAX_LENGTH} caractères.`,
  INVALID_USERNAME: "Cet identifiant n'est pas accepté. Utilise des lettres sans accent, des chiffres, « . », « - » ou « _ ».",
  INVALID_USERNAME_OR_PASSWORD: "Identifiant ou mot de passe incorrect.",
  INVALID_EMAIL_OR_PASSWORD: "Email ou mot de passe incorrect.",
  INVALID_EMAIL: "Adresse email invalide.",
  PASSWORD_TOO_SHORT: "Le mot de passe doit faire au moins 8 caractères.",
};

export function authErrorMessage(error: { code?: string; message?: string; status?: number }): string {
  if (error.status === 429) return "Trop de tentatives. Patiente un peu avant de réessayer.";
  if (error.code && ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code];
  return error.message || "Une erreur est survenue.";
}
