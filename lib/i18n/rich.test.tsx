// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { rich } from "@/lib/i18n/rich";

afterEach(cleanup);

describe("rich", () => {
  it("remplace chaque {nom} par son nœud React, à sa place dans la phrase", () => {
    const { container } = render(<p>{rich("Appelle le {samu} (ou le {eu}).", { samu: <strong>15</strong>, eu: <strong>112</strong> })}</p>);
    expect(container.textContent).toBe("Appelle le 15 (ou le 112).");
    expect([...container.querySelectorAll("strong")].map((el) => el.textContent)).toEqual(["15", "112"]);
  });

  it("laisse tel quel un {nom} sans nœud", () => {
    const { container } = render(<p>{rich("Bonjour {name}", {})}</p>);
    expect(container.textContent).toBe("Bonjour {name}");
  });

  it("ne lit pas les propriétés héritées d'un objet", () => {
    const { container } = render(<p>{rich("{toString}", {})}</p>);
    expect(container.textContent).toBe("{toString}");
  });
});
