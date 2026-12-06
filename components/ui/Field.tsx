import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/components/ui/cn";

// Champs de formulaire. Ce sont les éléments natifs (<input>, <select>, <textarea>) avec le
// style du site : toutes leurs propriétés restent disponibles (value, onChange, required,
// aria-describedby…). L'association au libellé reste explicite dans chaque formulaire :
//
//   <Field label={t.x.name} hint={t.x.nameHint} hintId={hintId}>
//     <Input aria-describedby={hintId} … />
//   </Field>
//
// Field enveloppe le champ dans son <label> : le libellé devient le nom accessible du champ.
// L'aide est placée hors du label (aria-describedby), pour ne pas allonger ce nom.

export const controlClasses =
  "w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-ink-subtle focus:border-brand-line focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger-text";

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cn(controlClasses, className)} {...rest} />;
}

export function Select({ className, ...rest }: ComponentProps<"select">) {
  return <select className={cn(controlClasses, "pr-8", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cn(controlClasses, "leading-6", className)} {...rest} />;
}

// Case à cocher ou bouton radio avec son libellé à droite
type ChoiceProps = Omit<ComponentProps<"input">, "type"> & {
  type?: "checkbox" | "radio";
  label: ReactNode;
};

export function Choice({ type = "checkbox", label, className, ...rest }: ChoiceProps) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-sm text-ink", className)}>
      <input type={type} className="mt-0.5 h-4 w-4 shrink-0 accent-brand" {...rest} />
      <span>{label}</span>
    </label>
  );
}

export const labelClasses = "mb-1.5 block text-sm font-medium text-ink";
export const hintClasses = "mt-1.5 block text-xs text-ink-muted";

type FieldProps = {
  label: ReactNode;
  /** Aide sous le champ ; lier hintId au champ par aria-describedby */
  hint?: ReactNode;
  hintId?: string;
  className?: string;
  children: ReactNode;
};

export function Field({ label, hint, hintId, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label className="block">
        <span className={labelClasses}>{label}</span>
        {children}
      </label>
      {hint && (
        <p id={hintId} className={hintClasses}>
          {hint}
        </p>
      )}
    </div>
  );
}

// Groupe de champs (<fieldset>) avec sa légende et une aide facultative
type FieldsetProps = {
  legend: ReactNode;
  hint?: ReactNode;
  hintId?: string;
  /** Encadré autour du groupe */
  boxed?: boolean;
  className?: string;
  children: ReactNode;
};

export function Fieldset({ legend, hint, hintId, boxed = false, className, children }: FieldsetProps) {
  return (
    <fieldset className={cn(boxed && "rounded-xl border border-line p-4", className)}>
      <legend className={cn("text-sm font-medium text-ink", boxed ? "px-1" : "mb-1.5")}>{legend}</legend>
      {hint && (
        <p id={hintId} className="mb-2 text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {children}
    </fieldset>
  );
}
