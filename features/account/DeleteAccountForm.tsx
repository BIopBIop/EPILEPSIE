"use client";

import { useState } from "react";
import { deleteMyAccount } from "@/features/account/actions";
import Dialog from "@/components/ui/Dialog";
import { Alert, FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function DeleteAccountForm() {
  const { t, error: translateError } = useI18n();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function close() {
    setOpen(false);
    setPassword("");
    setError("");
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    const result = await deleteMyAccount(password);
    if (!result.ok) {
      setError(translateError(result.error));
      setLoading(false);
      return;
    }
    // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
    <>
      <Button variant="danger" icon="trash" onClick={() => setOpen(true)}>
        {t.account.deleteButton}
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title={t.account.deleteTitle}
        size="sm"
        closeLabel={t.account.deleteCancelLabel}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              {t.common.cancel}
            </Button>
            <Button type="submit" variant="danger" form="delete-account-form" disabled={loading || !password}>
              {loading ? t.common.deleting : t.account.deleteConfirm}
            </Button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={handleConfirm} className="space-y-4 text-sm">
          <Alert tone="danger">
            <p>{t.account.deleteWarning}</p>
          </Alert>
          <Field label={t.account.deletePassword}>
            <Input
              type="password"
              required
              autoComplete="current-password"
              data-autofocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && <FormMessage tone="error">{error}</FormMessage>}
        </form>
      </Dialog>
    </>
  );
}
