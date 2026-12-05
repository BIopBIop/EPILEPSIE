import { prisma } from "@/lib/prisma";
import type { AppointmentRepository } from "@/features/appointments/service";

// Accès aux données des rendez-vous. Chaque requête est filtrée par l'utilisateur
// de la session : un rendez-vous d'un autre utilisateur est traité comme inexistant.

export const APPOINTMENT_SELECT = {
  id: true,
  date: true,
  time: true,
  type: true,
  professional: true,
  address: true,
  description: true,
  notes: true,
  questions: true,
  observations: true,
  reminder: true,
} as const;

// Code Prisma « enregistrement introuvable » levé par update quand le filtre ne correspond à rien
function isRecordNotFound(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "P2025";
}

export const prismaAppointmentRepository: AppointmentRepository = {
  countByUser(userId) {
    return prisma.appointment.count({ where: { userId } });
  },

  create(userId, data) {
    return prisma.appointment.create({ data: { userId, ...data }, select: APPOINTMENT_SELECT });
  },

  async updateOwned(userId, id, data) {
    try {
      return await prisma.appointment.update({
        where: { id, userId },
        data,
        select: APPOINTMENT_SELECT,
      });
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  },

  async deleteOwned(userId, id) {
    const { count } = await prisma.appointment.deleteMany({ where: { id, userId } });
    return count > 0;
  },
};

// Rendez-vous de l'utilisateur, du plus ancien au plus récent
export function listAppointments(userId: string) {
  return prisma.appointment.findMany({
    where: { userId },
    select: APPOINTMENT_SELECT,
    orderBy: [{ date: "asc" }, { time: "asc" }],
  });
}

// Prochains rendez-vous à partir d'une date (AAAA-MM-JJ), pour le résumé du calendrier
export function listAppointmentsFrom(userId: string, fromDate: string, take: number) {
  return prisma.appointment.findMany({
    where: { userId, date: { gte: fromDate } },
    select: APPOINTMENT_SELECT,
    orderBy: [{ date: "asc" }, { time: "asc" }],
    take,
  });
}
