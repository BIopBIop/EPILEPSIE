// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import EmergencyCardView from "@/features/emergency/EmergencyCardView";
import { BLANK_EMERGENCY_CARD } from "@/features/emergency/types";

afterEach(cleanup);

describe("EmergencyCardView", () => {
  it("en mode vierge : gestes par défaut affichés, lignes à remplir à la place des tirets", () => {
    render(<EmergencyCardView card={BLANK_EMERGENCY_CARD} blank />);

    expect(screen.getByText(/Noter l'heure de début de la crise/)).toBeTruthy();
    expect(screen.getByText(/Ne rien mettre dans ma bouche/)).toBeTruthy();
    expect(screen.getByText("Appeler le 112")).toBeTruthy();
    expect(screen.queryByText("—")).toBeNull();
  });

  it("sans mode vierge : affiche un tiret pour les champs vides", () => {
    render(<EmergencyCardView card={{ ...BLANK_EMERGENCY_CARD, fullName: "Camille" }} />);

    expect(screen.getByRole("heading", { name: "Camille" })).toBeTruthy();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});