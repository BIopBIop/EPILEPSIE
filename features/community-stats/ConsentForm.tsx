"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { saveMyStatsConsent } from "@/features/community-stats/actions";
import { MIN_BIRTH_YEAR } from "@/features/community-stats/options";
import { statsConsentSchema } from "@/features/community-stats/schemas";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Choice, Fieldset, Input, labelClasses } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n/I18nProvider";

export type ConsentFormProps = {
  // null : la question n'a pas encore reçu de réponse (aucun choix présélectionné)
  initial: { consented: boolean; birthYear: number | null } | null;
};

// Choix explicite : « oui » n'est jamais présélectionné. L'année de naissance est facultative.
export default function ConsentForm({ initial }: ConsentFormProps) {
  const router = useRouter();
  const id = useId();
  const { t, error: translateError } = useI18n();
  const cs = t.communityStats;
  const [choice, setChoice] = useState<"yes" | "no" | null>(
    initial === null ? null : initial.consented ? "yes" : "no",
  );
  const [birthYear, setBirthYear] = useState(initial?.birthYear ? String(initial.birthYear) : "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const currentYear = new Date().getFullYear();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setMessage("");
    setError("");
    if (choice === null) {
      setError(cs.chooseError);
      return;
    }

    const consented = choice === "yes";
    const trimmed = birthYear.trim();
    const input = { consented, birthYear: consented && trimmed !== "" ? Number(trimmed) : null };
    // Contrôle immédiat ; le serveur refait la même validation
    const check = statsConsentSchema(currentYear).safeParse(input);
    if (!check.success) {
      setError(translateError(check.error.issues[0]?.message ?? cs.invalid));
      return;
    }

    setLoading(true);
    const result = await saveMyStatsConsent(check.data);
    setLoading(false);
    if (!result.ok) {
      setError(translateError(result.error.message));
      return;
    }
    if (!result.data.consented) setBirthYear("");
    setMessage(result.data.consented ? cs.savedYes : cs.savedNo);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Fieldset legend={cs.consentQuestion}>
        <div className="space-y-2">
          <Choice
            type="radio"
            name={`${id}-choix`}
            value="yes"
            checked={choice === "yes"}
            onChange={() => setChoice("yes")}
            label={cs.consentYes}
          />
          <Choice
            type="radio"
            name={`${id}-choix`}
            value="no"
            checked={choice === "no"}
            onChange={() => setChoice("no")}
            label={cs.consentNo}
          />
        </div>
      </Fieldset>

      {choice === "yes" && (
        <label className="block">
          <span className={labelClasses}>{cs.birthYear}</span>
          <span id={`${id}-aide`} className="mb-1.5 block text-xs text-ink-muted">
            {cs.birthYearHelp}
          </span>
          <Input
            type="number"
            inputMode="numeric"
            min={MIN_BIRTH_YEAR}
            max={currentYear}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            aria-describedby={`${id}-aide`}
            aria-invalid={error ? true : undefined}
            className="w-32"
          />
        </label>
      )}

      <Button type="submit" disabled={loading}>
        {loading ? t.common.saving : cs.submit}
      </Button>
      {message && <FormMessage tone="success">{message}</FormMessage>}
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </form>
  );
}
