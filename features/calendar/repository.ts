import { prisma } from "@/lib/prisma";
import type { SeizureData } from "@/features/calendar/schemas";
import type { SeizureRepository } from "@/features/calendar/service";

// Accès aux données des crises. Chaque requête est filtrée par l'utilisateur
// de la session : une crise d'un autre utilisateur est traitée comme inexistante.

const SEIZURE_SELECT = {
  id: true,
  date: true,
  time: true,
  type: true,
  duration: true,
  durationSeconds: true,
  trigger: true,
} as const;

// Code Prisma « enregistrement introuvable » levé par update quand le filtre ne correspond à rien
function isRecordNotFound(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "P2025";
}

export const prismaSeizureRepository: SeizureRepository = {
  countByUser(userId) {
    return prisma.seizure.count({ where: { userId } });
  },

  create(userId, data: SeizureData) {
    return prisma.seizure.create({ data: { userId, ...data }, select: SEIZURE_SELECT });
  },

  async updateOwned(userId, id, data) {
    try {
      return await prisma.seizure.update({ where: { id, userId }, data, select: SEIZURE_SELECT });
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
