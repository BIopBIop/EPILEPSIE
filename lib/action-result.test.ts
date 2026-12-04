import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ACTION_ERROR_MESSAGES, fail, firstIssueMessage, ok } from "@/lib/action-result";

describe("action-result", () => {
  it("ok place la valeur dans data", () => {
    expect(ok({ id: "1" })).toEqual({ ok: true, data: { id: "1" } });
  });

  it("fail utilise le message générique du code par défaut", () => {
    expect(fail("internal")).toEqual({
      ok: false,
      error: { code: "internal", message: ACTION_ERROR_MESSAGES.internal },
    });
  });

  it("fail accepte un message précis", () => {
    expect(fail("not_found", "Introuvable.")).toEqual({
      ok: false,
      error: { code: "not_found", message: "Introuvable." },
    });
  });

  it("firstIssueMessage renvoie le premier message du schéma", () => {
    const parsed = z.object({ a: z.string().min(1, "A requis"), b: z.string().min(1, "B requis") })
      .safeParse({ a: "", b: "" });
    expect(!parsed.success && firstIssueMessage(parsed.error)).toBe("A requis");
  });

  it("firstIssueMessage se replie sur le message générique", () => {
    expect(firstIssueMessage({ issues: [] })).toBe(ACTION_ERROR_MESSAGES.invalid_input);
  });
});
