import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACTION_ERROR_MESSAGES, fail, ok } from "@/lib/action-result";
import { runAction } from "@/lib/run-action";

const internal = { ok: false, error: { code: "internal", message: ACTION_ERROR_MESSAGES.internal } };

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("runAction", () => {
  it("renvoie le résultat du corps tel quel", async () => {
    expect(await runAction("test", async () => ok(1))).toEqual({ ok: true, data: 1 });
    expect(await runAction("test", async () => fail("not_found"))).toMatchObject({
      error: { code: "not_found" },
    });
  });

  it("convertit une erreur levée en internal, sans son message", async () => {
    const result = await runAction("test", async () => {
      throw new Error("relation \"Seizure\" does not exist");
    });
    expect(result).toEqual(internal);
  });

  it("journalise le nom de l'action et le type de l'erreur, jamais son message", async () => {
    const error = Object.assign(new Error("Crise tonico-clonique 08:30"), {
      name: "PrismaClientKnownRequestError",
      code: "P2002",
    });
    await runAction("addSeizure", async () => {
      throw error;
    });
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toBe("[addSeizure] erreur interne : PrismaClientKnownRequestError (P2002)");
  });

  it("gère une valeur levée qui n'est pas une Error", async () => {
    expect(await runAction("test", () => Promise.reject("texte"))).toEqual(internal);
    expect(vi.mocked(console.error).mock.calls.flat().join(" ")).not.toContain("texte");
  });
});
