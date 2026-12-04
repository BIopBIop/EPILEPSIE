import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Calendrier Épilepsie",
  description:
    "Calendrier personnel pour noter ses crises d'épilepsie, suivre leur évolution et préparer ses rendez-vous médicaux, avec des ressources pour la France, la Belgique et la Suisse.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
