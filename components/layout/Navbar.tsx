"use client";

import { useCallback, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "@/features/auth/auth-client";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";
import UserMenu from "@/components/layout/UserMenu";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Layout";
import Icon from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";
import { useDismiss } from "@/components/ui/useDismiss";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Messages } from "@/lib/i18n/messages/fr";

// Pages publiques de la barre, dans l'ordre d'affichage. Ajouter une page : une entrée ici
// (et sa clé dans t.nav), elle apparaît sur grand écran et dans le menu mobile.
const PUBLIC_LINKS: { href: string; label: keyof Messages["nav"] }[] = [
  { href: "/", label: "home" },
  { href: "/articles", label: "articles" },
  { href: "/traitements", label: "treatments" },
  { href: "/associations", label: "associations" },
  { href: "/annuaire", label: "directory" },
];

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// Barre de navigation : logo, pages publiques, accès à l'urgence, langue, thème, puis
// connexion (visiteur) ou calendrier et menu personnel (connecté). Sous 1024 px, les pages
// publiques, la langue et le thème passent dans un menu ouvert par le bouton ☰.
export default function Navbar() {
  const { data: session, isPending } = authClient.useSession();
  const { t } = useI18n();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuOpen, closeMenu, menuRef, menuButtonRef);

  const emergencyLink = (
    <ButtonLink href="/urgence" variant="danger-outline" size="md" icon="plusCircle" onClick={closeMenu} className="max-[420px]:px-3">
      {/* Très petit écran : icône seule, le texte reste lu par les lecteurs d'écran */}
      <span className="max-[420px]:sr-only">{t.nav.emergency}</span>
    </ButtonLink>
  );

  // Connexion et inscription (visiteur) ou accès au calendrier (connecté)
  function accountActions(inMenu: boolean) {
    if (isPending) return <span className="block h-11 w-36" aria-hidden="true" />;
    if (session) {
      return (
        <ButtonLink href="/calendrier" variant="primary" icon="calendar" block={inMenu} onClick={closeMenu}>
          {t.nav.myCalendar}
        </ButtonLink>
      );
    }
    return (
      <>
        <ButtonLink href="/connexion" variant={inMenu ? "secondary" : "ghost"} block={inMenu} className={inMenu ? undefined : "text-brand-text"} onClick={closeMenu}>
          {t.nav.signIn}
        </ButtonLink>
        <ButtonLink href="/inscription" variant="primary" block={inMenu} onClick={closeMenu}>
          {t.nav.signUp}
        </ButtonLink>
      </>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur print:hidden">
      <nav aria-label={t.nav.mainLabel}>
        <Container className="flex h-[4.5rem] items-center gap-3">
          {/* Connecté, l'avatar prend de la place : slogan masqué sur téléphone */}
          <Logo brand={t.brand} onClick={closeMenu} compact={Boolean(session)} />

          <ul className="ml-4 flex items-center gap-1 max-lg:hidden">
            {PUBLIC_LINKS.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                      active ? "bg-brand-soft text-brand-text" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                    )}
                  >
                    {t.nav[link.label]}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-2">
            {emergencyLink}
            <div className="flex items-center gap-2 max-lg:hidden">
              <LanguageSwitcher variant="compact" />
              <ThemeToggle />
              {accountActions(false)}
            </div>
            {/* Menu personnel aussi visible sur petit écran */}
            {session && !isPending && <UserMenu />}

            <div ref={menuRef} className="lg:hidden">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-expanded={menuOpen}
                aria-controls={menuId}
                aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-xl text-ink hover:bg-surface-muted"
              >
                <Icon name={menuOpen ? "close" : "menu"} />
              </button>

              <div
                id={menuId}
                hidden={!menuOpen}
                className="fixed inset-x-3 top-[4.75rem] z-50 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-raised"
              >
                <ul aria-label={t.nav.mobileLabel} className="space-y-1">
                  {PUBLIC_LINKS.map((link) => {
                    const active = isActive(pathname, link.href);
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={closeMenu}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "block rounded-xl px-3 py-2.5 text-base font-medium",
                            active ? "bg-brand-soft text-brand-text" : "text-ink hover:bg-surface-muted",
                          )}
                        >
                          {t.nav[link.label]}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <LanguageSwitcher />
                  <ThemeToggle />
                </div>
                <div className="grid gap-2 border-t border-line pt-4">{accountActions(true)}</div>
              </div>
            </div>
          </div>
        </Container>
      </nav>
    </header>
  );
}
