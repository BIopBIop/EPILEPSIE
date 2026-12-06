// proxy.ts
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { LOCALE_COOKIE, resolveLocale } from "@/lib/i18n/config";

// Pages réservées aux comptes connectés. Le proxy ne vérifie que la présence du cookie de
// session : chaque page contrôle ensuite la session réelle côté serveur.
const PROTECTED_PATHS = ["/calendrier", "/rendez-vous", "/mes-traitements", "/statistiques", "/urgence/modifier"];
const PROTECTED_PREFIXES = ["/parametres"];

function isProtected(pathname: string): boolean {
  return (
    PROTECTED_PATHS.includes(pathname) ||
    PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isProtected(pathname) && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }

  // Langue de la page : cookie choisi par l'utilisateur, sinon langue du navigateur, sinon
  // français. La page est servie depuis app/[locale] sans que l'adresse visible change :
  // /calendrier affiche /en/calendrier pour un visiteur anglophone. Aucun cookie n'est posé
  // ici : il ne l'est que quand l'utilisateur choisit une langue.
  const locale = resolveLocale(
    request.cookies.get(LOCALE_COOKIE)?.value,
    request.headers.get("accept-language"),
  );
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Toutes les pages, sauf les routes API, les fichiers internes de Next.js et les fichiers
  // statiques (adresse avec une extension : favicon.ico, utilisateur-connecte.svg).
  matcher: ["/((?!api/|_next/|.*\\.[^/]+$).*)"],
};
