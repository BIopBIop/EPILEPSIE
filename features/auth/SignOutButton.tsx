"use client";

import { authClient } from "@/features/auth/auth-client";

type SignOutButtonProps = { className?: string; label?: string };

export default function SignOutButton({
  className = "rounded border px-3 py-1 text-sm hover:bg-gray-200 dark:hover:bg-gray-800",
  label = "Déconnexion",
}: SignOutButtonProps) {
  async function handleSignOut() {
    await authClient.signOut();

    // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
    <button type="button" onClick={handleSignOut} className={className}>
      {label}
    </button>
  );
}
