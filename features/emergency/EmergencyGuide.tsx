import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";
import { getI18n } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

// Numéros d'urgence : SAMU (France) et numéro européen, réutilisés par la page Contact
export const SAMU = "15";
export const EUROPEAN_EMERGENCY = "112";

// Les bons gestes face à une crise, pour un témoin : quand appeler les secours et quatre
// étapes numérotées. Sur téléphone, deux boutons lancent l'appel (15 et 112).
// Texte général, identique pour tous : aucune donnée personnelle.
type EmergencyGuideProps = {
  /** Lien vers la fiche complète /urgence (inutile sur cette page) */
  showFullLink?: boolean;
  className?: string;
};

export default async function EmergencyGuide({ showFullLink = true, className }: EmergencyGuideProps) {
  const { t } = await getI18n();
  const h = t.home;

  const fullLink = showFullLink && (
    <Link href="/urgence" className="inline-flex items-center gap-1 text-sm font-semibold text-danger-text underline underline-offset-4">
      {h.emergencyLink}
      <Icon name="arrowRight" />
    </Link>
  );

  return (
    <section
      aria-labelledby="gestes-urgence"
      className={cn(
        "grid gap-6 rounded-3xl border border-danger-line bg-danger-soft p-6 sm:p-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10",
        className,
      )}
    >
      <div className="space-y-4">
        <h2 id="gestes-urgence" className="text-2xl font-semibold text-danger-text sm:text-3xl">
          {h.emergencyTitle}
        </h2>
        <p className="leading-7 text-ink">
          {rich(h.emergencyText, {
            samu: <strong>{SAMU}</strong>,
            eu: <strong>{EUROPEAN_EMERGENCY}</strong>,
          })}
        </p>
        {/* Appel direct : utile sur téléphone uniquement */}
        <div className="flex gap-3 sm:hidden">
          <a href={`tel:${SAMU}`} className={cn(buttonClasses({ variant: "danger", size: "lg" }), "flex-1")}>
            <Icon name="phone" />
            {h.call15}
          </a>
          <a href={`tel:${EUROPEAN_EMERGENCY}`} aria-label={h.call112} className={buttonClasses({ variant: "danger-outline", size: "lg" })}>
            {EUROPEAN_EMERGENCY}
          </a>
        </div>
        <div className="max-lg:hidden">{fullLink}</div>
      </div>

      <ol aria-label={h.emergencyStepsLabel} className="grid content-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {h.emergencySteps.map((step, index) => (
          <li key={step} className="flex gap-3 rounded-2xl bg-surface p-4 text-sm leading-6 text-ink">
            <span aria-hidden="true" className="font-display font-semibold text-danger-text">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      <div className="lg:hidden">{fullLink}</div>
    </section>
  );
}
