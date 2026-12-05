import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/features/auth/auth";
import SignOutButton from "@/features/auth/SignOutButton";
import ProfileForm from "@/features/account/ProfileForm";
import ChangePasswordForm from "@/features/account/ChangePasswordForm";
import ExportButton from "@/features/account/ExportButton";
import DeleteAccountForm from "@/features/account/DeleteAccountForm";
import AddEmailForm from "@/features/account/AddEmailForm";
import { visibleEmail } from "@/features/auth/username";
import ConsentForm from "@/features/community-stats/ConsentForm";
import ConsentInfo from "@/features/community-stats/ConsentInfo";
import { getStatsConsent } from "@/features/community-stats/repository";

export const metadata: Metadata = { title: "Gestion du compte" };

// Fuseau fixe : la date affichée ne dépend pas du fuseau du serveur
const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

const sectionClass = "space-y-3 rounded-xl border border-zinc-200 p-4 sm:p-5 dark:border-zinc-700";

async function AccountContent() {
  await connection();

  // Le proxy ne vérifie que la présence du cookie : le contrôle réel se fait ici
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const { user } = session;
  // Compte inscrit avec un identifiant : l'adresse factice n'est jamais affichée
  const email = visibleEmail(user.email);
  const statsConsent = await getStatsConsent(user.id);

  return (
    <div className="space-y-6">
      <section aria-labelledby="infos-compte" className={sectionClass}>
        <h2 id="infos-compte" className="text-xl font-semibold">Informations du compte</h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
          {user.username && (
            <>
              <dt className="font-medium text-zinc-600 dark:text-zinc-400">Identifiant</dt>
              <dd className="break-all">{user.displayUsername ?? user.username}</dd>
            </>
          )}
          <dt className="font-medium text-zinc-600 dark:text-zinc-400">Adresse e-mail</dt>
          <dd className="break-all">
            {email ?? "Aucune : compte créé avec un identifiant. Sans email, le mot de passe ne peut pas être réinitialisé."}
          </dd>
          <dt className="font-medium text-zinc-600 dark:text-zinc-400">Nom affiché</dt>
          <dd className="break-words">{user.name}</dd>
          <dt className="font-medium text-zinc-600 dark:text-zinc-400">Compte créé le</dt>
          <dd>
            <time dateTime={user.createdAt.toISOString()}>{dateFormatter.format(user.createdAt)}</time>
          </dd>
        </dl>
      </section>

      <section aria-labelledby="modifier-infos" className={sectionClass}>
        <h2 id="modifier-infos" className="text-xl font-semibold">Modifier mes informations</h2>
        {email && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            L&apos;adresse e-mail ne peut pas être modifiée depuis cette page.
          </p>
        )}
        <ProfileForm initialName={user.name} />
      </section>

      {!email && (
        <section aria-labelledby="ajouter-email" className={sectionClass}>
          <h2 id="ajouter-email" className="text-xl font-semibold">Ajouter une adresse e-mail</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Facultatif. Avec une adresse confirmée, tu pourras réinitialiser ton mot de passe en
            cas d&apos;oubli et te connecter avec ton identifiant ou ton email. Un lien de
            confirmation est envoyé à l&apos;adresse saisie.
          </p>
          <AddEmailForm />
        </section>
      )}

      <section aria-labelledby="securite" className={sectionClass}>
        <h2 id="securite" className="text-xl font-semibold">Sécurité</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Ton mot de passe actuel est demandé. Après le changement, tes autres appareils sont
          déconnectés.
        </p>
        <ChangePasswordForm />
      </section>

      <section aria-labelledby="session" className={sectionClass}>
        <h2 id="session" className="text-xl font-semibold">Session</h2>
        <p className="text-sm">Ferme ta session sur cet appareil.</p>
        <SignOutButton
          label="Me déconnecter"
          className="rounded border px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
        />
      </section>

      <section id="statistiques-globales" aria-labelledby="titre-statistiques-globales" className={sectionClass}>
        <h2 id="titre-statistiques-globales" className="text-xl font-semibold">Statistiques globales anonymisées</h2>
        <p className="text-sm font-medium">
          Choix actuel :{" "}
          {statsConsent === null
            ? "pas encore de réponse (tes données ne sont pas utilisées)"
            : statsConsent.consented
              ? "tu contribues aux statistiques globales"
              : "tu ne contribues pas aux statistiques globales"}
        </p>
        <ConsentInfo />
        <ConsentForm initial={statsConsent} />
      </section>

      <section aria-labelledby="exporter" className={sectionClass}>
        <h2 id="exporter" className="text-xl font-semibold">Exporter mes données</h2>
        <p className="text-sm">
          Un fichier JSON avec ton profil, tes crises, tes rendez-vous, tes traitements, ta fiche
          d&apos;urgence et ton choix pour les statistiques globales. Il ne contient
          ni mot de passe ni jeton de connexion.
        </p>
        <ExportButton />
      </section>

      <section aria-labelledby="supprimer" className="space-y-3 rounded-xl border border-red-600 p-4 sm:p-5">
        <h2 id="supprimer" className="text-xl font-semibold">Supprimer mon compte</h2>
        <p className="text-sm">
          Toutes tes données seront effacées définitivement. Une confirmation avec ton mot de
          passe est demandée.
        </p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}

export default function GestionComptePage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">Gestion du compte</h1>
      <Suspense fallback={<p>Chargement…</p>}>
        <AccountContent />
      </Suspense>
    </div>
  );
}
