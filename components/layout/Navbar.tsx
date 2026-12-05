
"use client";

import Link from "next/link";
import { authClient } from "@/features/auth/auth-client";
import UserMenu from "@/components/layout/UserMenu";
import SignOutButton from "@/features/auth/SignOutButton";

export default function Navbar() {
  const { data: session, isPending } = authClient.useSession();

  return (
    <nav className="flex flex-wrap items-center justify-between gap-y-2 border-b px-6 py-4 print:hidden">
      <Link href="/" className="text-lg font-bold">
        Calendrier Épilepsie
      </Link>

      <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <li>
          <Link href="/">Accueil</Link>
        </li>

        {session && (
          <>
            <li>
              <Link href="/calendrier">Mon calendrier</Link>
            </li>
            <li>
              <Link href="/rendez-vous">Rendez-vous</Link>
            </li>
            <li>
              <Link href="/mes-traitements">Mes traitements</Link>
            </li>
            <li>
              <Link href="/statistiques">Statistiques</Link>
            </li>
          </>
        )}

        <li><Link href="/articles">Articles</Link></li>
        <li><Link href="/associations">Associations</Link></li>
        <li><Link href="/annuaire">Annuaire</Link></li>
        <li><Link href="/traitements">Traitements</Link></li>
        <li><Link href="/about">À propos</Link></li>
        <li><Link href="/contact">Contact</Link></li>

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
              <Link href="/connexion">Connexion</Link>
            </li>
            <li>
              <Link
                href="/inscription"
                className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
              >
                S&apos;inscrire
              </Link>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}
