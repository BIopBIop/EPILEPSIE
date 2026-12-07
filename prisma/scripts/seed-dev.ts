// Données FICTIVES de développement (issue #115) : npm run db:seed (ou npm run db:setup).
//
// Crée le compte de développement (dev@example.com / dev-password-local-only, le même que le
// bouton « Connexion de développement ») et remplace ses crises, rendez-vous et traitements
// par le jeu de dev-seed-data.ts. Relançable sans risque : seules les données de ce compte
// sont supprimées puis recréées.
//
// Garde-fou : refuse toute base qui n'est pas sur la machine (localhost), pour ne jamais écrire
// de données fictives dans la base Neon de production ou de test.
import "dotenv/config";
import { isLocalDatabaseUrl } from "@/lib/database-driver";

// Outil de développement : même comportement que `npm run dev`. L'email de vérification envoyé à
// la création du compte est alors écrit dans le terminal au lieu d'échouer (voir lib/email.ts).
Object.assign(process.env, { NODE_ENV: process.env.NODE_ENV ?? "development" });

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!isLocalDatabaseUrl(url)) {
    throw new Error(
      "DATABASE_URL doit désigner une base locale (localhost) : données fictives refusées sur une base hébergée.",
    );
  }

  // Imports après le contrôle : lib/prisma lit DATABASE_URL à son chargement
  const { prisma } = await import("@/lib/prisma");
  const { ensureDevUser, DEV_USER } = await import("@/features/auth/dev-user");
  const { buildDevSeedData } = await import("@/prisma/scripts/dev-seed-data");

  try {
    const userId = await ensureDevUser();
    const { seizures, appointments, medications } = buildDevSeedData();

    await prisma.$transaction(async (tx) => {
      // Les prises partent en cascade avec les traitements
      await tx.seizure.deleteMany({ where: { userId } });
      await tx.appointment.deleteMany({ where: { userId } });
      await tx.medication.deleteMany({ where: { userId } });

      await tx.seizure.createMany({ data: seizures.map((s) => ({ ...s, userId })) });
      await tx.appointment.createMany({ data: appointments.map((a) => ({ ...a, userId })) });
      for (const { intakes, ...medication } of medications) {
        const { id: medicationId } = await tx.medication.create({
          data: { ...medication, userId },
          select: { id: true },
        });
        await tx.medicationIntake.createMany({
          data: intakes.map((intake) => ({ ...intake, medicationId, userId })),
        });
      }
    });

    console.info(
      [
        "Données fictives prêtes.",
        `  Compte    : ${DEV_USER.email} / ${DEV_USER.password}`,
        `  Contenu   : ${seizures.length} crises, ${appointments.length} rendez-vous, ${medications.length} traitements`,
        "  Connexion : formulaire de /connexion ou bouton « Connexion de développement »",
      ].join("\n"),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
