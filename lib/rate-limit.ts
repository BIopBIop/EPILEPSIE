import { prisma } from "@/lib/prisma";

export type RateLimitRule = {
  /** Nombre maximal d'appels autorisés dans la fenêtre. */
  max: number;
  /** Durée de la fenêtre, en secondes. */
  windowSeconds: number;
};

export const RATE_LIMIT_MESSAGE = "Trop de demandes en peu de temps. Patiente une minute puis réessaie.";

/**
 * Compte un appel de l'action pour l'utilisateur et indique s'il est autorisé.
 *
 * Fenêtre fixe stockée en base (table ActionRateLimit) : le compteur est partagé
 * entre toutes les instances serverless, contrairement à un compteur en mémoire.
 * Une seule requête SQL lit, réinitialise ou incrémente le compteur : deux appels
 * simultanés ne peuvent pas lire la même valeur. L'horloge utilisée est celle de
 * la base, identique pour toutes les instances.
 *
 * `userId` doit venir de la session serveur, jamais du navigateur.
 */
export async function consumeRateLimit(
  userId: string,
  action: string,
  rule: RateLimitRule,
): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "ActionRateLimit" ("userId", "action", "count", "windowStart")
    VALUES (${userId}, ${action}, 1, now())
    ON CONFLICT ("userId", "action") DO UPDATE SET
      "count" = CASE
        WHEN "ActionRateLimit"."windowStart" <= now() - make_interval(secs => ${rule.windowSeconds}::int)
        THEN 1
        ELSE "ActionRateLimit"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "ActionRateLimit"."windowStart" <= now() - make_interval(secs => ${rule.windowSeconds}::int)
        THEN now()
        ELSE "ActionRateLimit"."windowStart"
      END
    RETURNING "count"`;

  return Number(rows[0]?.count) <= rule.max;
}
