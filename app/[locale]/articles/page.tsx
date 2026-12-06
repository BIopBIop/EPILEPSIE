import { Alert } from "@/components/ui/Alert";
import EmptyState from "@/components/ui/EmptyState";
import { Page } from "@/components/ui/Layout";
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
    <Page width="xl" title={ar.title} intro={ar.intro}>
      {failedSources.length > 0 && (
        <Alert tone="warning" role="status">
          {format(ar.failed, { sources: list(failedSources) })}
        </Alert>
      )}

      {articles.length === 0 ? (
        <EmptyState icon="book">{ar.empty}</EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </Page>
  );
}
