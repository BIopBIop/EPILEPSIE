import { formatDate } from "@/features/information/format";
import type { Treatment } from "@/features/information/types";
import { getI18n } from "@/lib/i18n/server";

// Fiche rédigée en français et soumise à relecture médicale : son contenu n'est pas traduit
// (une traduction devrait être relue à son tour). Seule l'interface autour change de langue.
export default async function TreatmentCard({ treatment }: { treatment: Treatment }) {
  const { medicalReview } = treatment;
  const { t, format, intlLocale } = await getI18n();
  const tr = t.information.treatments;
  const date = (key: string) => formatDate(key, intlLocale);

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <h2 lang="fr" className="text-xl font-semibold">{treatment.name}</h2>

      <p lang="fr" className="text-sm text-zinc-800 dark:text-zinc-200">{treatment.summary}</p>
      <p lang="fr" className="text-sm text-zinc-700 dark:text-zinc-300">{treatment.context}</p>

      <div>
        <h3 className="text-sm font-semibold">{tr.sources}</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
          {treatment.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline"
              >
                <span lang="fr">{source.label}</span>
                <span className="sr-only">{t.information.newTab}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-zinc-600 dark:text-zinc-400">
        {format(tr.sourcesVerified, { date: date(treatment.verifiedAt) })}{" "}
        {medicalReview
          ? format(tr.reviewedBy, { reviewer: medicalReview.reviewer, date: date(medicalReview.reviewedAt) })
          : tr.reviewPending}
      </p>
    </article>
  );
}