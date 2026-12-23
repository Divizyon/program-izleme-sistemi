import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

// Test süreci .env.local'i Next gibi okusun: E2E_* hesap değişkenleri orada
// tanımlıysa dev hesabıyla çalışan testler atlanmaz. Ortamda zaten tanımlı
// değişkenin üstüne yazılmaz (CI'da ortam değeri geçerli).
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

// Uçtan uca testler e2e/ altında durur: e2e/ana-sayfa.spec.ts gibi.
// Birim testler Vitest ile çalışır ve buraya girmez.
//
// e2e her çalışmada kendi sunucusunu çalışma anındaki koddan kurar (T-0.12):
// ayrı port (E2E_PORT, varsayılan 3100), next build + next start. Açık kalmış
// bir sunucuya hiçbir zaman bağlanmaz; geliştiricinin 3000'deki next dev'i
// ile çakışmaz (Next 16'da dev ve build ayrı klasörlere yazar).
const PORT = Number(process.env.E2E_PORT || 3100);
const BASE_URL = `http://localhost:${PORT}`;

// Port doluysa testler başlamadan açık hata. Yalnızca ana süreçte: config
// worker'larda da yüklenir, orada port zaten e2e sunucusundadır.
if (process.env.TEST_WORKER_INDEX === undefined) {
  try {
    execFileSync(
      process.execPath,
      ["scripts/e2e-port-kontrolu.mjs", String(PORT)],
      { stdio: "inherit" },
    );
  } catch {
    process.exit(1);
  }
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // CI'da yanlışlıkla bırakılan test.only'yi hata say.
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Paralel tarayıcılar işlemciyi paylaşırken varsayılan 5 sn yetmiyor.
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    // Giriş animasyonu başsız tarayıcıda işlemciyi doldurup testleri zaman
    // aşımına düşürüyor; hareketi azaltma tercihiyle animasyon çalışmaz.
    contextOptions: { reducedMotion: "reduce" },
    // Tanıtım turu (207) ilk girişte açılıp ekranı kaplar; testlerde görülmüş say.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: BASE_URL,
          localStorage: [{ name: "pizle-tur-goruldu", value: "1" }],
        },
      ],
    },
  },
  // Yalnızca Chromium kullanılır.
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Testlerden önce uygulamayı güncel koddan kurup başlatır; testler bitince
  // Playwright sunucuyu kapatır.
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
