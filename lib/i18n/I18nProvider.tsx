"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { createI18n, type I18n } from "@/lib/i18n/i18n";

// Sans fournisseur (tests de composants), les composants s'affichent en français
const I18nContext = createContext<I18n>(createI18n(DEFAULT_LOCALE));

// Placé dans le layout racine : donne la langue de la page aux Client Components.
// Seul le code de langue traverse la frontière serveur/client ; les dictionnaires sont
// importés par ce module.
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <I18nContext.Provider value={createI18n(locale)}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
