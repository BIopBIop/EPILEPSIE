import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";

// Boutons et liens en forme de bouton. Une seule source de styles : buttonClasses, utilisée
// par <Button> (action), <ButtonLink> (navigation interne) et tout élément qui doit
// ressembler à un bouton (lien externe, label…).
//
// Variantes :
// - primary : action principale (violet plein)
// - secondary : action secondaire (contour, texte violet)
// - ghost : action discrète (texte seul, fond au survol)
// - danger : action destructrice ou d'urgence (rouge plein)
// - danger-outline : urgence discrète (contour rouge)
// - link : lien en ligne, souligné au survol
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-outline" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const BASE =
  "inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "rounded-xl bg-brand text-brand-ink hover:bg-brand-hover",
  secondary: "rounded-xl border border-line-strong bg-surface text-brand-text hover:border-brand-line hover:bg-brand-soft",
  ghost: "rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink",
  danger: "rounded-xl bg-danger text-white hover:bg-danger-hover",
  "danger-outline": "rounded-xl border border-danger-line bg-surface text-danger-text hover:bg-danger-soft",
  link: "rounded-md text-brand-text underline-offset-4 hover:underline",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-14 px-6 text-base",
  icon: "h-11 w-11 text-lg",
  "icon-sm": "h-9 w-9 text-base",
};

export type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Pleine largeur */
  block?: boolean;
};

export function buttonClasses({ variant = "primary", size = "md", block = false }: ButtonStyle = {}): string {
  // Un lien en ligne n'a ni hauteur minimale ni marge intérieure
  const sizing = variant === "link" ? "text-sm" : SIZES[size];
  return cn(BASE, VARIANTS[variant], sizing, block && "w-full");
}

type ContentProps = {
  /** Icône avant le texte */
  icon?: IconName;
  /** Icône après le texte (flèche…) */
  iconAfter?: IconName;
  children?: ReactNode;
};

function Content({ icon, iconAfter, children }: ContentProps) {
  return (
    <>
      {icon && <Icon name={icon} />}
      {children}
      {iconAfter && <Icon name={iconAfter} />}
    </>
  );
}

type ButtonProps = ComponentProps<"button"> & ButtonStyle & ContentProps;

export function Button({ variant, size, block, icon, iconAfter, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonClasses({ variant, size, block }), className)} {...rest}>
      <Content icon={icon} iconAfter={iconAfter}>{children}</Content>
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyle & ContentProps;

export function ButtonLink({ variant, size, block, icon, iconAfter, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses({ variant, size, block }), className)} {...rest}>
      <Content icon={icon} iconAfter={iconAfter}>{children}</Content>
    </Link>
  );
}
