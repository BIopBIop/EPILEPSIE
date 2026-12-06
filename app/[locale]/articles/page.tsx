import ArticleCard from "@/features/articles/ArticleCard";
import { fetchArticles } from "@/features/articles/fetch-articles";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.information.articles.title };
}

// Les articles viennent de sites français : leur contenu reste en français
export default async function ArticlesPage() {
  const [{ articles, failedSources }, { t, format, list }] = await Promise.all([fetchArticles(), getI18n()]);
  const ar = t.information.articles;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">{ar.title}</h1>
      <p className="mt-2 text-zinc-700 dark:text-zinc-300">{ar.intro}</p>

      {failedSources.length > 0 && (
        <p role="status" className="mt-4 rounded-md border border-amber-500 p-3 text-sm">
          {format(ar.failed, { sources: list(failedSources) })}
        </p>
      )}

      {articles.length === 0 ? (
        <p className="mt-8">{ar.empty}</p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </section>
  );
}