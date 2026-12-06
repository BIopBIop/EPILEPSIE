import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";

// Messages affichés à l'utilisateur.
// - Alert : encadré (information, avertissement, erreur, succès), avec une icône.
// - FormMessage : ligne courte sous un formulaire (« Enregistré », erreur de validation).
//
// Le rôle ARIA est choisi par l'appelant : role="alert" pour une erreur qui doit être
// annoncée tout de suite, role="status" pour une confirmation, rien pour un texte fixe.

export type AlertTone = "info" | "warning" | "danger" | "success";

const TONES: Record<AlertTone, { box: string; icon: IconName; iconColor: string }> = {
  info: { box: "border-line bg-surface-muted text-ink", icon: "info", iconColor: "text-brand-text" },
  warning: { box: "border-warning-line bg-warning-soft text-ink", icon: "alert", iconColor: "text-warning-text" },
  danger: { box: "border-danger-line bg-danger-soft text-ink", icon: "alert", iconColor: "text-danger-text" },
  success: { box: "border-transparent bg-success-soft text-ink", icon: "check", iconColor: "text-success-text" },
};

type AlertProps = {
  tone?: AlertTone;
  role?: "alert" | "status";
  title?: ReactNode;
  className?: string;
  children?: ReactNode;
};

export function Alert({ tone = "info", role, title, className, children }: AlertProps) {
  const style = TONES[tone];
  return (
    <div role={role} className={cn("flex gap-3 rounded-xl border p-4 text-sm", style.box, className)}>
      <Icon name={style.icon} className={cn("mt-0.5 text-base", style.iconColor)} />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

type FormMessageProps = {
  tone: "error" | "success";
  id?: string;
  className?: string;
  children: ReactNode;
};

// L'erreur est annoncée (role="alert"), le succès est un statut (role="status")
export function FormMessage({ tone, id, className, children }: FormMessageProps) {
  return tone === "error" ? (
    <p id={id} role="alert" className={cn("text-sm text-danger-text", className)}>
      {children}
    </p>
  ) : (
    <p id={id} role="status" className={cn("text-sm text-success-text", className)}>
      <span aria-hidden="true">✓ </span>
      {children}
    </p>
  );
}
