import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// service_role istemcisini (lib/supabase/servis.ts) kullanabilen dosyalar.
const SERVIS_IZINLI = ["lib/supabase/*-deposu.ts", "features/**/depo.ts"];
// Testler ve betikler kilidin dışında: kuralı denetleyen testler de burada.
const TESTLER = ["**/*.test.{ts,tsx}", "scripts/**"];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Kullanılmayan değişken uyarı değil hata olsun; "_" ile başlayanlar bilerek yok sayılır.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  // Servis anahtarı kilidi (K4; güvenlik 5. adımı): service_role istemcisi
  // yalnızca server-only depo dosyalarından kullanılır. İzin listesine yeni
  // dosya girerse CODEOWNERS gereği Tech Lead onayıyla merge olur.
  // scripts/servis-anahtari.test.ts aynı kuralı ayrıca denetler.
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    ignores: [...SERVIS_IZINLI, "lib/supabase/servis.ts", ...TESTLER],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(^|/)supabase/servis$|^\\./servis$",
              message:
                "service_role istemcisi yalnızca lib/supabase/*-deposu.ts ve features/**/depo.ts dosyalarından kullanılır (K4, AGENTS.md).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    ignores: ["lib/env.ts", "lib/supabase/servis.ts", ...TESTLER],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          property: "SUPABASE_SECRET_KEY",
          message:
            "Secret key yalnızca lib/env.ts'te okunur ve lib/supabase/servis.ts'te kullanılır (K4, AGENTS.md).",
        },
      ],
    },
  },
  // Biçimlendirme Prettier'ın işi: ESLint'in biçim kurallarını kapatır. En sonda kalmalı.
  prettier,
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
