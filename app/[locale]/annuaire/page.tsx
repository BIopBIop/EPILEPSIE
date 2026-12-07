import type { Metadata } from "next";
import { Page } from "@/components/ui/Layout";
import { LinkCard } from "@/components/ui/LinkCard";
import CountrySections from "@/features/information/CountrySections";
import DirectoryCard from "@/features/information/DirectoryCard";
import { DIRECTORY } from "@/features/information/directory";
import { NEUROLOGISTS_PATH } from "@/features/information/neurologists/search";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.information.directory.title, description: t.information.directory.metaDescription };
}

export default async function AnnuairePage() {
  const { t } = await getI18n();
  const info = t.information;
  return (
    <Page
      width="xl"
      title={info.directory.title}
      intro={info.directory.intro}
      headerExtra={info.frenchOnly && <p className="text-sm text-ink-muted">{info.frenchOnly}</p>}
    >
      <LinkCard
        href={NEUROLOGISTS_PATH}
        icon="mapPin"
        title={info.directory.neurologistsLink}
        description={info.directory.neurologistsLinkText}
      />
      <CountrySections items={DIRECTORY} renderItem={(entry) => <DirectoryCard key={entry.id} entry={entry} />} />
      <p className="text-xs text-ink-subtle">{info.directory.disclaimer}</p>
    </Page>
  );
}
