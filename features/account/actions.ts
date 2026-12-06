"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/features/auth/auth";
import { DEV_USER_EMAIL } from "@/features/auth/dev-login-config";
import { prisma } from "@/lib/prisma";
import { listAppointments } from "@/features/appointments/repository";
import { listSeizures } from "@/features/calendar/repository";
import { listAllIntakes, listMedications } from "@/features/medications/repository";
import { getStatsConsent } from "@/features/community-stats/repository";
import { buildAccountExport, type AccountExport } from "@/features/account/export-data";
import { validateEmail, validateName, validatePasswordChange } from "@/features/account/validate";
import { isPlaceholderEmail } from "@/features/auth/username";
import { consumeRateLimit } from "@/lib/rate-limit";
import { ADD_EMAIL_RATE_LIMIT } from "@/features/account/limits";
import { isLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/lib/i18n/config";

// Résultat renvoyé au navigateur : uniquement un statut et un message lisible,
// jamais d'objet utilisateur, de session ou de détail technique.
export type ActionResult = { ok: true } | { ok: false; error: string };

const ACCOUNT_PATH = "/parametres/compte";

// Vérifie la session côté serveur : l'identité ne vient jamais du navigateur
async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Non connecté");
  return session;
}

export async function exportMyData(): Promise<AccountExport> {
  const { user } = await requireSession();

  const [seizures, appointments, medications, medicationIntakes, emergencyCard, statsConsent] = await Promise.all([
    listSeizures(user.id),
    listAppointments(user.id),
    listMedications(user.id),
    listAllIntakes(user.id),
    prisma.emergencyCard.findUnique({
      where: { userId: user.id },
      select: {
        fullName: true, contactName: true, contactPhone: true, epilepsyType: true,
        usualDuration: true, doList: true, dontList: true, medications: true,
        allergies: true, neurologistName: true, neurologistPhone: true,
      },
    }),
    getStatsConsent(user.id),
  ]);

  return buildAccountExport({
    user, seizures, appointments, medications, medicationIntakes, emergencyCard, statsConsent,
  });
}

export async function updateMyProfile(input: { name: string }): Promise<ActionResult> {
  await requireSession();
  // Seul le nom est lu : un email, un userId ou tout autre champ injecté est ignoré
  const name = validateName(input?.name);
  if (!name.ok) return name;

  try {
    // Better Auth modifie l'utilisateur de la session (cookie), jamais un autre compte
    await auth.api.updateUser({ body: { name: name.value }, headers: await headers() });
  } catch {
    return { ok: false, error: "Impossible d'enregistrer tes informations. Réessaie." };
  }
  revalidatePath(ACCOUNT_PATH);
  return { ok: true };
}

// Compte inscrit avec un identifiant : envoie un lien de confirmation à la nouvelle adresse.
// L'email n'est enregistré (et vérifié) qu'au clic sur ce lien. Réponse identique que
// l'adresse soit libre ou déjà utilisée : rien ne révèle l'existence d'un autre compte.
export async function addMyEmail(input: { email: string }): Promise<ActionResult> {
  const { user } = await requireSession();
  if (!isPlaceholderEmail(user.email)) return { ok: false, error: "Ton compte a déjà une adresse email." };

  const email = validateEmail(input?.email);
  if (!email.ok) return email;

  // Chaque demande envoie un email : limite par utilisateur (les appels auth.api.* ne
  // passent pas par la limite HTTP de Better Auth)
  if (!(await consumeRateLimit(user.id, "addEmail", ADD_EMAIL_RATE_LIMIT))) {
    return { ok: false, error: "Trop de demandes. Réessaie dans une heure." };
  }

  try {
    await auth.api.changeEmail({
      body: { newEmail: email.value, callbackURL: ACCOUNT_PATH },
      headers: await headers(),
    });
  } catch {
    return { ok: false, error: "Impossible d'envoyer le lien de confirmation. Réessaie." };
  }
  return { ok: true };
}

export async function changeMyPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ActionResult> {
  const { user } = await requireSession();
  const passwords = validatePasswordChange(input);
  if (!passwords.ok) return passwords;

  // Le mot de passe du compte de développement est connu de devLogin : il ne doit pas changer
  if (user.email === DEV_USER_EMAIL) {
    return { ok: false, error: "Le mot de passe du compte de développement ne peut pas être modifié." };
  }

  const requestHeaders = await headers();
  try {
    // Better Auth vérifie l'ancien mot de passe avant d'enregistrer le nouveau.
    // Pas de revokeOtherSessions ici : cette option supprime aussi la session courante et
    // en crée une nouvelle, mais la page réaffichée dans la réponse de la Server Action lit
    // encore l'ancien cookie dans headers() et redirigerait vers /connexion.
    await auth.api.changePassword({
      body: { ...passwords.value, revokeOtherSessions: false },
      headers: requestHeaders,
    });
  } catch {
    // Message volontairement générique : pas de détail sur la cause de l'échec
    return { ok: false, error: "Mot de passe actuel incorrect." };
  }

  try {
    // Déconnecte les autres appareils et garde la session courante (cookie inchangé)
    await auth.api.revokeOtherSessions({ headers: requestHeaders });
  } catch {
    return { ok: false, error: "Mot de passe modifié, mais la déconnexion de tes autres appareils a échoué." };
  }
  return { ok: true };
}

export async function deleteMyAccount(password: string): Promise<ActionResult> {
  await requireSession();
  if (typeof password !== "string" || !password) return { ok: false, error: "Mot de passe requis." };

  try {
    // Better Auth vérifie le mot de passe de l'utilisateur de la session, puis supprime
    // user, sessions et comptes. Crises, rendez-vous, traitements, prises et fiche
    // d'urgence partent en cascade (Prisma).
    await auth.api.deleteUser({ body: { password }, headers: await headers() });
    return { ok: true };
  } catch {
    // Message volontairement générique : pas de détail sur la cause de l'échec
    return { ok: false, error: "Mot de passe incorrect." };
  }
}

// Langue de l'interface, choisie dans le pied de page ou dans la gestion du compte.
// Toujours enregistrée dans le cookie de langue (cet appareil) ; pour un compte connecté,
// aussi dans le compte, pour être retrouvée à chaque connexion (voir le hook after de auth.ts).
export async function changeLanguage(locale: string): Promise<ActionResult> {
  if (!isLocale(locale)) return { ok: false, error: "Langue non prise en charge." };

  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });

  const session = await auth.api.getSession({ headers: await headers() });
  if (session) {
    try {
      // Filtré par l'utilisateur de la session : seul son propre compte est modifié
      await prisma.user.update({ where: { id: session.user.id }, data: { locale } });
    } catch {
      return { ok: false, error: "Impossible d'enregistrer la langue dans ton compte. Réessaie." };
    }
  }
  return { ok: true };
}
