import { formatDate } from "@/features/information/format";
import type { DirectoryEntry } from "@/features/information/types";
import { getI18n } from "@/lib/i18n/server";

// La description est un contenu rédigé en français (lang="fr" pour les lecteurs d'écran)
export default async function DirectoryCard({ entry }: { entry: DirectoryEntry }) {
  const { t, format, intlLocale } = await getI18n();
  const info = t.information;
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <p className="w-fit rounded-full border border-zinc-300 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-600 dark:text-zinc-300">
        {info.directory.kinds[entry.kind]}
      </p>

      <h3 className="text-lg font-semibold">{entry.name}</h3>

      <p lang="fr" className="text-sm text-zinc-700 dark:text-zinc-300">{entry.description}</p>

      <a
        href={entry.url}
        target="_blank"
        rel="noopener noreferrer"
        className="w-fit text-sm font-medium underline"
      >
        {format(info.directory.visit, { name: entry.name })}
        <span className="sr-only">{info.newTab}</span>
      </a>

      <p className="mt-auto text-xs text-zinc-600 dark:text-zinc-400">
        {info.verifiedOn}{" "}
        <time dateTime={entry.verifiedAt}>{formatDate(entry.verifiedAt, intlLocale)}</time>
      </p>
    </article>
  );
}