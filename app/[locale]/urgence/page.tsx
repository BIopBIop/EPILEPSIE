import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Layout";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import EmergencyCardView from "@/features/emergency/EmergencyCardView";
import EmergencyGuide from "@/features/emergency/EmergencyGuide";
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
        <div className="flex w-full max-w-[190mm] flex-wrap gap-3 print:hidden">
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
      <div className="flex w-full max-w-[190mm] flex-wrap gap-3 print:hidden">
        <PrintButton />
        <ButtonLink href="/urgence/modifier" variant="secondary" icon="pencil">
          {t.common.edit}
        </ButtonLink>
      </div>
      <EmergencyCardView card={card} i18n={i18n} />
    </>
  );
}

export default async function UrgencePage() {
  const { t } = await getI18n();
  return (
    <Container width="lg" className="flex flex-col items-center gap-6 py-10 print:p-0">
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.common.loading}</p>}>
        <EmergencyContent />
      </Suspense>
      {/* Rappel des gestes pour un témoin : affiché à l'écran, jamais imprimé */}
      <EmergencyGuide showFullLink={false} className="w-full print:hidden" />
    </Container>
  );
}
