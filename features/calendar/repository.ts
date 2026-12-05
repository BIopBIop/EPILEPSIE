import { prisma } from "@/lib/prisma";
import type { SeizureData } from "@/features/calendar/schemas";
import { toSeizure } from "@/features/calendar/seizure";
import type { SeizureRepository } from "@/features/calendar/service";
import type { Seizure } from "@/features/calendar/types";

// Accès aux données des crises. Chaque requête est filtrée par l'utilisateur
// de la session : une crise d'un autre utilisateur est traitée comme inexistante.

// Champs structurés uniquement : les anciennes colonnes texte (legacy*) ne sont jamais lues
const SEIZURE_SELECT = {
  id: true,
  occurredAt: true,
  timeZone: true,
  type: true,
  durationSeconds: true,
  triggers: true,
  notes: true,
} as const;

// Une ligne écrite par l'ancien code après la migration n'a pas encore de valeurs structurées
// tant que la conversion n'a pas été relancée (pnpm run prisma:verifier-crises -- --convertir).
// Elle est ignorée plutôt que de faire échouer la page.
const CONVERTED = { occurredAt: { not: null }, timeZone: { not: null }, type: { not: null } } as const;

type SeizureRow = {
  id: string;
  occurredAt: Date | null;
  timeZone: string | null;
  type: SeizureData["type"] | null;
  durationSeconds: number | null;
  triggers: SeizureData["triggers"];
  notes: string | null;
};

function rowToSeizure(row: SeizureRow): Seizure {
  if (row.occurredAt === null || row.timeZone === null || row.type === null) {
    // Impossible avec le filtre CONVERTED ou une ligne écrite par l'application
    throw new Error("Crise non convertie");
  }
  return toSeizure({ ...row, occurredAt: row.occurredAt, timeZone: row.timeZone, type: row.type });
}

// Une modification remet à null les anciennes colonnes : elles ne décrivent plus la crise
// (voir prisma/README.md, retour arrière de la migration 20261209120000_structure_seizures).
const CLEAR_LEGACY = {
  legacyDate: null,
  legacyTime: null,
  legacyType: null,
  legacyDuration: null,
  legacyTrigger: null,
} as const;

// Code Prisma « enregistrement introuvable » levé par update quand le filtre ne correspond à rien
function isRecordNotFound(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "P2025";
}

// Crises de l'utilisateur, de la plus ancienne à la plus récente
export async function listSeizures(userId: string): Promise<Seizure[]> {
  const rows = await prisma.seizure.findMany({
    where: { userId, ...CONVERTED },
    select: SEIZURE_SELECT,
    orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
  });
  return rows.map(rowToSeizure);
}

export const prismaSeizureRepository: SeizureRepository = {
  countByUser(userId) {
    return prisma.seizure.count({ where: { userId } });
  },

  async create(userId, data: SeizureData) {
    const row = await prisma.seizure.create({ data: { userId, ...data }, select: SEIZURE_SELECT });
    return rowToSeizure(row);
  },

  async updateOwned(userId, id, data) {
    try {
      const row = await prisma.seizure.update({
        where: { id, userId },
        data: { ...data, ...CLEAR_LEGACY },
        select: SEIZURE_SELECT,
      });
      return rowToSeizure(row);
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  },

  async deleteOwned(userId, id) {
    const { count } = await prisma.seizure.deleteMany({ where: { id, userId } });
    return count > 0;
  },
};
