import { z } from "zod";
import { MIN_BIRTH_YEAR } from "@/features/community-stats/options";

// Validation du choix de participation, côté serveur (référence) et formulaire.
// L'année maximale dépend de la date du jour : elle est passée en paramètre.

export function statsConsentSchema(currentYear: number) {
  return z
    .object({
      consented: z.boolean({ error: "Choisis si tu acceptes de contribuer ou non." }),
      birthYear: z
        .number({ error: "Année de naissance invalide." })
        .int("Année de naissance invalide.")
        .min(MIN_BIRTH_YEAR, `L'année de naissance doit être comprise entre ${MIN_BIRTH_YEAR} et ${currentYear}.`)
        .max(currentYear, `L'année de naissance doit être comprise entre ${MIN_BIRTH_YEAR} et ${currentYear}.`)
        .nullable(),
    })
    .strict();
}

export type StatsConsentInput = z.infer<ReturnType<typeof statsConsentSchema>>;
