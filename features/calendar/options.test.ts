import { describe, expect, it } from "vitest";
import { SeizureTrigger, SeizureType } from "@/app/generated/prisma/enums";
import {
  formatTriggers,
  normalizeTriggers,
  SEIZURE_TRIGGER_LABELS,
  SEIZURE_TRIGGERS,
  SEIZURE_TYPE_LABELS,
  SEIZURE_TYPES,
  triggerLabels,
} from "@/features/calendar/options";

describe("codes des types et déclencheurs", () => {
  it("correspondent exactement aux énumérations Prisma", () => {
    expect([...SEIZURE_TYPES]).toEqual(Object.values(SeizureType));
    expect([...SEIZURE_TRIGGERS]).toEqual(Object.values(SeizureTrigger));
  });

  it("ont chacun un libellé français", () => {
    expect(Object.keys(SEIZURE_TYPE_LABELS)).toEqual([...SEIZURE_TYPES]);
    expect(Object.keys(SEIZURE_TRIGGER_LABELS)).toEqual([...SEIZURE_TRIGGERS]);
  });
});

describe("triggerLabels et formatTriggers", () => {
  it("affiche « Aucun identifié » pour une liste vide", () => {
    expect(triggerLabels([])).toEqual(["Aucun identifié"]);
    expect(formatTriggers([])).toBe("Aucun identifié");
  });

  it("joint plusieurs déclencheurs", () => {
    expect(formatTriggers(["FATIGUE", "STRESS"])).toBe("Fatigue, Stress");
  });
});

describe("normalizeTriggers", () => {
  it("retire les doublons et range dans l'ordre de la liste", () => {
    expect(normalizeTriggers(["STRESS", "FATIGUE", "STRESS"])).toEqual(["FATIGUE", "STRESS"]);
  });
});
