"use server";

import { isDevLoginEnabled } from "@/features/auth/dev-login-config";
import { prisma } from "@/lib/prisma";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { runAction } from "@/lib/run-action";
import {
  DEV_STATS_EMAIL_DOMAIN,
  DEV_STATS_USER_PREFIX,
  buildFakeUsers,
} from "@/features/community-stats/dev-seed-data";
import { refreshCommunityStats, type RefreshResult } from "@/features/community-stats/refresh";
import { loadCommunityStatsInput, saveSnapshot } from "@/features/community-stats/repository";

// Outils de DÉVELOPPEMENT des statistiques globales : générer des utilisateurs fictifs et
// recalculer les statistiques sans attendre la tâche planifiée.
// Même garde-fou que la connexion de développement, vérifié ici côté serveur à chaque appel :
// jamais en production (NODE_ENV) et seulement avec ENABLE_DEV_LOGIN=true.

const DISABLED = "Outils de développement désactivés.";

// Comptes fictifs : préfixe d'identifiant ET domaine réservé, pour ne jamais toucher un vrai compte
const FAKE_USERS_WHERE = {
  id: { startsWith: DEV_STATS_USER_PREFIX },
  email: { endsWith: `@${DEV_STATS_EMAIL_DOMAIN}` },
};

export type DevSeedResult = { users: number; consenting: number; seizures: number };

/** Remplace les utilisateurs fictifs par un jeu neuf (crises, traitements, consentements). */
export async function devSeedCommunityUsers(): Promise<ActionResult<DevSeedResult>> {
  return runAction("devSeedCommunityUsers", async () => {
    if (!isDevLoginEnabled()) return fail("unauthenticated", DISABLED);

    const users = buildFakeUsers();
    await prisma.$transaction([
      // Leurs crises, traitements et consentements partent en cascade
      prisma.user.deleteMany({ where: FAKE_USERS_WHERE }),
      prisma.user.createMany({
        data: users.map(({ id, name, email }) => ({ id, name, email, emailVerified: true })),
      }),
      prisma.statsConsent.createMany({
        data: users
          .filter((u) => u.consented !== null)
          .map((u) => ({ userId: u.id, consented: u.consented!, birthYear: u.consented ? u.birthYear : null })),
      }),
      prisma.seizure.createMany({
        data: users.flatMap((u) =>
          u.seizures.map((s) => ({
            userId: u.id,
            occurredAt: s.occurredAt,
            timeZone: "Europe/Paris",
            type: s.type,
            triggers: s.triggers,
          })),
        ),
      }),
      prisma.medication.createMany({
        data: users.flatMap((u) =>
          u.medicationNames.map((name) => ({
            userId: u.id,
            name,
            dose: "1",
            doseUnit: "comprimé(s)",
            frequency: "daily",
            weekDays: [],
            times: ["08:00"],
            startDate: "2026-01-01",
            instructions: "",
          })),
        ),
      }),
    ]);

    return ok({
      users: users.length,
      consenting: users.filter((u) => u.consented === true).length,
      seizures: users.reduce((sum, u) => sum + u.seizures.length, 0),
    });
  });
}

/** Supprime tous les utilisateurs fictifs (et, en cascade, leurs données). */
export async function devRemoveCommunityUsers(): Promise<ActionResult<{ users: number }>> {
  return runAction("devRemoveCommunityUsers", async () => {
    if (!isDevLoginEnabled()) return fail("unauthenticated", DISABLED);
    const { count } = await prisma.user.deleteMany({ where: FAKE_USERS_WHERE });
    return ok({ users: count });
  });
}

/** Recalcule les statistiques globales tout de suite (même calcul que la tâche planifiée). */
export async function devRefreshCommunityStats(): Promise<ActionResult<RefreshResult>> {
  return runAction("devRefreshCommunityStats", async () => {
    if (!isDevLoginEnabled()) return fail("unauthenticated", DISABLED);
    return ok(await refreshCommunityStats({ load: loadCommunityStatsInput, save: saveSnapshot }));
  });
}
