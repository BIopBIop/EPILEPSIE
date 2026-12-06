import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import EmergencyCardView from "@/features/emergency/EmergencyCardView";
import LoginPrompt from "@/features/emergency/LoginPrompt";
import PrintButton from "@/features/emergency/PrintButton";
import { BLANK_EMERGENCY_CARD } from "@/features/emergency/types";
import { getI18n } from "@/lib/i18n/server";

async function EmergencyContent() {
  const [session, i18n] = await Promise.all([auth.api.getSession({ headers: await headers() }), getI18n()]);
  const { t } = i18n;

  // Visiteur : fiche vierge à imprimer, aucune donnée personnelle chargée
  if (!session) {
    return (
      <>
        <LoginPrompt />
        <div className="flex gap-3 print:hidden">
          <PrintButton />
        </div>
        <EmergencyCardView
          // Gestes par défaut dans la langue du visiteur
          card={{ ...BLANK_EMERGENCY_CARD, doList: t.emergency.defaultDoList, dontList: t.emergency.defaultDontList }}
          blank
          i18n={i18n}
        />
      </>
    );
  }

  const card = await prisma.emergencyCard.findUnique({ where: { userId: session.user.id } });
  if (!card) redirect("/urgence/modifier");

  return (
    <>
      <div className="flex gap-3 print:hidden">
        <PrintButton />
        <Link href="/urgence/modifier" className="rounded border px-4 py-2">
          {t.common.edit}
        </Link>
      </div>
      <EmergencyCardView card={card} i18n={i18n} />
    </>
  );
}

export default async function UrgencePage() {
  const { t } = await getI18n();
  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <Suspense fallback={<p>{t.common.loading}</p>}>
        <EmergencyContent />
      </Suspense>
    </div>
  );
}