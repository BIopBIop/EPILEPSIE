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
    <section
      aria-labelledby="consentement-statistiques"
      className="w-full max-w-2xl space-y-3 rounded-xl border border-blue-600 p-4 sm:p-5"
    >
      <h2 id="consentement-statistiques" className="text-lg font-semibold">
        {t.communityStats.promptTitle}
      </h2>
      <ConsentInfo />
      <ConsentForm initial={null} />
    </section>
  );
}
