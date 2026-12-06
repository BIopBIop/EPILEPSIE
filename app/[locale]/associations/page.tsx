import type { Metadata } from "next";
import AssociationCard from "@/features/information/AssociationCard";
import { ASSOCIATIONS } from "@/features/information/associations";
import { COUNTRIES } from "@/features/information/countries";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.information.associations.title, description: t.information.associations.metaDescription };
}

export default async function AssociationsPage() {
  const { t } = await getI18n();
  const info = t.information;
  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 px-4 py-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold">{info.associations.title}</h1>
        <p className="max-w-prose text-zinc-700 dark:text-zinc-300">{info.associations.intro}</p>
        {info.frenchOnly && <p className="max-w-prose text-sm text-zinc-600 dark:text-zinc-400">{info.frenchOnly}</p>}
        <nav aria-label={info.jumpToCountry}>
          <ul className="flex flex-wrap gap-3 text-sm font-medium">
            {COUNTRIES.map((country) => (
              <li key={country.id}>
                <a href={`#${country.id}`} className="underline">
                  {info.countries[country.id]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {COUNTRIES.map((country) => {
        const list = ASSOCIATIONS.filter((a) => a.country === country.id);
        if (list.length === 0) return null;

        return (
          <section key={country.id} id={country.id} aria-labelledby={`titre-${country.id}`}>
            <h2 id={`titre-${country.id}`} className="mb-4 text-2xl font-semibold">
              {info.countries[country.id]}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map((association) => (
                <AssociationCard key={association.id} association={association} />
              ))}
            </div>
          </section>
        );
      })}

      <p className="text-xs text-zinc-600 dark:text-zinc-400">{info.associations.disclaimer}</p>
    </div>
  );
}