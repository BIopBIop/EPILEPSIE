// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_THEME,
  THEME_ATTRIBUTE,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  isTheme,
  resolveTheme,
} from "@/lib/theme/config";
import {
  THEME_CHANGE_EVENT,
  applyTheme,
  getDocumentTheme,
  readStoredTheme,
  setTheme,
  subscribeTheme,
} from "@/lib/theme/theme";

const html = () => document.documentElement;

// Exécute le script anti-flash comme le navigateur le fait dans <head>
function runInitScript() {
  new Function(THEME_INIT_SCRIPT)();
}

beforeEach(() => {
  window.localStorage.clear();
  html().removeAttribute(THEME_ATTRIBUTE);
});
afterEach(() => vi.restoreAllMocks());

describe("config du thème", () => {
  it("le thème par défaut est le thème clair", () => {
    expect(DEFAULT_THEME).toBe("light");
  });

  it("reconnaît uniquement light et dark", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("Dark")).toBe(false);
    expect(isTheme("")).toBe(false);
    expect(isTheme(null)).toBe(false);
  });

  it("résout une valeur absente ou invalide vers le thème clair", () => {
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme(null)).toBe("light");
    expect(resolveTheme(undefined)).toBe("light");
    expect(resolveTheme("bleu")).toBe("light");
  });
});

describe("script anti-flash", () => {
  it("applique le thème clair sans préférence enregistrée", () => {
    runInitScript();
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("light");
  });

  it("applique le thème sombre enregistré", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    runInitScript();
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("dark");
  });

  it("ignore une valeur enregistrée invalide", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    runInitScript();
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("light");
  });

  it("garde le thème clair si le stockage est refusé", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    runInitScript();
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("light");
  });
});

describe("changement de thème", () => {
  it("lit le thème affiché sur <html>, clair par défaut", () => {
    expect(getDocumentTheme()).toBe("light");
    applyTheme("dark");
    expect(getDocumentTheme()).toBe("dark");
  });

  it("setTheme applique, mémorise et prévient les abonnés", () => {
    const listener = vi.fn();
    window.addEventListener(THEME_CHANGE_EVENT, listener);

    setTheme("dark");
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(readStoredTheme()).toBe("dark");
    expect(listener).toHaveBeenCalledTimes(1);

    setTheme("light");
    expect(html().getAttribute(THEME_ATTRIBUTE)).toBe("light");
    expect(readStoredTheme()).toBe("light");
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
  });

  it("setTheme applique le thème même si le stockage est refusé", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    setTheme("dark");
    expect(getDocumentTheme()).toBe("dark");
  });

  it("readStoredTheme renvoie le thème clair si le stockage est refusé", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(readStoredTheme()).toBe("light");
  });

  it("subscribeTheme suit les changements de cet onglet et des autres onglets", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeTheme(onChange);

    setTheme("dark");
    expect(onChange).toHaveBeenCalledTimes(1);

    // Autre onglet : il a déjà écrit dans le stockage, cet onglet reçoit l'événement storage
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    window.dispatchEvent(new StorageEvent("storage", { key: THEME_STORAGE_KEY, newValue: "light" }));
    expect(getDocumentTheme()).toBe("light");
    expect(onChange).toHaveBeenCalledTimes(2);

    // Une autre clé du stockage ne concerne pas le thème
    window.dispatchEvent(new StorageEvent("storage", { key: "autre", newValue: "x" }));
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
    setTheme("dark");
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
