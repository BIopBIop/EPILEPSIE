import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mentions légales",
};

export default function MentionsLegalesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10">
      <h1 className="text-3xl font-bold">Mentions légales</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Éditeur du site</h2>
        <p>
          [À COMPLÉTER : nom ou raison sociale, adresse, email de contact. Pour un particulier
          qui souhaite rester anonyme, l&apos;identité peut être transmise à l&apos;hébergeur :
          à valider avec un juriste.]
        </p>
        <p>Directeur de la publication : [À COMPLÉTER].</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Hébergement</h2>
        <p>[À COMPLÉTER : nom, adresse et site de l&apos;hébergeur de l&apos;application.]</p>
        <p>Base de données : Neon, Inc. [À COMPLÉTER : adresse et région.]</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Propriété intellectuelle</h2>
        <p>
          Les articles affichés sur la page « Articles » appartiennent à leurs auteurs et sont
          publiés par Épilepsie-France et la Fondation Française pour la Recherche sur
          l&apos;Épilepsie ; chaque article renvoie vers sa source. [À COMPLÉTER : licence du
          code et des contenus propres au site.]
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Avertissement médical</h2>
        <p>
          Ce site est un outil de suivi personnel. Il ne constitue ni un dispositif médical, ni
          un avis médical. En cas d&apos;urgence, appelez le 112.
        </p>
      </section>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Voir la <Link href="/confidentialite" className="underline">politique de confidentialité</Link>.
      </p>
    </div>
  );
}