import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Layout";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import EmergencyCardForm from "@/features/emergency/EmergencyCardForm";
import { getI18n } from "@/lib/i18n/server";

async function EditContent() {
  const [session, { t }] = await Promise.all([auth.api.getSession({ headers: await headers() }), getI18n()]);
  if (!session) redirect("/connexion");

  const card = await prisma.emergencyCard.findUnique({
    where: { userId: session.user.id },
    select: {
      fullName: true, contactName: true, contactPhone: true, epilepsyType: true,
      usualDuration: true, doList: true, dontList: true, medications: true,
      allergies: true, neurologistName: true, neurologistPhone: true,
    },
  });

  return (
    <EmergencyCardForm
      initial={
        card ?? {
          fullName: session.user.name ?? "", contactName: "", contactPhone: "",
          // Gestes proposés par défaut dans la langue de l'utilisateur, modifiables
          epilepsyType: "", usualDuration: "", doList: t.emergency.defaultDoList,
          dontList: t.emergency.defaultDontList, medications: "", allergies: "",
          neurologistName: "", neurologistPhone: "",
        }
      }
    />
  );
}

export default async function EditEmergencyPage() {
  const { t } = await getI18n();
  return (
    <Container className="flex justify-center py-10">
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.common.loading}</p>}>
        <EditContent />
      </Suspense>
    </Container>
  );
}