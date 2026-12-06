import { ButtonLink } from "@/components/ui/Button";
import IconTile from "@/components/ui/IconTile";
import { getI18n } from "@/lib/i18n/server";

// Page 404 dans la langue du visiteur (adresse inconnue, voir [...rest]/page.tsx)
export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <section className="flex flex-col items-center gap-4 px-6 py-20 text-center">
      <IconTile name="brain" />
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">{t.notFound.title}</h1>
      <p className="max-w-md text-ink-muted">{t.notFound.text}</p>
      <ButtonLink href="/" iconAfter="arrowRight">
        {t.notFound.home}
      </ButtonLink>
    </section>
  );
}
