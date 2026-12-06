import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.legal.noticeTitle };
}

// Texte juridique : la version française fait foi et n'est pas traduite. Les autres langues
// affichent un avertissement dans leur langue au-dessus du texte (marqué lang="fr").
export default async function MentionsLegalesPage() {
  const { t, locale } = await getI18n();
  return (
    <div lang="fr" className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10 leading-7 text-ink sm:px-6 sm:py-14">
      {t.legal.frenchOnly && (
        <div lang={locale}>
          <Alert>{t.legal.frenchOnly}</Alert>
        </div>
      )}
      <h1 className="text-3xl font-bold sm:text-4xl">Mentions légales</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-ink">Éditeur du site</h2>
        <p>
          [À COMPLÉTER : nom ou raison sociale, adresse, email de contact. Pour un particulier
          qui souhaite rester anonyme, l&apos;identité peut être transmise à l&apos;hébergeur :
          à valider avec un juriste.]
        </p>
        <p>Directeur de la publication : [À COMPLÉTER].</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-ink">Hébergement</h2>
        <p>[À COMPLÉTER : nom, adresse et site de l&apos;hébergeur de l&apos;application.]</p>
        <p>Base de données : Neon, Inc. [À COMPLÉTER : adresse et région.]</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-ink">Propriété intellectuelle</h2>
        <p>
          Les articles affichés sur la page « Articles » appartiennent à leurs auteurs et sont
          publiés par Épilepsie-France et la Fondation Française pour la Recherche sur
          l&apos;Épilepsie ; chaque article renvoie vers sa source. [À COMPLÉTER : licence du
          code et des contenus propres au site.]
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-ink">Avertissement médical</h2>
        <p>
          Ce site est un outil de suivi personnel. Il ne constitue ni un dispositif médical, ni
          un avis médical. En cas d&apos;urgence, appelez le 112.
        </p>
      </section>

      <p className="text-sm text-ink-muted">
        Voir la <Link href="/confidentialite" className="font-medium text-brand-text underline underline-offset-4">politique de confidentialité</Link>.
      </p>
    </div>
  );
}