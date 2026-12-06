import type { ReactNode } from "react";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import { formatDate } from "@/features/information/format";
import { getI18n } from "@/lib/i18n/server";

// Carte d'un site externe (association, annuaire, centre spécialisé) : catégorie facultative,
// nom, description rédigée en français (lang="fr"), lien vers le site officiel et date de
// dernière vérification. Base commune d'AssociationCard et de DirectoryCard.
type ResourceCardProps = {
  name: string;
  description: string;
  url: string;
  verifiedAt: string; // AAAA-MM-JJ
  /** Texte du lien (« Visiter le site de … ») */
  linkLabel: string;
  /** Catégorie affichée en pastille (« Centre hospitalier ») */
  kind?: ReactNode;
};

export default async function ResourceCard({ name, description, url, verifiedAt, linkLabel, kind }: ResourceCardProps) {
  const { t, intlLocale } = await getI18n();
  const info = t.information;
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      {kind && <Badge tone="brand">{kind}</Badge>}

      <h3 className="text-lg font-semibold text-ink">{name}</h3>

      <p lang="fr" className="text-sm leading-6 text-ink-muted">{description}</p>

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="w-fit text-sm font-semibold text-brand-text underline-offset-4 hover:underline"
      >
        {linkLabel}
        {/* Icône collée au dernier mot : elle suit le texte quand il passe à la ligne */}
        <Icon name="external" className="ml-1.5 inline align-[-0.125em]" />
        <span className="sr-only">{info.newTab}</span>
      </a>

      <p className="mt-auto border-t border-line pt-3 text-xs text-ink-subtle">
        {info.verifiedOn}{" "}
        <time dateTime={verifiedAt}>{formatDate(verifiedAt, intlLocale)}</time>
      </p>
    </article>
  );
}
