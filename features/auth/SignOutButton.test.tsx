// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/features/auth/auth-client", () => ({ authClient: { signOut: vi.fn() } }));

import { authClient } from "@/features/auth/auth-client";
import SignOutButton from "@/features/auth/SignOutButton";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SignOutButton", () => {
  it("ferme la session puis revient à l'accueil par une navigation complète", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const user = userEvent.setup();
    render(<SignOutButton label="Me déconnecter" />);

    await user.click(screen.getByRole("button", { name: "Me déconnecter" }));

    expect(authClient.signOut).toHaveBeenCalledOnce();
    expect(assign).toHaveBeenCalledWith("/");
  });
});
