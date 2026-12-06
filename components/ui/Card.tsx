import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "@/components/ui/cn";

// Conteneurs en forme de carte.
// - Card : boîte simple (fond, bordure, coins arrondis), pour n'importe quel contenu.
// - Panel : section titrée (<section aria-labelledby>) : un titre h2, une description
//   facultative, des actions à droite, puis le contenu. Utilisée par les tableaux de bord,
//   la gestion du compte et les pages personnelles.

export type CardTone = "default" | "muted" | "brand" | "danger" | "warning";
export type CardPadding = "none" | "sm" | "md" | "lg";

const TONES: Record<CardTone, string> = {
  default: "border-line bg-surface",
  muted: "border-transparent bg-surface-muted",
  brand: "border-brand-line bg-brand-soft",
  danger: "border-danger-line bg-danger-soft",
  warning: "border-warning-line bg-warning-soft",
};

const PADDINGS: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export type CardStyle = { tone?: CardTone; padding?: CardPadding; raised?: boolean };

export function cardClasses({ tone = "default", padding = "md", raised = false }: CardStyle = {}): string {
  return cn("rounded-2xl border", TONES[tone], PADDINGS[padding], raised && "shadow-raised");
}

type CardProps<T extends ElementType> = CardStyle & {
  as?: T;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentProps<T>, "as" | "className" | "children">;

export function Card<T extends ElementType = "div">({ as, tone, padding, raised, className, children, ...rest }: CardProps<T>) {
  const Component: ElementType = as ?? "div";
  return (
    <Component className={cn(cardClasses({ tone, padding, raised }), className)} {...rest}>
      {children}
    </Component>
  );
}

type PanelProps = CardStyle & {
  /** Identifiant du titre : nom accessible de la section (aria-labelledby) */
  id: string;
  title: ReactNode;
  /** Niveau du titre ; h2 par défaut */
  headingLevel?: 2 | 3;
  description?: ReactNode;
  /** Boutons ou liens affichés à droite du titre */
  actions?: ReactNode;
  /** Identifiant de la section elle-même (ancre #…) */
  sectionId?: string;
  className?: string;
  children?: ReactNode;
};

export function Panel({
  id,
  title,
  headingLevel = 2,
  description,
  actions,
  sectionId,
  tone,
  padding,
  raised,
  className,
  children,
}: PanelProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section
      id={sectionId}
      aria-labelledby={id}
      className={cn(cardClasses({ tone, padding, raised }), "space-y-4", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Heading id={id} className="text-lg font-semibold text-ink">
            {title}
          </Heading>
          {description && <div className="text-sm text-ink-muted">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
