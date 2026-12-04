"use client";

import { useId, useState } from "react";
import { changeMyPassword } from "@/features/account/actions";
import { PASSWORD_MIN_LENGTH, validatePasswordChange } from "@/features/account/validate";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function ChangePasswordForm() {
  const [fields, setFields] = useState(EMPTY);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const hintId = useId();

  function update(key: keyof typeof EMPTY) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setFields((current) => ({ ...current, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setMessage("");
    setError("");

    // Contrôles immédiats ; le serveur revalide et Better Auth vérifie l'ancien mot de passe
    const check = validatePasswordChange(fields);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (fields.newPassword !== fields.confirmPassword) {
      setError("La confirmation ne correspond pas au nouveau mot de passe.");
      return;
    }

    setLoading(true);
    const result = await changeMyPassword(check.value);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setFields(EMPTY);
    setMessage("Mot de passe modifié. Tes autres appareils ont été déconnectés.");
  }

  const inputClass = "w-full rounded border bg-transparent p-2 sm:max-w-sm";

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Mot de passe actuel</span>
        <input
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
          value={fields.currentPassword}
          onChange={update("currentPassword")}
          className={inputClass}
        />
      </label>
      <div>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Nouveau mot de passe</span>
          <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN_LENGTH}
            value={fields.newPassword}
            onChange={update("newPassword")}
            aria-describedby={hintId}
            className={inputClass}
          />
        </label>
        {/* Hors du label : l'indication décrit le champ sans faire partie de son nom */}
        <p id={hintId} className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          Au moins {PASSWORD_MIN_LENGTH} caractères.
        </p>
      </div>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Confirmer le nouveau mot de passe</span>
        <input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          value={fields.confirmPassword}
          onChange={update("confirmPassword")}
          className={inputClass}
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Modification…" : "Changer le mot de passe"}
      </button>
      {message && <p role="status" className="text-sm text-green-700 dark:text-green-400">✓ {message}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
