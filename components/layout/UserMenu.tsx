"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Messages } from "@/lib/i18n/messages/fr";

const MENU_ITEMS: { href: string; label: keyof Messages["userMenu"] }[] = [
  { href: "/calendrier", label: "seizureCalendar" },
  { href: "/rendez-vous", label: "appointments" },
  { href: "/mes-traitements", label: "medications" },
  { href: "/statistiques", label: "stats" },
  { href: "/urgence", label: "emergency" },
  { href: "/articles", label: "articles" },
  { href: "/parametres/compte", label: "account" },
];

export default function UserMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Fermeture : clic extérieur, Échap, ou focus clavier qui sort du menu.
  useEffect(() => {
    if (!open) return;

    function isOutside(target: EventTarget | null) {
      return !containerRef.current?.contains(target as Node | null);
    }
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (isOutside(event.target)) setOpen(false);
    }
    function handleFocusIn(event: FocusEvent) {
      if (isOutside(event.target)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus(); // le focus revient sur le déclencheur
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t.userMenu.label}
        className="flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
        className="fixed inset-x-3 top-16 z-50 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-2 text-zinc-900 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <ul>
          {MENU_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-zinc-100 focus-visible:bg-zinc-100 dark:hover:bg-zinc-800 dark:focus-visible:bg-zinc-800"
              >
                {t.userMenu[item.label]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}