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
import { Panel } from "@/components/ui/Card";
import { Page } from "@/components/ui/Layout";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.account.title };
}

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
      <Panel id="infos-compte" title={a.infoTitle}>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[max-content_1fr]">
          {user.username && (
            <>
              <dt className="font-medium text-ink-muted">{a.username}</dt>
              <dd className="break-all text-ink">{user.displayUsername ?? user.username}</dd>
            </>
          )}
          <dt className="font-medium text-ink-muted">{a.emailAddress}</dt>
          <dd className="break-all text-ink">{email ?? a.noEmail}</dd>
          <dt className="font-medium text-ink-muted">{a.displayName}</dt>
          <dd className="break-words text-ink">{user.name}</dd>
          <dt className="font-medium text-ink-muted">{a.createdOn}</dt>
          <dd className="text-ink">
            <time dateTime={user.createdAt.toISOString()}>{dateFormatter.format(user.createdAt)}</time>
          </dd>
        </dl>
      </Panel>

      <Panel id="modifier-infos" title={a.editTitle} description={email ? a.emailNotEditable : undefined}>
        <ProfileForm initialName={user.name} />
      </Panel>

      {!email && (
        <Panel id="ajouter-email" title={a.addEmailTitle} description={a.addEmailHelp}>
          <AddEmailForm />
        </Panel>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Panel id="langue" title={t.language.label} description={t.language.accountHelp}>
          <LanguageSwitcher />
        </Panel>

        <Panel id="theme" title={t.theme.label} description={t.theme.accountHelp}>
          <ThemeToggle showLabel />
        </Panel>
      </div>

      <Panel id="securite" title={a.securityTitle} description={a.securityHelp}>
        <ChangePasswordForm />
      </Panel>

      <Panel id="session" title={a.sessionTitle} description={a.sessionHelp}>
        <SignOutButton label={a.signOutButton} />
      </Panel>

      <Panel
        id="titre-statistiques-globales"
        sectionId="statistiques-globales"
        title={a.communityStatsTitle}
        description={
          <span className="font-medium text-ink">
            {a.currentChoice}{" "}
            {statsConsent === null ? a.choiceNone : statsConsent.consented ? a.choiceYes : a.choiceNo}
          </span>
        }
      >
        <ConsentInfo />
        <ConsentForm initial={statsConsent} />
      </Panel>

      <Panel id="exporter" title={a.exportTitle} description={a.exportHelp}>
        <ExportButton />
      </Panel>

      <Panel id="supprimer" title={a.deleteButton} description={a.deleteHelp} tone="danger">
        <DeleteAccountForm />
      </Panel>
    </div>
  );
}

export default async function GestionComptePage() {
  const { t } = await getI18n();
  return (
    <Page title={t.account.title} width="md">
      <Suspense fallback={<p className="text-ink-muted">{t.common.loading}</p>}>
        <AccountContent />
      </Suspense>
    </Page>
  );
}
