import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.legal.privacyTitle, description: t.legal.privacyDescription };
}

// Dernière mise à jour du texte. À modifier à chaque changement de contenu.
const UPDATED_AT = "2026-12-06";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

// Texte juridique : la version française fait foi et n'est pas traduite. Les autres langues
// affichent un avertissement dans leur langue au-dessus du texte (marqué lang="fr").
export default async function ConfidentialitePage() {
  const { t, locale } = await getI18n();
  return (
    <div lang="fr" className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10 leading-7 text-ink sm:px-6 sm:py-14">
      {t.legal.frenchOnly && (
        <div lang={locale}>
          <Alert>{t.legal.frenchOnly}</Alert>
        </div>
      )}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold sm:text-4xl">Politique de confidentialité</h1>
        <p className="text-sm text-ink-muted">
          Dernière mise à jour : <time dateTime={UPDATED_AT}>06/12/2026</time>
        </p>
      </header>

      <Section title="Qui est responsable de vos données ?">
        <p>
          Le responsable du traitement est [À COMPLÉTER : nom ou raison sociale de l&apos;éditeur].
          Contact : [À COMPLÉTER : adresse email dédiée].
        </p>
      </Section>

      <Section title="Quelles données collectons-nous ?">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Compte</strong> : prénom, adresse email, mot de passe (stocké sous forme
            chiffrée, jamais en clair), état de vérification de l&apos;email, langue
            d&apos;affichage choisie.
          </li>
          <li>
            <strong>Session</strong> : jeton de connexion, adresse IP et navigateur utilisés,
            date d&apos;expiration.
          </li>
          <li>
            <strong>Journal des crises</strong> : date, heure, type, durée et déclencheur de
            chaque crise que vous notez. Ce sont des <strong>données de santé</strong>.
          </li>
          <li>
            <strong>Fiche d&apos;urgence</strong> (facultative) : nom, personne à contacter,
            type d&apos;épilepsie, médicaments, allergies, coordonnées du neurologue. Ce sont
            aussi des données de santé.
          </li>
          <li>
            <strong>Statistiques globales</strong> (facultatif) : votre accord ou votre refus de
            contribuer et, si vous la donnez, l&apos;année de naissance de la personne suivie.
          </li>
        </ul>
        <p>
          Le calendrier de démonstration de la page d&apos;accueil utilise des données
          fictives et n&apos;enregistre rien.
        </p>
      </Section>

      <Section title="Pourquoi ces données ?">
        <ul className="list-disc space-y-1 pl-6">
          <li>Créer et sécuriser votre compte, vous envoyer les emails de confirmation et de réinitialisation du mot de passe.</li>
          <li>Vous permettre de suivre vos crises, d&apos;en consulter les statistiques et d&apos;exporter un journal PDF.</li>
          <li>Afficher et imprimer votre fiche d&apos;urgence.</li>
        </ul>
        <p>
          Base légale : exécution du service que vous demandez (compte) et votre consentement
          explicite pour les données de santé, que vous exprimez en les saisissant.
          [À COMPLÉTER : confirmer la base légale avec le juriste ou le DPO.]
        </p>
        <p>Vos données ne sont ni vendues, ni utilisées à des fins publicitaires.</p>
      </Section>

      <Section title="Statistiques globales anonymisées">
        <p>
          Si vous l&apos;acceptez explicitement, vos crises (date, type et déclencheurs), le nom
          de vos traitements en cours (sans la dose) et l&apos;année de naissance que vous avez
          donnée servent à calculer chaque jour des{" "}
          <Link href="/statistiques-globales" className="font-medium text-brand-text underline underline-offset-4">statistiques globales</Link>.
          Votre nom, votre email, votre identifiant, vos notes et vos rendez-vous ne sont jamais
          utilisés. Seuls des totaux portant sur au moins 10 personnes sont publiés ; aucune copie
          nominative n&apos;est conservée.
        </p>
        <p>
          Cette participation est facultative. Vous pouvez la refuser ou la retirer à tout moment
          dans la gestion de votre compte : le retrait s&apos;applique au calcul suivant (sous
          24 heures) et efface votre année de naissance. Base légale : votre consentement
          explicite. [À COMPLÉTER : confirmer avec le juriste ou le DPO.]
        </p>
      </Section>

      <Section title="Qui héberge et qui traite vos données ?">
        <ul className="list-disc space-y-1 pl-6">
          <li>Base de données : Neon (PostgreSQL), région [À COMPLÉTER : région réellement utilisée].</li>
          <li>Hébergement de l&apos;application : [À COMPLÉTER : hébergeur].</li>
          <li>Envoi des emails : Resend.</li>
        </ul>
        <p>
          [À COMPLÉTER : indiquer les éventuels transferts hors Union européenne et les
          garanties associées.] L&apos;application n&apos;est pas, à ce jour, hébergée chez un
          hébergeur certifié HDS : [À COMPLÉTER : position du juriste ou du DPO avant ouverture
          au public].
        </p>
      </Section>

      <Section title="Combien de temps conservons-nous vos données ?">
        <ul className="list-disc space-y-1 pl-6">
          <li>Compte, crises et fiche d&apos;urgence : jusqu&apos;à la suppression de votre compte. [À COMPLÉTER : durée en cas d&apos;inactivité prolongée.]</li>
          <li>Choix de participation aux statistiques globales : jusqu&apos;à la suppression de votre compte (année de naissance effacée en cas de retrait).</li>
          <li>Statistiques globales : seuls des totaux anonymisés sont conservés, 30 jours au plus pour chaque calcul quotidien.</li>
          <li>Sessions : jusqu&apos;à leur expiration ou votre déconnexion.</li>
          <li>Jetons de vérification et de réinitialisation : 1 heure pour la réinitialisation, puis supprimés ou expirés.</li>
          <li>Sauvegardes : [À COMPLÉTER : durée de rétention chez l&apos;hébergeur].</li>
        </ul>
      </Section>

      <Section title="Vos droits">
        <p>
          Vous pouvez demander l&apos;accès à vos données, leur rectification, leur effacement,
          la limitation ou l&apos;opposition à leur traitement, leur portabilité, et retirer
          votre consentement à tout moment. Vous pouvez déjà modifier ou supprimer chaque crise
          depuis votre calendrier et exporter votre journal en PDF.
        </p>
        <p>
          Pour exercer vos droits : [À COMPLÉTER : adresse email]. Vous pouvez aussi
          introduire une réclamation auprès de la{" "}
          <a
            href="https://www.cnil.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
          >
            CNIL
            <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
          </a>
          .
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          Le site utilise un cookie de session, nécessaire à la connexion, et un cookie
          « langue » qui retient la langue d&apos;affichage (français ou anglais) pendant un an.
          Ce dernier n&apos;est déposé que si vous choisissez une langue ou si vous vous
          connectez avec une langue enregistrée dans votre compte ; il ne contient que le code
          de la langue (« fr » ou « en »). Il n&apos;utilise ni cookie publicitaire ni outil de
          mesure d&apos;audience.
          [À COMPLÉTER : à vérifier si un outil de mesure est ajouté.]
        </p>
      </Section>

      <p className="text-sm text-ink-muted">
        Voir aussi les <Link href="/mentions-legales" className="font-medium text-brand-text underline underline-offset-4">mentions légales</Link>.
        Ce site ne remplace pas un avis médical.
      </p>
    </div>
  );
}