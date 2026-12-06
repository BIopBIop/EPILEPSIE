import { Page } from "@/components/ui/Layout";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.nav.contact };
}

export default async function ContactPage() {
  const { t } = await getI18n();
  return (
    <Page width="md" title={t.nav.contact} />
  );
}
