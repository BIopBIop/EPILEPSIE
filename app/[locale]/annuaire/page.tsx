import type { Metadata } from "next";
import DirectoryCard from "@/features/information/DirectoryCard";
import { COUNTRIES } from "@/features/information/countries";
import { DIRECTORY } from "@/features/information/directory";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.information.directory.title, description: t.information.directory.metaDescription };
}

export default async function AnnuairePage() {
  const { t } = await getI18n();
  const info = t.information;
  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 px-4 py-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold">{info.directory.title}</h1>
        <p className="max-w-prose text-zinc-700 dark:text-zinc-300">{info.directory.intro}</p>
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
        const list = DIRECTORY.filter((entry) => entry.country === country.id);
        if (list.length === 0) return null;

        return (
          <section key={country.id} id={country.id} aria-labelledby={`titre-${country.id}`}>
            <h2 id={`titre-${country.id}`} className="mb-4 text-2xl font-semibold">
              {info.countries[country.id]}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map((entry) => (
                <DirectoryCard key={entry.id} entry={entry} />
              ))}
            </div>
          </section>
        );
      })}

      <p className="text-xs text-zinc-600 dark:text-zinc-400">{info.directory.disclaimer}</p>
    </div>
  );
}