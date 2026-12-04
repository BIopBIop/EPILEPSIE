import type { NextConfig } from "next";
import { ARTICLE_SOURCES } from "./features/articles/sources";

const isDev = process.env.NODE_ENV !== "production";

// Origines des images d'articles, dérivées de la liste des sources (une seule source de vérité).
// Si l'issue #4 passe en option B (plus d'images distantes), retirer ces origines.
const articleImageOrigins = ARTICLE_SOURCES.map((source) => new URL(source.baseUrl).origin);

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js injecte des scripts inline (données RSC, hydratation) : sans nonce, 'unsafe-inline'
  // est nécessaire. 'unsafe-eval' uniquement en développement (React/HMR).
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  // 'unsafe-inline' couvre aussi les attributs style="" des articles nettoyés (text-align)
  // et des barres de statistiques.
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${articleImageOrigins.join(" ")}`,
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // Option officielle de Next.js 16 (activée par create-next-app) : en `next dev` uniquement,
    // permet à un assistant IA de préparer des rapports de bug Next.js soumis à relecture.
    // Nécessite la télémétrie Next.js ; inactive en CI et en production.
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // Ancienne adresse de la page du compte : les favoris et liens existants restent valides
    return [{ source: "/compte", destination: "/parametres/compte", permanent: true }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;