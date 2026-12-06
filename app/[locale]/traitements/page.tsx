import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold">{tr.title}</h1>
        <p className="max-w-prose text-zinc-700 dark:text-zinc-300">{tr.intro}</p>
        {t.information.frenchOnly && (
          <p className="max-w-prose text-sm text-zinc-600 dark:text-zinc-400">{t.information.frenchOnly}</p>
        )}
      </header>

      {pendingReview && (
        <p className="rounded-lg border border-zinc-400 p-4 text-sm dark:border-zinc-500">
          {tr.devPreview}
        </p>
      )}

      <div className="space-y-4">
        {TREATMENTS.map((treatment) => (
          <TreatmentCard key={treatment.id} treatment={treatment} />
        ))}
      </div>

      <p className="text-xs text-zinc-600 dark:text-zinc-400">{tr.disclaimer}</p>
    </div>
  );
}