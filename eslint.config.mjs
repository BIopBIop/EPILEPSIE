import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Textes d'interface : aucun texte écrit en dur dans le JSX. Chaque texte vient des
  // dictionnaires de lib/i18n/messages (fr.ts, en.ts) par t.section.cle (voir
  // lib/i18n/README.md). Seuls des symboles sans langue sont autorisés.
  // Exceptions : les tests (ils vérifient justement les textes affichés) et les pages
  // légales, dont le texte français fait foi et n'est volontairement pas traduit.
  {
    files: ["**/*.tsx"],
    ignores: [
      "**/*.test.tsx",
      "app/[[]locale]/confidentialite/page.tsx",
      "app/[[]locale]/mentions-legales/page.tsx",
    ],
    rules: {
      "react/jsx-no-literals": [
        "error",
        { allowedStrings: ["✕", "✓", "←", "→", "·", "●", ".", "—", "-", ":", "(", ")", "%", "/", "*", "🔔"] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
