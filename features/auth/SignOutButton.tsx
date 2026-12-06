"use client";

import { buttonClasses } from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { authClient } from "@/features/auth/auth-client";
import { useI18n } from "@/lib/i18n/I18nProvider";

type SignOutButtonProps = { className?: string; label?: string };

export default function SignOutButton({
  className = buttonClasses({ variant: "secondary" }),
  label,
}: SignOutButtonProps) {
  const { t } = useI18n();
  async function handleSignOut() {
    await authClient.signOut();

    // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
    <button type="button" onClick={handleSignOut} className={className}>
      <Icon name="logOut" className="text-base" />
      {label ?? t.nav.signOut}
    </button>
  );
}
