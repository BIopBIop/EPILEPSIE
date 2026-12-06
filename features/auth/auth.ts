import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";
import { sendEmailInBackground } from "@/lib/email";
import { nextCookies } from "better-auth/next-js";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { username } from "better-auth/plugins";
import { assertNotDevAccount } from "@/features/auth/dev-account-guard";
import { assertEmailChangeAllowed, withPlaceholderEmail } from "@/features/auth/username-signup";
import { emailLocale, localizedEmail } from "@/features/auth/email-i18n";
import { isLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/lib/i18n/config";
import {
  isAllowedUsername,
  isPlaceholderEmail,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from "@/features/auth/username";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // Compte de développement refusé en production (connexion, inscription, réinitialisation)
      assertNotDevAccount(ctx.path, ctx.body);
      // Inscription par identifiant : adresse factice générée ici, jamais par le navigateur
      const body = withPlaceholderEmail(ctx.path, ctx.body);
      if (body) return { context: { body } };
      // Ajout d'un email : réservé aux comptes inscrits avec un identifiant
      if (ctx.path === "/change-email") {
        const session = await getSessionFromCtx(ctx);
        assertEmailChangeAllowed(ctx.path, session?.user.email, ctx.body);
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      // Connexion réussie (identifiant, email, lien de vérification) : la langue enregistrée
      // dans le compte s'applique sur cet appareil, même si le navigateur est dans une autre
      // langue. Sans langue enregistrée, le cookie actuel (ou la langue du navigateur) reste.
      const locale = ctx.context.newSession?.user.locale;
      if (isLocale(locale)) {
        ctx.setCookie(LOCALE_COOKIE, locale, {
          path: "/",
          maxAge: LOCALE_COOKIE_MAX_AGE,
          sameSite: "lax",
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
        });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        // Un compte sans email n'a rien à vérifier : il est utilisable tout de suite.
        // L'adresse factice ne peut venir que de withPlaceholderEmail (le navigateur est refusé).
        before: async (user) =>
          isPlaceholderEmail(user.email) ? { data: { ...user, emailVerified: true } } : undefined,
      },
    },
  },
  // Limite de débit par IP et par route sur /api/auth/*. Les compteurs sont en base
  // (table rateLimit) : en mémoire, chaque instance serverless aurait les siens.
  // Désactivée seulement avec `next dev` (développement local et tests e2e).
  // Les appels serveur auth.api.* ne passent pas par cette limite.
  rateLimit: {
    enabled: process.env.NODE_ENV !== "development",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      // 5 tentatives de connexion par minute et par IP : la 6e reçoit une réponse 429
      "/sign-in/*": { window: 60, max: 5 },
      // Sans la barrière de l'email, on limite les créations de compte : 10 par heure et par IP
      "/sign-up/email": { window: 60 * 60, max: 10 },
      // Vérification en direct de l'identifiant : évite l'énumération massive des comptes
      "/is-username-available": { window: 60, max: 30 },
    },
  },
  user: {
    // Langue choisie dans la gestion du compte. input: false : ni l'inscription ni
    // updateUser ne la reçoivent du navigateur, seule l'action changeLanguage l'écrit.
    additionalFields: {
      locale: { type: "string", required: false, input: false },
    },
    // Suppression de compte confirmée par mot de passe (voir features/account/actions.ts)
    deleteUser: { enabled: true },
    // Ajout d'un email plus tard par un compte sans email (voir addMyEmail, features/account).
    // Le lien part vers la nouvelle adresse ; l'email n'est enregistré qu'au clic.
    changeEmail: { enabled: true },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 h
    sendResetPassword: async ({ user, url }, request) => {
      // Compte sans email : aucune adresse réelle, rien à envoyer
      if (isPlaceholderEmail(user.email)) return;
      // Pas de await : évite de révéler par le temps de réponse si l'email existe.
      // Un échec est journalisé (sans adresse ni lien) par sendEmailInBackground.
      // Langue : celle du compte, sinon celle de la requête (voir email-i18n.ts).
      sendEmailInBackground(
        {
          to: user.email,
          ...localizedEmail("resetPassword", emailLocale(user, request), user.name, url),
        },
        "réinitialisation du mot de passe",
      );
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // renvoie le lien si un compte non vérifié tente de se connecter
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }, request) => {
      if (isPlaceholderEmail(user.email)) return;
      sendEmailInBackground(
        {
          to: user.email,
          ...localizedEmail("verifyEmail", emailLocale(user, request), user.name, url),
        },
        "vérification de l'adresse email",
      );
    },
  },
  plugins: [
    // Inscription et connexion avec un simple identifiant (sans email). Identifiant
    // enregistré en minuscules : la casse n'est pas prise en compte.
    username({
      minUsernameLength: USERNAME_MIN_LENGTH,
      maxUsernameLength: USERNAME_MAX_LENGTH,
      usernameValidator: isAllowedUsername,
    }),
    nextCookies(), // doit rester le dernier plugin
  ],
});