import { fail, type ActionResult } from "@/lib/action-result";

// Nom technique d'une erreur, sans son message : un message Prisma peut contenir
// les valeurs envoyées, donc des données médicales. Seuls le type et le code sont gardés.
function describeError(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? `${error.name} (${code})` : error.name;
  }
  return typeof error;
}

/**
 * Exécute le corps d'une Server Action et transforme toute erreur inattendue
 * en `{ ok: false, error: { code: "internal" } }` : aucune erreur interne
 * (Prisma, réseau, bug) n'atteint le navigateur.
 *
 * Le journal ne contient que le nom de l'action et le type de l'erreur,
 * jamais les entrées ni le message d'origine.
 */
export async function runAction<T>(
  action: string,
  body: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await body();
  } catch (error) {
    console.error(`[${action}] erreur interne : ${describeError(error)}`);
    return fail("internal");
  }
}
