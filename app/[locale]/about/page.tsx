import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.nav.about };
}

export default async function AboutPage() {
  const { t } = await getI18n();
  return (
    <div className="px-6 py-10">
      <h1 className="text-3xl font-bold">{t.nav.about}</h1>
    </div>
  );
}
