import { Panel } from "@/components/ui/Card";
import ConsentForm from "@/features/community-stats/ConsentForm";
import ConsentInfo from "@/features/community-stats/ConsentInfo";
import { getStatsConsent } from "@/features/community-stats/repository";
import { getI18n } from "@/lib/i18n/server";

/**
 * Demande de consentement affichée tant que l'utilisateur n'a pas répondu (oui ou non).
 * Server Component : `userId` vient de la session vérifiée par la page appelante.
 */
export default async function ConsentPrompt({ userId }: { userId: string }) {
  const [consent, { t }] = await Promise.all([getStatsConsent(userId), getI18n()]);
  if (consent !== null) return null;

  return (
    <Panel id="consentement-statistiques" title={t.communityStats.promptTitle} tone="brand">
      <ConsentInfo />
      <ConsentForm initial={null} />
    </Panel>
  );
}
