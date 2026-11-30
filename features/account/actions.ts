"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { buildAccountExport, type AccountExport } from "@/features/account/export-data";

// Vérifie la session côté serveur : l'identité ne vient jamais du navigateur
async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Non connecté");
  return session;
}

export async function exportMyData(): Promise<AccountExport> {
  const { user } = await requireSession();

  const [seizures, emergencyCard] = await Promise.all([
    prisma.seizure.findMany({
      where: { userId: user.id },
      select: { id: true, date: true, time: true, type: true, duration: true, trigger: true },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    }),
    prisma.emergencyCard.findUnique({
      where: { userId: user.id },
      select: {
        fullName: true, contactName: true, contactPhone: true, epilepsyType: true,
        usualDuration: true, doList: true, dontList: true, medications: true,
        allergies: true, neurologistName: true, neurologistPhone: true,
      },
    }),
  ]);

  return buildAccountExport({ user, seizures, emergencyCard });
}

export async function deleteMyAccount(
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireSession();
  if (!password) return { ok: false, error: "Mot de passe requis." };

  try {
    // Better Auth vérifie le mot de passe de l'utilisateur de la session, puis supprime
    // user, sessions et comptes. Crises et fiche d'urgence partent en cascade (Prisma).
    await auth.api.deleteUser({ body: { password }, headers: await headers() });
    return { ok: true };
  } catch {
    // Message volontairement générique : pas de détail sur la cause de l'échec
    return { ok: false, error: "Mot de passe incorrect." };
  }
}