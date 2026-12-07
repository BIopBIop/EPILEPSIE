import { ButtonLink } from "@/components/ui/Button";
import { filtersHref } from "@/features/information/neurologists/search";
import type { NeurologistFilters } from "@/features/information/neurologists/types";
import { getI18n } from "@/lib/i18n/server";

// Pages de la liste : liens « Page précédente » et « Page suivante » qui gardent les filtres
// de l'URL. Masquée quand tout tient sur une page.
type Props = { filters: NeurologistFilters; page: number; pageCount: number };

export default async function ResultsPagination({ filters, page, pageCount }: Props) {
  if (pageCount <= 1) return null;
  const { t, format } = await getI18n();
  const n = t.information.neurologists;
  return (
    <nav aria-label={n.pagination} className="flex flex-wrap items-center justify-between gap-3">
      {page > 1 ? (
        <ButtonLink href={filtersHref(filters, page - 1)} variant="secondary" icon="chevronLeft">
          {n.previousPage}
        </ButtonLink>
      ) : (
        <span />
      )}
      <p className="text-sm text-ink-muted" aria-current="page">
        {format(n.pageOf, { page, pages: pageCount })}
      </p>
      {page < pageCount ? (
        <ButtonLink href={filtersHref(filters, page + 1)} variant="secondary" iconAfter="chevronRight">
          {n.nextPage}
        </ButtonLink>
      ) : (
        <span />
      )}
    </nav>
  );
}
