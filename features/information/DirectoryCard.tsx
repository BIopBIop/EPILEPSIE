import ResourceCard from "@/features/information/ResourceCard";
import type { DirectoryEntry } from "@/features/information/types";
import { getI18n } from "@/lib/i18n/server";

// La description est un contenu rédigé en français (lang="fr" pour les lecteurs d'écran)
export default async function DirectoryCard({ entry }: { entry: DirectoryEntry }) {
  const { t, format } = await getI18n();
  const directory = t.information.directory;
  return (
    <ResourceCard
      kind={directory.kinds[entry.kind]}
      name={entry.name}
      description={entry.description}
      url={entry.url}
      verifiedAt={entry.verifiedAt}
      linkLabel={format(directory.visit, { name: entry.name })}
    />
  );
}
