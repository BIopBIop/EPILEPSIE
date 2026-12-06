import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";

// Message d'une liste vide (« Aucun rendez-vous à venir. »), avec une action facultative.
type EmptyStateProps = {
  icon?: IconName;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

export default function EmptyState({ icon, children, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-2xl border border-dashed border-line-strong px-5 py-4 text-sm text-ink-muted",
        className,
      )}
    >
      <p className="flex items-center gap-2">
        {icon && <Icon name={icon} className="text-base text-ink-subtle" />}
        <span>{children}</span>
      </p>
      {action}
    </div>
  );
}
