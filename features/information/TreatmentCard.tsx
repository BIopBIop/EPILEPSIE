import { cardClasses } from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/components/ui/cn";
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
    <article className={cn(cardClasses(), "flex flex-col gap-4")}>
      <div className="flex items-center gap-3">
        <IconTile name="pill" tone="orange" size="sm" />
        <h2 lang="fr" className="text-xl font-semibold text-ink">{treatment.name}</h2>
      </div>

      <p lang="fr" className="text-sm leading-6 text-ink">{treatment.summary}</p>
      <p lang="fr" className="text-sm leading-6 text-ink-muted">{treatment.context}</p>

      <div>
        <h3 className="text-sm font-semibold text-ink">{tr.sources}</h3>
        <ul className="mt-2 space-y-1.5 text-sm">
          {treatment.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-brand-text underline underline-offset-4 hover:text-ink"
              >
                <span lang="fr">{source.label}</span>
                <Icon name="external" />
                <span className="sr-only">{t.information.newTab}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <p className="border-t border-line pt-3 text-xs text-ink-subtle">
        {format(tr.sourcesVerified, { date: date(treatment.verifiedAt) })}{" "}
        {medicalReview
          ? format(tr.reviewedBy, { reviewer: medicalReview.reviewer, date: date(medicalReview.reviewedAt) })
          : tr.reviewPending}
      </p>
    </article>
  );
}
