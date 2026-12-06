import type { ReactNode } from "react";
import { COUNTRIES } from "@/features/information/countries";
import type { Country } from "@/features/information/types";
import { getI18n } from "@/lib/i18n/server";

// Liste de fiches regroupées par pays (associations, annuaire) : liens d'accès rapide vers
// chaque pays, puis une section par pays avec ses fiches en grille. Un pays sans fiche
// n'apparaît pas.
type CountrySectionsProps<T extends { id: string; country: Country }> = {
  items: T[];
  renderItem: (item: T) => ReactNode;
};

export default async function CountrySections<T extends { id: string; country: Country }>({
  items,
  renderItem,
}: CountrySectionsProps<T>) {
  const { t } = await getI18n();
  const info = t.information;
  const countries = COUNTRIES.filter((country) => items.some((item) => item.country === country.id));

  return (
    <>
      <nav aria-label={info.jumpToCountry}>
        <ul className="flex flex-wrap gap-2">
          {countries.map((country) => (
            <li key={country.id}>
              <a
                href={`#${country.id}`}
                className="inline-flex rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium text-ink hover:border-brand-line hover:bg-brand-soft"
              >
                {info.countries[country.id]}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {countries.map((country) => (
        <section key={country.id} id={country.id} aria-labelledby={`titre-${country.id}`} className="scroll-mt-24 space-y-4">
          <h2 id={`titre-${country.id}`} className="text-2xl font-semibold text-ink">
            {info.countries[country.id]}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.filter((item) => item.country === country.id).map((item) => renderItem(item))}
          </div>
        </section>
      ))}
    </>
  );
}
