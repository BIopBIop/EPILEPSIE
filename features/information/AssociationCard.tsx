import { formatDate } from "@/features/information/format";
import type { Association } from "@/features/information/types";
import { getI18n } from "@/lib/i18n/server";

// La description est un contenu rédigé en français (lang="fr" pour les lecteurs d'écran)
export default async function AssociationCard({ association }: { association: Association }) {
  const { t, format, intlLocale } = await getI18n();
  const info = t.information;
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <h3 className="text-lg font-semibold">{association.name}</h3>

      <p lang="fr" className="text-sm text-zinc-700 dark:text-zinc-300">{association.description}</p>

      <a
        href={association.url}
        target="_blank"
        rel="noopener noreferrer"
        className="w-fit text-sm font-medium underline"
      >
        {format(info.associations.visit, { name: association.name })}
        <span className="sr-only">{info.newTab}</span>
      </a>

      <p className="mt-auto text-xs text-zinc-600 dark:text-zinc-400">
        {info.verifiedOn}{" "}
        <time dateTime={association.verifiedAt}>{formatDate(association.verifiedAt, intlLocale)}</time>
      </p>
    </article>
  );
}