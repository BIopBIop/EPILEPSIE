"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/lib/i18n/I18nProvider";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Petit texte au-dessus du titre (ex. nom de la source). */
  eyebrow?: string;
  children: ReactNode;
  /** Zone d'actions en bas de la fenêtre (boutons). */
  footer?: ReactNode;
  size?: "sm" | "md";
  closeLabel?: string;
};

const SIZES = {
  sm: "w-[min(92vw,26rem)]",
  md: "w-[min(92vw,48rem)]",
} as const;

// Fenêtre modale basée sur le <dialog> natif : affichée au-dessus de la page, fermée par Échap,
// focus géré par le navigateur. Le parent reste maître de l'état `open`.
// Pour choisir l'élément qui reçoit le focus à l'ouverture, ajouter `data-autofocus` dessus.
export default function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  size = "md",
  closeLabel,
}: DialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressStartedOnBackdrop = useRef(false);
  const titleId = useId();

  // Synchronise l'état React avec le <dialog> natif.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Bloque le défilement de la page tant que la fenêtre est ouverte,
  // et le rend même si le composant disparaît pendant l'ouverture.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Déclenché aussi par Échap : le parent est ainsi toujours prévenu de la fermeture.
      onClose={onClose}
      // Le dialogue n'a aucun padding : un clic dont la cible est le <dialog> lui-même
      // est donc un clic sur le fond. On ignore les sélections de texte qui finissent dehors.
      onMouseDown={(event) => {
        pressStartedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressStartedOnBackdrop.current && event.target === event.currentTarget) {
          onClose();
        }
      }}
      className={`m-auto max-h-[85vh] ${SIZES[size]} overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 open:flex open:flex-col`}
    >
      {open && (
        <>
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div>
              {eyebrow && (
                <p className="text-sm text-ink-muted">{eyebrow}</p>
              )}
              <h2 id={titleId} className="text-xl font-semibold text-ink">
                {title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel ?? t.common.close}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line text-lg text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <Icon name="close" />
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto px-6 py-5">{children}</div>

          {footer && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
              {footer}
            </div>
          )}
        </>
      )}
    </dialog>
  );
}