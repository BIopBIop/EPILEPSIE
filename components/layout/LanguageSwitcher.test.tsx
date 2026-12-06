// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/account/actions", () => ({ changeLanguage: vi.fn() }));

import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import { changeLanguage } from "@/features/account/actions";
import { I18nProvider } from "@/lib/i18n/I18nProvider";

const change = vi.mocked(changeLanguage);
const reload = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "location", { configurable: true, value: { ...window.location, reload } });
});
afterEach(cleanup);

describe("LanguageSwitcher", () => {
  it("affiche la langue en cours, en français par défaut", () => {
    render(<LanguageSwitcher />);
    const select = screen.getByLabelText("Langue") as HTMLSelectElement;
    expect(select.value).toBe("fr");
    expect(screen.getByRole("option", { name: "English" }).getAttribute("lang")).toBe("en");
  });

  it("s'affiche en anglais dans une page anglaise", () => {
    render(
      <I18nProvider locale="en">
        <LanguageSwitcher />
      </I18nProvider>,
    );
    expect((screen.getByLabelText("Language") as HTMLSelectElement).value).toBe("en");
  });

  it("enregistre la langue choisie puis recharge la page", async () => {
    change.mockResolvedValue({ ok: true });
    render(<LanguageSwitcher />);
    await userEvent.selectOptions(screen.getByLabelText("Langue"), "en");
    expect(change).toHaveBeenCalledWith("en");
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });

  it("affiche l'erreur traduite sans recharger", async () => {
    change.mockResolvedValue({ ok: false, error: "Langue non prise en charge." });
    render(
      <I18nProvider locale="en">
        <LanguageSwitcher />
      </I18nProvider>,
    );
    await userEvent.selectOptions(screen.getByLabelText("Language"), "fr");
    expect((await screen.findByRole("alert")).textContent).toBe("Unsupported language.");
    expect(reload).not.toHaveBeenCalled();
  });
});
