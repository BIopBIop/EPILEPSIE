import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

// Mise en page commune à toutes les pages.
// - Container : largeur maximale et marges latérales.
// - Page : gabarit d'une page annexe (conteneur + en-tête h1 + contenu).
// - PageHeader : titre h1, petit texte au-dessus, introduction et actions.
// - SectionHeading : titre h2 d'une section, avec description et élément à droite.

const WIDTHS = {
  sm: "max-w-md", // formulaires de connexion
  md: "max-w-3xl", // texte, gestion du compte
  lg: "max-w-5xl", // pages personnelles
  xl: "max-w-7xl", // accueil, barre de navigation, listes de cartes
} as const;

export type ContainerWidth = keyof typeof WIDTHS;

type ContainerProps = { width?: ContainerWidth; className?: string; children: ReactNode };

export function Container({ width = "xl", className, children }: ContainerProps) {
  return <div className={cn("mx-auto w-full px-4 sm:px-6", WIDTHS[width], className)}>{children}</div>;
}

type PageHeaderProps = {
  title: ReactNode;
  eyebrow?: ReactNode;
  intro?: ReactNode;
  /** Textes secondaires sous l'introduction (avertissement, mention) */
  children?: ReactNode;
  actions?: ReactNode;
  /** Langue du titre et de l'introduction si elle diffère de la page */
  lang?: string;
};

export function PageHeader({ title, eyebrow, intro, children, actions, lang }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl space-y-3" lang={lang}>
        {eyebrow && <p className="text-sm font-semibold text-brand-text">{eyebrow}</p>}
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">{title}</h1>
        {intro && <p className="text-base leading-7 text-ink-muted">{intro}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>}
    </header>
  );
}

type PageProps = Omit<PageHeaderProps, "children"> & {
  width?: ContainerWidth;
  /** Contenu ajouté sous l'introduction, dans l'en-tête */
  headerExtra?: ReactNode;
  className?: string;
  children?: ReactNode;
};

export function Page({ width = "lg", headerExtra, className, children, ...header }: PageProps) {
  return (
    <Container width={width} className={cn("space-y-8 py-10 sm:py-14", className)}>
      <PageHeader {...header}>{headerExtra}</PageHeader>
      {children}
    </Container>
  );
}

type SectionProps = {
  /** Identifiant du titre h2 : nom accessible de la section */
  id: string;
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  width?: ContainerWidth;
  className?: string;
  children: ReactNode;
};

// Bloc d'une page : titre h2 (avec description et élément à droite), puis le contenu
export function Section({ id, title, description, aside, width = "xl", className, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className={cn("py-10 sm:py-14", className)}>
      <Container width={width} className="space-y-8">
        <SectionHeading id={id} title={title} description={description} aside={aside} />
        {children}
      </Container>
    </section>
  );
}

type SectionHeadingProps = {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Élément aligné à droite (mention, lien) */
  aside?: ReactNode;
  className?: string;
};

export function SectionHeading({ id, title, description, aside, className }: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="max-w-2xl space-y-1.5">
        <h2 id={id} className="text-2xl font-semibold text-ink sm:text-3xl">
          {title}
        </h2>
        {description && <p className="text-base leading-7 text-ink-muted">{description}</p>}
      </div>
      {aside}
    </div>
  );
}
