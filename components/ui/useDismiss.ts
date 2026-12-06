"use client";

import { useEffect, type RefObject } from "react";

// Fermeture d'un menu ou d'un panneau ouvert : clic ou toucher en dehors, focus clavier qui
// sort du conteneur, ou touche Échap (le focus revient alors sur le bouton déclencheur).
// Utilisé par le menu utilisateur, le sélecteur de langue et le menu mobile.
export function useDismiss(
  open: boolean,
  close: () => void,
  containerRef: RefObject<HTMLElement | null>,
  triggerRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;

    function isOutside(target: EventTarget | null) {
      return !containerRef.current?.contains(target as Node | null);
    }
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (isOutside(event.target)) close();
    }
    function handleFocusIn(event: FocusEvent) {
      if (isOutside(event.target)) close();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        triggerRef?.current?.focus();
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
  }, [open, close, containerRef, triggerRef]);
}
