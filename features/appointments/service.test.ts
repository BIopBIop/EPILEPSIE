import { beforeEach, describe, expect, it } from "vitest";
import {
  createAppointment,
  editAppointment,
  removeAppointment,
  type AppointmentRepository,
} from "@/features/appointments/service";
import { MAX_APPOINTMENTS_PER_USER } from "@/features/appointments/limits";
import { fakeAppointment } from "@/features/appointments/fixtures";
import type { Appointment } from "@/features/appointments/types";

// Dépôt en mémoire : la logique métier est testée sans base de données
type Row = Appointment & { userId: string };

function memoryRepository() {
  const rows: Row[] = [];
  let next = 1;
  const strip = ({ userId: _userId, ...rest }: Row): Appointment => {
    void _userId;
    return rest;
  };
  const repo: AppointmentRepository = {
    async countByUser(userId) {
      return rows.filter((r) => r.userId === userId).length;
    },
    async create(userId, data) {
      const row = { id: `a${next++}`, userId, ...data };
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

const { id: _id, ...valid } = fakeAppointment();
void _id;

let memory: ReturnType<typeof memoryRepository>;
beforeEach(() => {
  memory = memoryRepository();
});

describe("createAppointment", () => {
  it("crée le rendez-vous pour l'utilisateur de la session", async () => {
    const result = await createAppointment(memory.repo, "user-a", { ...valid, userId: "user-b" });
    expect(result).toMatchObject({ ok: true, data: { type: valid.type } });
    expect(memory.rows[0].userId).toBe("user-a");
  });

  it("refuse une entrée invalide avec le message du champ", async () => {
    const result = await createAppointment(memory.repo, "user-a", { ...valid, type: "Inconnu" });
    expect(result).toEqual({
      ok: false,
      error: { code: "invalid_input", message: "Type de rendez-vous invalide" },
    });
    expect(memory.rows).toHaveLength(0);
  });

  it("refuse au-delà du plafond par utilisateur", async () => {
    memory.repo.countByUser = async () => MAX_APPOINTMENTS_PER_USER;
    const result = await createAppointment(memory.repo, "user-a", valid);
    expect(result).toMatchObject({ ok: false, error: { code: "limit_reached" } });
  });
});

describe("editAppointment et removeAppointment", () => {
  it("modifie et supprime son propre rendez-vous", async () => {
    const created = await createAppointment(memory.repo, "user-a", valid);
    if (!created.ok) throw new Error("création refusée");
    const id = created.data.id;

    const edited = await editAppointment(memory.repo, "user-a", id, { ...valid, observations: "RAS" });
    expect(edited).toMatchObject({ ok: true, data: { observations: "RAS" } });

    expect(await removeAppointment(memory.repo, "user-a", id)).toEqual({ ok: true, data: null });
    expect(memory.rows).toHaveLength(0);
  });

  it("traite le rendez-vous d'un autre utilisateur comme introuvable", async () => {
    const created = await createAppointment(memory.repo, "user-a", valid);
    if (!created.ok) throw new Error("création refusée");
    const id = created.data.id;

    expect(await editAppointment(memory.repo, "user-b", id, valid)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(await removeAppointment(memory.repo, "user-b", id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(memory.rows).toHaveLength(1);
  });

  it("refuse un identifiant non textuel", async () => {
    expect(await removeAppointment(memory.repo, "user-a", 42)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });
});
