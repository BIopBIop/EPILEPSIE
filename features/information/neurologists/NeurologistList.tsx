import Icon from "@/components/ui/Icon";
import { formatPhone } from "@/features/information/neurologists/search";
import type { Neurologist, PracticeSite } from "@/features/information/neurologists/types";
import { getI18n } from "@/lib/i18n/server";

// Liste des neurologues d'une région : nom, puis chaque lieu d'exercice retenu par les filtres
// (raison sociale, adresse, téléphone public). Les adresses sont affichées telles que publiées
// par l'Annuaire Santé, qui reste la référence.

async function Site({ site }: { site: PracticeSite }) {
  const { t } = await getI18n();
  const n = t.information.neurologists;
  return (
    <address className="space-y-0.5 text-sm not-italic leading-6 text-ink-muted">
      {site.name && <p className="font-medium text-ink">{site.name}</p>}
      {site.address.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p>{`${site.postalCode} ${site.city}`}</p>
      {site.phone && (
        <p>
          <a
            href={`tel:${site.phone}`}
            className="inline-flex min-h-9 items-center gap-1.5 font-medium text-brand-text underline-offset-4 hover:underline"
          >
            <Icon name="phone" />
            <span className="sr-only">{n.phone}</span>
            {formatPhone(site.phone)}
          </a>
        </p>
      )}
    </address>
  );
}

export default async function NeurologistList({ neurologists }: { neurologists: Neurologist[] }) {
  const { t, format } = await getI18n();
  const n = t.information.neurologists;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {neurologists.map((neurologist) => {
        const fullName = `${neurologist.firstName} ${neurologist.lastName}`.trim();
        return (
          <li key={neurologist.rpps}>
            <article className="h-full space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
              <h3 className="font-semibold text-ink">
                {neurologist.doctor ? format(n.doctor, { name: fullName }) : fullName}
              </h3>
              {neurologist.sites.length === 1 ? (
                <Site site={neurologist.sites[0]} />
              ) : (
                <ul aria-label={n.sites} className="space-y-3 divide-y divide-line">
                  {neurologist.sites.map((site, index) => (
                    <li key={index} className="pt-3 first:pt-0">
                      <Site site={site} />
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
