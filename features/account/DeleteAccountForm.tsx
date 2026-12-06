"use client";

import { useState } from "react";
import { deleteMyAccount } from "@/features/account/actions";
import Dialog from "@/components/ui/Dialog";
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
      >
        {t.account.deleteButton}
      </button>

      <Dialog
        open={open}
        onClose={close}
        title={t.account.deleteTitle}
        size="sm"
        closeLabel={t.account.deleteCancelLabel}
        footer={
          <>
            <button
              type="button"
              onClick={close}
              className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              form="delete-account-form"
              disabled={loading || !password}
              className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? t.common.deleting : t.account.deleteConfirm}
            </button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={handleConfirm} className="space-y-3 text-sm">
          <p>
            {t.account.deleteWarning}
          </p>
          <label className="block">
            <span className="mb-1 block">{t.account.deletePassword}</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              data-autofocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border bg-transparent p-2"
            />
          </label>
          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
        </form>
      </Dialog>
    </>
  );
}