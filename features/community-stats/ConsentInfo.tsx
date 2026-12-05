import Link from "next/link";
import { MIN_USERS } from "@/features/community-stats/options";

// Ce qui est partagé si l'utilisateur accepte : texte commun à l'invitation et aux paramètres
export default function ConsentInfo() {
  return (
    <div className="space-y-2 text-sm">
      <p>
        Si tu acceptes, tes crises (date, type et déclencheurs), le nom de tes traitements en cours
        (sans la dose) et, si tu la donnes, l&apos;année de naissance de la personne suivie servent
        à calculer chaque jour des statistiques globales. Ton nom, ton email, ton identifiant, tes
        notes et tes rendez-vous ne sont jamais utilisés.
      </p>
      <p>
        Seuls des totaux portant sur au moins {MIN_USERS} personnes sont publiés : personne ne peut
        retrouver tes données. Ta participation est facultative et tu peux la retirer à tout moment
        dans la gestion du compte ; le retrait s&apos;applique au calcul suivant (sous 24 heures).
      </p>
      <p>
        <Link href="/statistiques-globales" className="underline">
          Voir les statistiques globales
        </Link>
      </p>
    </div>
  );
}
