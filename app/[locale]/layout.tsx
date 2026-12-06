import type { Metadata } from "next";
import { Inter, Lexend } from "next/font/google";
import "../globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { LOCALES } from "@/lib/i18n/config";
import { getI18n, getLocale } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme/config";

// Polices du site : téléchargées au build et servies par le site lui-même (aucune requête
// vers Google chez le visiteur ; la CSP font-src 'self' suffit). Inter pour le texte,
// Lexend pour les titres. Elles sont exposées en variables CSS (voir app/globals.css).
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const lexend = Lexend({ subsets: ["latin"], display: "swap", variable: "--font-lexend" });

// Une version pré-rendue de chaque page par langue. Le segment [locale] n'apparaît pas
// dans l'adresse : le proxy (proxy.ts) y place la langue du cookie ou du navigateur.
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.site.name,
    description: t.site.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();

  return (
    // suppressHydrationWarning : le script ci-dessous ajoute data-theme sur <html> avant
    // l'hydratation, ce que React signalerait sinon comme une différence avec le serveur.
    <html lang={locale} className={`${inter.variable} ${lexend.variable}`} suppressHydrationWarning>
      <head>
        {/* Thème enregistré appliqué avant le premier affichage (pas de flash du thème
            clair). Les pages restent pré-rendues : le serveur ne lit aucun cookie de thème. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <I18nProvider locale={locale}>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </I18nProvider>
      </body>
    </html>
  );
}
