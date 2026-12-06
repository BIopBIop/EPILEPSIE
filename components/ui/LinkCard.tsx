import Link from "next/link";
import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import IconTile, { type IconTone } from "@/components/ui/IconTile";
import { cn } from "@/components/ui/cn";

// Cartes de présentation.
// - LinkCard : carte entièrement cliquable vers une page (icône, titre, description, flèche).
// - FeatureCard : carte descriptive non cliquable (tuile d'icône, titre, texte).

type LinkCardProps = {
  href: string;
  icon: IconName;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
};

export function LinkCard({ href, icon, title, description, className }: LinkCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-4 rounded-2xl bg-surface-muted p-5 text-ink transition-colors hover:bg-brand-soft",
        className,
      )}
    >
      <Icon name={icon} className="text-xl text-brand-text" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {description && <span className="block text-sm text-ink-muted">{description}</span>}
      </span>
      <Icon
        name="arrowRight"
        className="text-lg text-brand-text transition-transform group-hover:translate-x-0.5 max-sm:hidden"
      />
      <Icon name="chevronRight" className="text-lg text-brand-text sm:hidden" />
    </Link>
  );
}

type FeatureCardProps = {
  icon: IconName;
  tone?: IconTone;
  title: ReactNode;
  children: ReactNode;
  /** Niveau du titre selon la page ; h3 par défaut (sous un h2 de section) */
  headingLevel?: 2 | 3;
  className?: string;
};

export function FeatureCard({ icon, tone, title, children, headingLevel = 3, className }: FeatureCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article
      className={cn(
        "flex gap-4 rounded-2xl border border-line bg-surface p-5 max-sm:items-start sm:flex-col sm:p-6",
        className,
      )}
    >
      <IconTile name={icon} tone={tone} />
      <div className="space-y-1.5">
        <Heading className="text-lg font-semibold text-ink">{title}</Heading>
        <p className="text-sm leading-6 text-ink-muted">{children}</p>
      </div>
    </article>
  );
}
