import { Suspense } from "react";
import Link from "next/link";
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
      <div className="w-full max-w-sm space-y-4 rounded-xl border p-6">
        <p role="alert">{t.auth.invalidLink}</p>
        <Link href="/mot-de-passe-oublie" className="underline">
          {t.auth.requestNewLink}
        </Link>
      </div>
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
    <Suspense fallback={<p aria-live="polite">{t.common.loading}</p>}>
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}