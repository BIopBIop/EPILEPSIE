import { ButtonLink } from "@/components/ui/Button";
import { cardClasses } from "@/components/ui/Card";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/components/ui/cn";
import { getI18n } from "@/lib/i18n/server";

// Invitation affichée aux visiteurs non connectés. Masquée à l'impression.
export default async function LoginPrompt() {
  const { t } = await getI18n();
  return (
    <aside
      aria-label={t.emergency.loginPromptLabel}
      className={cn(cardClasses({ tone: "brand" }), "flex w-full max-w-[190mm] flex-col gap-4 text-sm sm:flex-row sm:items-center print:hidden")}
    >
      <IconTile name="user" />
      <div className="flex-1 space-y-1">
        <p className="font-medium text-ink">{t.emergency.loginPrompt}</p>
        <p className="text-ink-muted">{t.emergency.loginPromptNoAccount}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/connexion" variant="secondary">
          {t.auth.signInButton}
        </ButtonLink>
        <ButtonLink href="/inscription">{t.nav.signUp}</ButtonLink>
      </div>
    </aside>
  );
}
