import { Suspense } from "react";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import AuthCard, { AuthScreen } from "@/features/auth/AuthCard";
import ResetPasswordForm from "@/features/auth/ResetPasswordForm";
import { getI18n } from "@/lib/i18n/server";

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ token }, { t }] = await Promise.all([searchParams, getI18n()]);

  if (!token) {
    return (
      <AuthCard title={t.auth.newPasswordTitle}>
        <Alert tone="danger" role="alert">
          <p>{t.auth.invalidLink}</p>
        </Alert>
        <ButtonLink href="/mot-de-passe-oublie" block>
          {t.auth.requestNewLink}
        </ButtonLink>
      </AuthCard>
    );
  }

  return <ResetPasswordForm token={token} />;
}

export default async function ReinitialiserMotDePassePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { t } = await getI18n();
  return (
    <AuthScreen>
      <Suspense fallback={<p aria-live="polite" className="text-ink-muted">{t.common.loading}</p>}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthScreen>
  );
}