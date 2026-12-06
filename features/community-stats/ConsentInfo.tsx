import Link from "next/link";
import { MIN_USERS } from "@/features/community-stats/options";
import { getI18n } from "@/lib/i18n/server";

// Ce qui est partagé si l'utilisateur accepte : texte commun à l'invitation et aux paramètres
export default async function ConsentInfo() {
  const { t, format } = await getI18n();
  const cs = t.communityStats;
  return (
    <div className="space-y-2 text-sm">
      <p>{cs.infoShared}</p>
      <p>{format(cs.infoThreshold, { min: MIN_USERS })}</p>
      <p>
        <Link href="/statistiques-globales" className="underline">
          {cs.seeStats}
        </Link>
      </p>
    </div>
  );
}
