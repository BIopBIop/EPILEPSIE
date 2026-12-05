import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_TIME_ZONE, localDateTime } from "@/lib/time-zone";
import { SNAPSHOT_RETENTION_DAYS } from "@/features/community-stats/options";
import type {
  CommunityStatsInput,
  CommunityStatsSnapshot,
} from "@/features/community-stats/types";

// Accès aux données des statistiques globales. Serveur uniquement.

const DAY_MS = 86_400_000;

// ─── Consentement ─────────────────────────────────────────────────────────────

export type StatsConsentState = { consented: boolean; birthYear: number | null } | null;

// Choix de l'utilisateur de la session ; null si la question n'a jamais reçu de réponse
export async function getStatsConsent(userId: string): Promise<StatsConsentState> {
  return prisma.statsConsent.findUnique({ where: { userId }, select: { consented: true, birthYear: true } });
}

// Enregistre le choix. Un refus ou un retrait efface l'année de naissance.
export async function saveStatsConsent(userId: string, consented: boolean, birthYear: number | null) {
  const data = { consented, birthYear: consented ? birthYear : null };
  await prisma.statsConsent.upsert({ where: { userId }, create: { userId, ...data }, update: data });
}

// ─── Calcul ───────────────────────────────────────────────────────────────────

/**
 * Données des seuls utilisateurs ayant consenti au moment du calcul : un retrait est donc
 * pris en compte au calcul suivant. Seuls les champs utiles sont lus (ni identifiant, ni
 * nom, ni email, ni notes) et l'ordre des participants ne permet de retrouver personne.
 */
export async function loadCommunityStatsInput(now = new Date()): Promise<CommunityStatsInput> {
  const today = localDateTime(now, DEFAULT_TIME_ZONE).date;
  const [registeredUsers, consents] = await Promise.all([
    prisma.user.count(),
    prisma.statsConsent.findMany({
      where: { consented: true },
      select: {
        birthYear: true,
        user: {
          select: {
            seizures: {
              // Lignes converties uniquement (voir features/calendar/repository.ts)
              where: { occurredAt: { not: null }, timeZone: { not: null }, type: { not: null } },
              select: { occurredAt: true, timeZone: true, type: true, triggers: true },
            },
            // Traitements en cours : non archivés et sans date de fin passée
            medications: {
              where: { archivedAt: null, OR: [{ endDate: null }, { endDate: { gte: today } }] },
              select: { name: true },
            },
          },
        },
      },
    }),
  ]);

  return {
    registeredUsers,
    participants: consents.map(({ birthYear, user }) => ({
      birthYear,
      medicationNames: user.medications.map((m) => m.name),
      seizures: user.seizures.map((s) => ({
        occurredAt: s.occurredAt!,
        timeZone: s.timeZone!,
        type: s.type!,
        triggers: s.triggers,
      })),
    })),
  };
}

function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Enregistre l'instantané du jour : un second calcul le même jour remplace le premier
 * (pas de doublon). Les instantanés de plus de SNAPSHOT_RETENTION_DAYS jours sont supprimés.
 */
export async function saveSnapshot(snapshot: CommunityStatsSnapshot, now = new Date()) {
  const day = utcDay(now);
  const data = {
    computedAt: now,
    contributors: snapshot.contributors,
    data: snapshot as unknown as Prisma.InputJsonValue,
  };
  await prisma.$transaction([
    prisma.communityStatsSnapshot.upsert({ where: { day }, create: { day, ...data }, update: data }),
    prisma.communityStatsSnapshot.deleteMany({
      where: { day: { lt: utcDay(new Date(now.getTime() - SNAPSHOT_RETENTION_DAYS * DAY_MS)) } },
    }),
  ]);
  return day;
}

// Dernier instantané publié, null s'il n'y en a pas encore
export async function getLatestSnapshot(): Promise<CommunityStatsSnapshot | null> {
  const row = await prisma.communityStatsSnapshot.findFirst({
    orderBy: { computedAt: "desc" },
    select: { data: true },
  });
  const data = row?.data as CommunityStatsSnapshot | undefined;
  return data?.version === 1 ? data : null;
}
