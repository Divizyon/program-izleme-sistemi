import { defineConfig } from "vitest/config";

// Birim testler test ettiği dosyanın yanında durur: lib/tarih.ts → lib/tarih.test.ts
// Kökteki tests/ yalnızca ortak kurulum, fixture ve yardımcılar içindir.
// Playwright testleri e2e/ altındadır ve Vitest tarafından çalıştırılmaz.
export default defineConfig({
  resolve: {
    // @/ yol takma adı tsconfig.json'daki "paths" ayarından okunur.
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "e2e/**"],
    setupFiles: ["./tests/setup.ts"],
    passWithNoTests: true,
  },
});
