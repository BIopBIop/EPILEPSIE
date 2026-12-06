import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

// Page 404 dans la langue du visiteur (adresse inconnue, voir [...rest]/page.tsx)
export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <section className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <h1 className="text-3xl font-bold">{t.notFound.title}</h1>
      <p className="text-gray-500 dark:text-gray-400">{t.notFound.text}</p>
      <Link href="/" className="underline">
        {t.notFound.home}
      </Link>
    </section>
  );
}
