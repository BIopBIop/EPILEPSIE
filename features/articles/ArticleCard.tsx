import { cardClasses } from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";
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
    <article className={cn(cardClasses({ padding: "none" }), "flex flex-col overflow-hidden")}>
      {article.imageUrl && (
        // Image hébergée sur le site d'origine : <img> évite de configurer next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.imageUrl}
          alt={article.imageAlt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-48 w-full bg-surface-muted object-cover"
        />
      )}

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <p className="text-xs font-medium text-ink-subtle">
          {article.sourceName} ·{" "}
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, intlLocale)}</time>
        </p>

        <h2 lang="fr" className="text-lg font-semibold text-ink">{article.title}</h2>

        {article.excerpt && (
          <p lang="fr" className="text-sm leading-6 text-ink-muted">{article.excerpt}</p>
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
          className="mt-auto block border-t border-line pt-3 text-sm font-semibold text-brand-text underline-offset-4 hover:underline"
        >
          {format(ar.readOn, { source: article.sourceName })}
          <Icon name="external" className="ml-1.5 inline align-[-0.125em]" />
          <span className="sr-only">{t.information.newTab}</span>
        </a>
      </div>
    </article>
  );
}