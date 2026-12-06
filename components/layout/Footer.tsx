import Link from "next/link";
import EmergencyButton from "@/components/layout/EmergencyButton";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import { getI18n } from "@/lib/i18n/server";

async function getYear() {
  "use cache";
  return new Date().getFullYear();
}

export default async function Footer() {
  const [year, { t, format }] = await Promise.all([getYear(), getI18n()]);

  return (
    <footer className="mt-8 border-t p-6 print:hidden">
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
        <div className="space-y-3">
          <p className="text-sm text-gray-500 dark:text-gray-400">{format(t.footer.copyright, { year })}</p>
          <LanguageSwitcher />
        </div>
        <div className="flex justify-center">
          <EmergencyButton />
        </div>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm sm:justify-end">
          <li><Link href="/about">{t.footer.about}</Link></li>
          <li><Link href="/contact">{t.footer.contact}</Link></li>
          <li><Link href="/statistiques-globales">{t.footer.communityStats}</Link></li>
          <li><Link href="/mentions-legales">{t.footer.legal}</Link></li>
          <li><Link href="/confidentialite">{t.footer.privacy}</Link></li>
        </ul>
      </div>
    </footer>
  );
}
