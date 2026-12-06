
"use client";

import Link from "next/link";
import { authClient } from "@/features/auth/auth-client";
import UserMenu from "@/components/layout/UserMenu";
import ThemeToggle from "@/components/layout/ThemeToggle";
import SignOutButton from "@/features/auth/SignOutButton";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function Navbar() {
  const { data: session, isPending } = authClient.useSession();
  const { t } = useI18n();

  return (
    <nav className="flex flex-wrap items-center justify-between gap-y-2 border-b px-6 py-4 print:hidden">
      <Link href="/" className="text-lg font-bold">
        {t.site.name}
      </Link>

      <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <li>
          <Link href="/">{t.nav.home}</Link>
        </li>

        {session && (
          <>
            <li>
              <Link href="/calendrier">{t.nav.myCalendar}</Link>
            </li>
            <li>
              <Link href="/rendez-vous">{t.nav.appointments}</Link>
            </li>
            <li>
              <Link href="/mes-traitements">{t.nav.myMedications}</Link>
            </li>
            <li>
              <Link href="/statistiques">{t.nav.stats}</Link>
            </li>
          </>
        )}

        <li><Link href="/articles">{t.nav.articles}</Link></li>
        <li><Link href="/associations">{t.nav.associations}</Link></li>
        <li><Link href="/annuaire">{t.nav.directory}</Link></li>
        <li><Link href="/traitements">{t.nav.treatments}</Link></li>
        <li><Link href="/about">{t.nav.about}</Link></li>
        <li><Link href="/contact">{t.nav.contact}</Link></li>

        {/* Visible par tous, connectés ou non */}
        <li className="flex items-center">
          <ThemeToggle />
        </li>

        {isPending ? (
          <li className="h-6 w-36" aria-hidden="true" />
        ) : session ? (
          <>
            <li className="flex items-center">
              <UserMenu />
            </li>

            <li>
              <SignOutButton />
            </li>
          </>
        ) : (
          <>
            <li>
              <Link href="/connexion">{t.nav.signIn}</Link>
            </li>
            <li>
              <Link
                href="/inscription"
                className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
              >
                {t.nav.signUp}
              </Link>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}
