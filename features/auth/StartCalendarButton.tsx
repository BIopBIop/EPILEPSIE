"use client";

import { ButtonLink } from "@/components/ui/Button";
import { authClient } from "@/features/auth/auth-client";
import { useI18n } from "@/lib/i18n/I18nProvider";

// Boutons d'action de l'accueil, selon la session :
// - visiteur : « Commencer mon calendrier » (inscription) et « J'ai un compte » (connexion)
// - connecté : accès direct au calendrier
export default function StartCalendarButton() {
  const { data: session, isPending } = authClient.useSession();
  const { t } = useI18n();

  // Espace réservé pendant le chargement de la session : évite un clignotement
  if (isPending) return <div className="h-14" aria-hidden="true" />;

  if (session) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/calendrier" size="lg" iconAfter="arrowRight">
          {t.home.openCalendar}
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <ButtonLink href="/inscription" size="lg" iconAfter="arrowRight">
        {t.home.startCalendar}
      </ButtonLink>
      <ButtonLink href="/connexion" size="lg" variant="secondary">
        {t.home.haveAccount}
      </ButtonLink>
    </div>
  );
}
