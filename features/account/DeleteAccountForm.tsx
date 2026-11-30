"use client";

import { useState } from "react";
import { deleteMyAccount } from "@/features/account/actions";
import Dialog from "@/components/ui/Dialog";

export default function DeleteAccountForm() {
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
      setError(result.error);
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
        Supprimer mon compte
      </button>

      <Dialog
        open={open}
        onClose={close}
        title="Supprimer définitivement mon compte ?"
        size="sm"
        closeLabel="Annuler la suppression du compte"
        footer={
          <>
            <button
              type="button"
              onClick={close}
              className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="delete-account-form"
              disabled={loading || !password}
              className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? "Suppression…" : "Supprimer définitivement"}
            </button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={handleConfirm} className="space-y-3 text-sm">
          <p>
            Ton compte, tes crises et ta fiche d&apos;urgence seront effacés. Cette action est
            définitive. Pense à télécharger tes données avant.
          </p>
          <label className="block">
            <span className="mb-1 block">Confirme avec ton mot de passe</span>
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
          {error && <p role="alert" className="text-red-600">{error}</p>}
        </form>
      </Dialog>
    </>
  );
}