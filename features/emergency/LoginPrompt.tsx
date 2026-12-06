import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

// Invitation affichée aux visiteurs non connectés. Masquée à l'impression.
export default async function LoginPrompt() {
  const { t } = await getI18n();
  return (
    <aside
      aria-label={t.emergency.loginPromptLabel}
      className="w-full max-w-[190mm] space-y-3 rounded-xl border border-zinc-400 p-4 text-sm print:hidden dark:border-zinc-600"
    >
      <p>{t.emergency.loginPrompt}</p>
      <p className="text-zinc-700 dark:text-zinc-300">{t.emergency.loginPromptNoAccount}</p>
      <div className="flex gap-3">
        <Link href="/connexion" className="rounded border px-4 py-2 font-medium">
          {t.auth.signInButton}
        </Link>
        <Link
          href="/inscription"
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          {t.nav.signUp}
        </Link>
      </div>
    </aside>
  );
}