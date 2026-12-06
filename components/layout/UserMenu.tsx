"use client";

import { useCallback, useId, useRef, useState } from "react";
import Link from "next/link";
import Icon, { type IconName } from "@/components/ui/Icon";
import { useDismiss } from "@/components/ui/useDismiss";
import SignOutButton from "@/features/auth/SignOutButton";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Messages } from "@/lib/i18n/messages/fr";

const MENU_ITEMS: { href: string; label: keyof Messages["userMenu"]; icon: IconName }[] = [
  { href: "/calendrier", label: "seizureCalendar", icon: "calendar" },
  { href: "/rendez-vous", label: "appointments", icon: "clock" },
  { href: "/mes-traitements", label: "medications", icon: "pill" },
  { href: "/statistiques", label: "stats", icon: "chart" },
  { href: "/urgence", label: "emergency", icon: "firstAid" },
  { href: "/articles", label: "articles", icon: "book" },
  { href: "/parametres/compte", label: "account", icon: "settings" },
];

const ITEM_CLASS =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-muted focus-visible:bg-surface-muted";

// Menu ouvert par l'image de l'utilisateur connecté : pages personnelles, gestion du compte
// et déconnexion.
export default function UserMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const close = useCallback(() => setOpen(false), []);

  // Fermeture : clic extérieur, Échap (focus rendu au bouton), ou focus clavier qui sort du menu.
  useDismiss(open, close, containerRef, buttonRef);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t.userMenu.label}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface hover:border-brand-line"
      >
        {/* Image locale de petite taille : <img> évite de configurer next/image pour du SVG. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/utilisateur-connecte.svg"
          alt={t.userMenu.avatarAlt}
          width={28}
          height={28}
          className="h-7 w-7 shrink-0 rounded-full"
        />
      </button>

      {/* Toujours dans le DOM (aria-controls pointe vers un id existant), masqué quand fermé.
          Mobile : pleine largeur sous la barre. Écran large : sous l'image, aligné à droite. */}
      <nav
        id={menuId}
        hidden={!open}
        aria-label={t.userMenu.label}
        className="fixed inset-x-3 top-[4.5rem] z-50 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-2 text-ink shadow-raised sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72"
      >
        <ul>
          {MENU_ITEMS.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setOpen(false)} className={ITEM_CLASS}>
                <Icon name={item.icon} className="text-base text-ink-muted" />
                {t.userMenu[item.label]}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-1 border-t border-line pt-1">
          <SignOutButton className={`${ITEM_CLASS} text-danger-text`} />
        </div>
      </nav>
    </div>
  );
}
