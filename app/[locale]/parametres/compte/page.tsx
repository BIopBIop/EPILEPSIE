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
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.account.title };
}

const sectionClass = "space-y-3 rounded-xl border border-zinc-200 p-4 sm:p-5 dark:border-zinc-700";

async function AccountContent() {
  await connection();

  // Le proxy ne vérifie que la présence du cookie : le contrôle réel se fait ici
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const { user } = session;
  // Compte inscrit avec un identifiant : l'adresse factice n'est jamais affichée
  const email = visibleEmail(user.email);
  const [statsConsent, { t, intlLocale }] = await Promise.all([getStatsConsent(user.id), getI18n()]);
  const a = t.account;
  // Fuseau fixe : la date affichée ne dépend pas du fuseau du serveur
  const dateFormatter = new Intl.DateTimeFormat(intlLocale, { dateStyle: "long", timeZone: "Europe/Paris" });

  return (
    <div className="space-y-6">
      <section aria-labelledby="infos-compte" className={sectionClass}>
        <h2 id="infos-compte" className="text-xl font-semibold">{a.infoTitle}</h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
          {user.username && (
            <>
              <dt className="font-medium text-zinc-600 dark:text-zinc-400">{a.username}</dt>
              <dd className="break-all">{user.displayUsername ?? user.username}</dd>
            </>
          )}
          <dt className="font-medium text-zinc-600 dark:text-zinc-400">{a.emailAddress}</dt>
          <dd className="break-all">
            {email ?? a.noEmail}
          </dd>
          <dt className="font-medium text-zinc-600 dark:text-zinc-400">{a.displayName}</dt>
          <dd className="break-words">{user.name}</dd>
          <dt className="font-medium text-zinc-600 dark:text-zinc-400">{a.createdOn}</dt>
          <dd>
            <time dateTime={user.createdAt.toISOString()}>{dateFormatter.format(user.createdAt)}</time>
          </dd>
        </dl>
      </section>

      <section aria-labelledby="modifier-infos" className={sectionClass}>
        <h2 id="modifier-infos" className="text-xl font-semibold">{a.editTitle}</h2>
        {email && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {a.emailNotEditable}
          </p>
        )}
        <ProfileForm initialName={user.name} />
      </section>

      {!email && (
        <section aria-labelledby="ajouter-email" className={sectionClass}>
          <h2 id="ajouter-email" className="text-xl font-semibold">{a.addEmailTitle}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {a.addEmailHelp}
          </p>
          <AddEmailForm />
        </section>
      )}

      <section aria-labelledby="langue" className={sectionClass}>
        <h2 id="langue" className="text-xl font-semibold">{t.language.label}</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.language.accountHelp}</p>
        <LanguageSwitcher />
      </section>

      <section aria-labelledby="theme" className={sectionClass}>
        <h2 id="theme" className="text-xl font-semibold">{t.theme.label}</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.theme.accountHelp}</p>
        <ThemeToggle showLabel />
      </section>

      <section aria-labelledby="securite" className={sectionClass}>
        <h2 id="securite" className="text-xl font-semibold">{a.securityTitle}</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{a.securityHelp}</p>
        <ChangePasswordForm />
      </section>

      <section aria-labelledby="session" className={sectionClass}>
        <h2 id="session" className="text-xl font-semibold">{a.sessionTitle}</h2>
        <p className="text-sm">{a.sessionHelp}</p>
        <SignOutButton
          label={a.signOutButton}
          className="rounded border px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
        />
      </section>

      <section id="statistiques-globales" aria-labelledby="titre-statistiques-globales" className={sectionClass}>
        <h2 id="titre-statistiques-globales" className="text-xl font-semibold">{a.communityStatsTitle}</h2>
        <p className="text-sm font-medium">
          {a.currentChoice}{" "}
          {statsConsent === null
            ? a.choiceNone
            : statsConsent.consented
              ? a.choiceYes
              : a.choiceNo}
        </p>
        <ConsentInfo />
        <ConsentForm initial={statsConsent} />
      </section>

      <section aria-labelledby="exporter" className={sectionClass}>
        <h2 id="exporter" className="text-xl font-semibold">{a.exportTitle}</h2>
        <p className="text-sm">
          {a.exportHelp}
        </p>
        <ExportButton />
      </section>

      <section aria-labelledby="supprimer" className="space-y-3 rounded-xl border border-red-600 p-4 sm:p-5">
        <h2 id="supprimer" className="text-xl font-semibold">{a.deleteButton}</h2>
        <p className="text-sm">
          {a.deleteHelp}
        </p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}

export default async function GestionComptePage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">{t.account.title}</h1>
      <Suspense fallback={<p>{t.common.loading}</p>}>
        <AccountContent />
      </Suspense>
    </div>
  );
}
