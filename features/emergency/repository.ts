import { prisma } from "@/lib/prisma";
import type { EmergencyCardRepository } from "@/features/emergency/service";

// Accès aux données de la fiche d'urgence : une seule fiche par utilisateur (userId unique)
export const prismaEmergencyCardRepository: EmergencyCardRepository = {
  async save(userId, data) {
    await prisma.emergencyCard.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  },
};
