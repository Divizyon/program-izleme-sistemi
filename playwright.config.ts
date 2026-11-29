import { defineConfig, devices } from "@playwright/test";

// Uçtan uca testler e2e/ altında durur: e2e/ana-sayfa.spec.ts gibi.
// Birim testler Vitest ile çalışır ve buraya girmez.
const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // CI'da yanlışlıkla bırakılan test.only'yi hata say.
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  // Yalnızca Chromium kullanılır.
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Testlerden önce uygulamayı kendisi başlatır.
  webServer: {
    command: "npm run dev",
    url: BASE_URL,
    // Yerelde zaten açık bir npm run dev varsa onu kullanır.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
