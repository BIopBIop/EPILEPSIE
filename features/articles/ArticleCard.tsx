import ArticleReader from "@/features/articles/ArticleReader";
import type { Article } from "@/features/articles/types";
import { getI18n } from "@/lib/i18n/server";

// Date de publication dans la langue d'affichage : "26 novembre 2026" / "26 November 2026"
function formatDate(iso: string, intlLocale: string): string {
  return new Date(iso).toLocaleDateString(intlLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Le titre, l'extrait et le contenu viennent du site source, en français (lang="fr")
export default async function ArticleCard({ article }: { article: Article }) {
  const { t, format, intlLocale } = await getI18n();
  const ar = t.information.articles;
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      {article.imageUrl && (
        // Image hébergée sur le site d'origine : <img> évite de configurer next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.imageUrl}
          alt={article.imageAlt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-48 w-full object-cover"
        />
      )}

      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {article.sourceName} ·{" "}
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, intlLocale)}</time>
        </p>

        <h2 lang="fr" className="text-lg font-semibold">{article.title}</h2>

        {article.excerpt && (
          <p lang="fr" className="text-sm text-zinc-700 dark:text-zinc-300">{article.excerpt}</p>
        )}

        {article.contentHtml && (
          <ArticleReader
            title={article.title}
            sourceName={article.sourceName}
            contentHtml={article.contentHtml}
            url={article.url}
            imageUrl={article.imageUrl}
            imageAlt={article.imageAlt}
          />
        )}

        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-block pt-2 text-sm font-medium underline"
        >
          {format(ar.readOn, { source: article.sourceName })}
          <span className="sr-only">{t.information.newTab}</span>
        </a>
      </div>
    </article>
  );
}