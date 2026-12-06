// Assemble des classes CSS en ignorant les valeurs vides : cn("a", cond && "b", undefined).
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
