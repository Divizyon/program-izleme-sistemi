import { expect, test, type Page } from "@playwright/test";

// Filtreler sayfayı baştan yüklemesin (T-0.18).
//
// Filtre bağlantıları (kritik filtresi, dönem kısayolları, Filtreleri Sıfırla,
// aramayı temizle) ve GET filtre formları sunucu verisini değiştirdiği için
// sunucuya gider; ama yalnız sunucu bileşeni (RSC) isteği gitmeli, belge
// yeniden yüklenmemeli. Adresler eskisiyle aynı kalır. Dev hesabıyla çalışır;
// hesap bilgileri ortam değişkeniyle verilmezse atlanır (e2e/giris.spec.ts).

const GIRIS_SURESI = 20_000;

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

async function girisYap(page: Page) {
  await page.goto("/giris");
  // İki aşamalı giriş (Damla): önce "Giriş yap" formu açar.
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: GIRIS_SURESI });
}

/** Belge (tam sayfa) ve RSC isteklerini ayrı ayrı sayar. */
function istekleriSay(page: Page) {
  const sayac = { belge: 0, rsc: 0 };
  page.on("request", (istek) => {
    if (istek.resourceType() === "document") sayac.belge += 1;
    else if (istek.headers()["rsc"] !== undefined) sayac.rsc += 1;
  });
  return sayac;
}

/** Tam sayfa yüklemesi olursa kaybolan işaret. */
async function isaretKoy(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { filtreIsareti: boolean }).filtreIsareti = true;
  });
}

async function isaretDuruyor(page: Page) {
  return page.evaluate(
    () =>
      (window as unknown as { filtreIsareti?: boolean }).filtreIsareti === true,
  );
}

test.describe("filtreler sayfayı baştan yüklemez (T-0.18)", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );
    await girisYap(page);
  });

  test("kritik filtresi bağlantısı: yalnız RSC isteği, adres aynı", async ({
    page,
  }) => {
    await page.goto("/katilim");
    await isaretKoy(page);
    const sayac = istekleriSay(page);

    await page
      .getByRole("link", { name: /Yalnızca Kritik Durumdakileri Göster/ })
      .click();
    await expect(page).toHaveURL(/\/katilim\?devam=kritik$/);
    await expect(
      page.getByRole("link", { name: /Yalnızca Kritik.*\(açık/ }),
    ).toBeVisible();

    expect(await isaretDuruyor(page)).toBe(true);
    expect(sayac.belge).toBe(0);
    expect(sayac.rsc).toBeGreaterThan(0);
  });

  test("GET filtre formu: gönderim yalnız RSC isteği, adres aynı", async ({
    page,
  }) => {
    await page.goto("/eslesmeyen-kayitlar");
    const suz = page.getByRole("button", { name: "Süz", exact: true });
    await expect(suz).toBeVisible();
    await isaretKoy(page);
    const sayac = istekleriSay(page);

    await suz.click();
    await expect(page).toHaveURL(/\/eslesmeyen-kayitlar\?/);

    expect(await isaretDuruyor(page)).toBe(true);
    expect(sayac.belge).toBe(0);
    expect(sayac.rsc).toBeGreaterThan(0);
  });
});
