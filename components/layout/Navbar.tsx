// components/Navbar.tsx
"use client";

import Link from "next/link";
import { authClient } from "@/features/auth/auth-client";
import UserMenu from "@/components/layout/UserMenu";

export default function Navbar() {
  const { data: session, isPending } = authClient.useSession();

  async function handleSignOut() {
    await authClient.signOut();
// Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
<nav className="flex flex-wrap items-center justify-between gap-y-2 border-b px-6 py-4 print:hidden">
      <Link href="/" className="text-lg font-bold">
        MonSite
      </Link>

<ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <li><Link href="/">Accueil</Link></li>
        {session && (
          <>
            <li><Link href="/calendrier">Mon calendrier</Link></li>
            <li><Link href="/statistiques">Statistiques</Link></li>
            <li><Link href="/compte">Mon compte</Link></li>
          </>
        )}
        <li><Link href="/articles">Articles</Link></li>
        <li><Link href="/associations">Associations</Link></li>
        <li><Link href="/annuaire">Annuaire</Link></li>
        <li><Link href="/traitements">Traitements</Link></li>
        <li><Link href="/about">À propos</Link></li>
        <li><Link href="/contact">Contact</Link></li>

        {isPending ? (
          // Espace réservé pendant le chargement de la session : évite que la navbar "saute"
          <li className="h-6 w-36" aria-hidden="true" />
        ) : session ? (
          <>
            <li className="flex items-center">
              {/* Image locale de petite taille : <img> évite de configurer next/image pour du SVG. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/utilisateur-connecte.svg"
                alt="Utilisateur connecté"
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 rounded-full"
              />
            </li>
            <li className="flex items-center">
              <UserMenu />
            </li>
            <li>
              <button
                onClick={handleSignOut}
                className="rounded border px-3 py-1 text-sm hover:bg-gray-200 dark:hover:bg-gray-800"
              >
                Déconnexion
              </button>
            </li>
          </>
        ) : (
          <>
            <li><Link href="/connexion">Connexion</Link></li>
            <li>
              <Link
                href="/inscription"
                className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
              >
                inscrire
              </Link>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}