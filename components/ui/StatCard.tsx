import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

// Chiffre clé d'un tableau de bord : libellé, valeur en grand, précision facultative.
type StatCardProps = {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
};

export default function StatCard({ label, value, hint, className }: StatCardProps) {
  return (
    <div className={cn("rounded-2xl border border-line bg-surface p-5", className)}>
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
