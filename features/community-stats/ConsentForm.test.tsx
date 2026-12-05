// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/features/community-stats/actions", () => ({ saveMyStatsConsent: vi.fn() }));

import ConsentForm from "@/features/community-stats/ConsentForm";
import { saveMyStatsConsent } from "@/features/community-stats/actions";

const save = vi.mocked(saveMyStatsConsent);

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("ConsentForm", () => {
  it("ne présélectionne aucun choix et exige une réponse", async () => {
    render(<ConsentForm initial={null} />);
    expect((screen.getByRole("radio", { name: /^Oui/ }) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole("radio", { name: /^Non/ }) as HTMLInputElement).checked).toBe(false);

    await userEvent.click(screen.getByRole("button", { name: "Valider mon choix" }));
    expect((screen.getByRole("alert")).textContent).toMatch("Choisis si tu acceptes");
    expect(save).not.toHaveBeenCalled();
  });

  it("envoie l'accord avec l'année de naissance facultative", async () => {
    save.mockResolvedValue({ ok: true, data: { consented: true, birthYear: 1990 } });
    render(<ConsentForm initial={null} />);
    await userEvent.click(screen.getByRole("radio", { name: /^Oui/ }));
    await userEvent.type(screen.getByRole("spinbutton", { name: /année de naissance/i }), "1990");
    await userEvent.click(screen.getByRole("button", { name: "Valider mon choix" }));

    expect(save).toHaveBeenCalledWith({ consented: true, birthYear: 1990 });
    expect((await screen.findByRole("status")).textContent).toMatch("Merci");
    expect(refresh).toHaveBeenCalled();
  });

  it("un retrait n'envoie pas l'année de naissance", async () => {
    save.mockResolvedValue({ ok: true, data: { consented: false, birthYear: null } });
    render(<ConsentForm initial={{ consented: true, birthYear: 1990 }} />);
    expect((screen.getByRole("radio", { name: /^Oui/ }) as HTMLInputElement).checked).toBe(true);

    await userEvent.click(screen.getByRole("radio", { name: /^Non/ }));
    expect(screen.queryByRole("spinbutton")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Valider mon choix" }));

    expect(save).toHaveBeenCalledWith({ consented: false, birthYear: null });
    expect((await screen.findByRole("status")).textContent).toMatch("ne sont pas utilisées");
  });

  it("refuse une année invalide sans appeler le serveur", async () => {
    render(<ConsentForm initial={null} />);
    await userEvent.click(screen.getByRole("radio", { name: /^Oui/ }));
    await userEvent.type(screen.getByRole("spinbutton", { name: /année de naissance/i }), "1800");
    await userEvent.click(screen.getByRole("button", { name: "Valider mon choix" }));
    expect((screen.getByRole("alert")).textContent).toMatch(/année de naissance/i);
    expect(save).not.toHaveBeenCalled();
  });
});
