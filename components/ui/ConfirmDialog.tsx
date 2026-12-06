"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/Alert";
import Dialog from "@/components/ui/Dialog";
import { useI18n } from "@/lib/i18n/I18nProvider";

// Fenêtre de confirmation d'une action définitive (suppression d'une crise, d'un rendez-vous,
// d'un traitement). « Annuler » reçoit le focus à l'ouverture : un appui sur Entrée par
// réflexe ne supprime rien. Le parent garde l'état (ouvert, en cours, erreur).
type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  /** Libellé de la croix de fermeture (« Annuler la suppression ») */
  closeLabel?: string;
  /** Libellé du bouton de confirmation ; « Supprimer » par défaut */
  confirmLabel?: string;
  /** Libellé pendant l'action ; « Suppression… » par défaut */
  pendingLabel?: string;
  pending?: boolean;
  /** Message d'erreur affiché dans la fenêtre */
  error?: string;
  children?: ReactNode;
};

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  closeLabel,
  confirmLabel,
  pendingLabel,
  pending = false,
  error,
  children,
}: ConfirmDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      closeLabel={closeLabel}
      footer={
        <>
          <Button variant="secondary" data-autofocus onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={pending}>
            {pending ? (pendingLabel ?? t.common.deleting) : (confirmLabel ?? t.common.delete)}
          </Button>
        </>
      }
    >
      {children && <div className="text-sm text-ink">{children}</div>}
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </Dialog>
  );
}
