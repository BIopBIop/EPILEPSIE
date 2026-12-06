import ResourceCard from "@/features/information/ResourceCard";
import type { Association } from "@/features/information/types";
import { getI18n } from "@/lib/i18n/server";

// La description est un contenu rédigé en français (lang="fr" pour les lecteurs d'écran)
export default async function AssociationCard({ association }: { association: Association }) {
  const { t, format } = await getI18n();
  return (
    <ResourceCard
      name={association.name}
      description={association.description}
      url={association.url}
      verifiedAt={association.verifiedAt}
      linkLabel={format(t.information.associations.visit, { name: association.name })}
    />
  );
}
