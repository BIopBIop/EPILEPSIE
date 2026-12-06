import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { Page } from "@/components/ui/Layout";
import TreatmentCard from "@/features/information/TreatmentCard";
import { TREATMENTS } from "@/features/information/traitements";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.information.treatments.title, description: t.information.treatments.metaDescription };
}

export default async function TraitementsPage() {
  const pendingReview = TREATMENTS.some((treatment) => treatment.medicalReview === null);

  // Garde-fou : tant qu'une fiche n'est pas relue par un professionnel de santé,
  // la page reste visible en développement mais n'existe pas en production.
  if (pendingReview && process.env.NODE_ENV === "production") notFound();
  const { t } = await getI18n();
  const tr = t.information.treatments;

  return (
    <Page
      width="md"
      title={tr.title}
      intro={tr.intro}
      headerExtra={t.information.frenchOnly && <p className="text-sm text-ink-muted">{t.information.frenchOnly}</p>}
    >
      {pendingReview && <Alert tone="warning">{tr.devPreview}</Alert>}

      <div className="space-y-4">
        {TREATMENTS.map((treatment) => (
          <TreatmentCard key={treatment.id} treatment={treatment} />
        ))}
      </div>

      <p className="text-xs text-ink-subtle">{tr.disclaimer}</p>
    </Page>
  );
}
