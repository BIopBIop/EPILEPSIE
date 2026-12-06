import type { ReactNode } from "react";
import { cardClasses } from "@/components/ui/Card";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/components/ui/cn";

// Carte centrée des écrans d'authentification (connexion, inscription, mot de passe oublié,
// nouveau mot de passe) : pictogramme, titre h1, contenu, puis pied facultatif.
type AuthCardProps = {
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
};

export default function AuthCard({ title, description, footer, className, children }: AuthCardProps) {
  return (
    <div className={cn(cardClasses({ padding: "lg", raised: true }), "w-full max-w-md space-y-6", className)}>
      <div className="space-y-3">
        <IconTile name="brain" />
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      {children}
      {footer && <div className="border-t border-line pt-5 text-center text-sm text-ink-muted">{footer}</div>}
    </div>
  );
}

// Fond des pages d'authentification : bandeau doux, carte centrée
export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-12rem)] flex-col items-center justify-center gap-4 bg-canvas-subtle px-4 py-12">
      {children}
    </div>
  );
}
