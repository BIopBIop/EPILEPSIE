import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";

// Pastille de texte : statut, catégorie, mention « Exemple ». Le texte porte toujours le
// sens ; la couleur ne fait que l'accompagner.
export type BadgeTone = "neutral" | "brand" | "warning" | "danger" | "success" | "outline";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-muted",
  brand: "bg-brand-soft text-brand-text",
  warning: "bg-warning-soft text-warning-text",
  danger: "bg-danger-soft text-danger-text",
  success: "bg-success-soft text-success-text",
  outline: "border border-line bg-surface text-ink-muted",
};

type BadgeProps = {
  tone?: BadgeTone;
  icon?: IconName;
  className?: string;
  children: ReactNode;
};

export default function Badge({ tone = "neutral", icon, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
        TONES[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} className={tone === "outline" ? "text-brand-text" : undefined} />}
      {children}
    </span>
  );
}
