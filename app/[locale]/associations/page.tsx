import type { Metadata } from "next";
import { Page } from "@/components/ui/Layout";
import AssociationCard from "@/features/information/AssociationCard";
import { ASSOCIATIONS } from "@/features/information/associations";
import CountrySections from "@/features/information/CountrySections";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.information.associations.title, description: t.information.associations.metaDescription };
}

export default async function AssociationsPage() {
  const { t } = await getI18n();
  const info = t.information;
  return (
    <Page
      width="xl"
      title={info.associations.title}
      intro={info.associations.intro}
      headerExtra={info.frenchOnly && <p className="text-sm text-ink-muted">{info.frenchOnly}</p>}
    >
      <CountrySections
        items={ASSOCIATIONS}
        renderItem={(association) => <AssociationCard key={association.id} association={association} />}
      />
      <p className="text-xs text-ink-subtle">{info.associations.disclaimer}</p>
    </Page>
  );
}
