import { beforeEach, describe, expect, it } from "vitest";
import {
  createSeizure,
  editSeizure,
  removeSeizure,
  type SeizureRepository,
} from "@/features/calendar/service";
import { MAX_SEIZURES_PER_USER } from "@/features/calendar/limits";
import type { SeizureData } from "@/features/calendar/schemas";
import { toSeizure } from "@/features/calendar/seizure";
import { fakeSeizure } from "@/features/calendar/fixtures";

// Dépôt en mémoire : la logique métier est testée sans base de données
type Row = SeizureData & { id: string; userId: string };

function memoryRepository() {
  const rows: Row[] = [];
  let next = 1;
  const strip = ({ id, occurredAt, timeZone, type, durationSeconds, triggers, notes }: Row) =>
    toSeizure({ id, occurredAt, timeZone, type, durationSeconds, triggers, notes });
  const repo: SeizureRepository = {
    async countByUser(userId) {
      return rows.filter((r) => r.userId === userId).length;
    },
    async create(userId, data: SeizureData) {
      const row = { id: `s${next++}`, userId, ...data };
      rows.push(row);
      return strip(row);
    },
    async updateOwned(userId, id, data) {
      const row = rows.find((r) => r.id === id && r.userId === userId);
      if (!row) return null;
      Object.assign(row, data);
      return strip(row);
    },
    async deleteOwned(userId, id) {
      const index = rows.findIndex((r) => r.id === id && r.userId === userId);
      if (index === -1) return false;
      rows.splice(index, 1);
      return true;
    },
  };
  return { repo, rows };
}

const valid = {
  date: "2026-11-25",
  time: "08:30",
  timeZone: "Europe/Paris",
  type: "ABSENCE",
  durationSeconds: 20,
  triggers: ["FATIGUE"],
  notes: null,
};

const NOT_FOUND = {
  ok: false,
  error: { code: "not_found", message: "Cette crise est introuvable. Recharge la page." },
};

let store: ReturnType<typeof memoryRepository>;
beforeEach(() => {
  store = memoryRepository();
});

describe("createSeizure", () => {
  it("enregistre la crise normalisée de l'utilisateur", async () => {
    const result = await createSeizure(store.repo, "user-a", { ...valid, durationSeconds: null });
    expect(result).toEqual({
      ok: true,
      data: fakeSeizure({ id: "s1", date: "2026-11-25", time: "08:30", durationSeconds: null }),
    });
    expect(store.rows[0].userId).toBe("user-a");
  });

  it("renvoie invalid_input sans rien enregistrer", async () => {
    const result = await createSeizure(store.repo, "user-a", { ...valid, triggers: ["?"] });
    expect(result).toEqual({ ok: false, error: { code: "invalid_input", message: "Déclencheur invalide" } });
    expect(store.rows).toHaveLength(0);
  });

  it("renvoie limit_reached quand le plafond est atteint", async () => {
    const full: SeizureRepository = { ...store.repo, countByUser: async () => MAX_SEIZURES_PER_USER };
    expect(await createSeizure(full, "user-a", valid)).toMatchObject({
      ok: false,
      error: { code: "limit_reached" },
    });
  });
});

describe("editSeizure", () => {
  it("modifie la crise de l'utilisateur", async () => {
    await createSeizure(store.repo, "user-a", valid);
    const result = await editSeizure(store.repo, "user-a", "s1", { ...valid, type: "MYOCLONIC" });
    expect(result).toEqual({
      ok: true,
      data: fakeSeizure({ id: "s1", date: "2026-11-25", time: "08:30", type: "MYOCLONIC", durationSeconds: 20 }),
    });
  });

  it("renvoie not_found, sans détail, pour la crise d'un autre utilisateur", async () => {
    await createSeizure(store.repo, "user-a", valid);
    const result = await editSeizure(store.repo, "user-b", "s1", { ...valid, type: "MYOCLONIC" });
    expect(result).toEqual(NOT_FOUND);
    expect(store.rows[0].type).toBe("ABSENCE");
  });

  it("renvoie la même réponse pour une crise inexistante", async () => {
    expect(await editSeizure(store.repo, "user-a", "inconnue", valid)).toEqual(NOT_FOUND);
  });

  it("renvoie not_found pour un identifiant invalide", async () => {
    expect(await editSeizure(store.repo, "user-a", 42, valid)).toEqual(NOT_FOUND);
  });

  it("renvoie invalid_input avant de chercher la crise", async () => {
    await createSeizure(store.repo, "user-a", valid);
    const result = await editSeizure(store.repo, "user-a", "s1", { ...valid, time: "25:00" });
    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    expect(store.rows[0].occurredAt.toISOString()).toBe("2026-11-25T07:30:00.000Z");
  });
});

describe("removeSeizure", () => {
  it("supprime la crise de l'utilisateur", async () => {
    await createSeizure(store.repo, "user-a", valid);
    expect(await removeSeizure(store.repo, "user-a", "s1")).toEqual({ ok: true, data: null });
    expect(store.rows).toHaveLength(0);
  });

  it("renvoie not_found pour la crise d'un autre utilisateur et la laisse en place", async () => {
    await createSeizure(store.repo, "user-a", valid);
    expect(await removeSeizure(store.repo, "user-b", "s1")).toEqual(NOT_FOUND);
    expect(store.rows).toHaveLength(1);
  });
});
