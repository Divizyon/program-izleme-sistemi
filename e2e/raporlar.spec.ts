import { expect, test } from "@playwright/test";

// Raporlar (E9-T01, US-9.1.1).
//
// Oturumsuz erişimin girişe yönlenmesi her zaman çalışır. Direktör hesabıyla
// yapılan kontroller hesap bilgisi ortam değişkeniyle verilmezse atlanır
// (parolalar repoya yazılmaz): E2E_DIREKTOR_EPOSTA / E2E_DIREKTOR_PAROLA

const GIRIS_SURESI = 20_000;

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

test("oturumu olmayan istek girişe yönlenir ve dönüş adresi korunur", async ({
  page,
}) => {
  await page.goto("/raporlar");

  await expect(page).toHaveURL(/\/giris\?sonra=%2Fraporlar$/);
});

test("direktör hesabıyla üç bölüm görünür; ay seçilmeden gösterge yok", async ({
  page,
}) => {
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );

  await page.goto("/giris?sonra=%2Fraporlar");
  // İki aşamalı giriş (Damla): önce "Giriş yap" formu açar.
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();
  await expect(page).toHaveURL(/\/raporlar$/, { timeout: GIRIS_SURESI });

  for (const baslik of [
    "Aylık gösterge raporu",
    "Sprint özeti",
    "Rapor arşivi",
  ]) {
    await expect(
      page.getByRole("heading", { name: baslik, level: 2 }),
    ).toBeVisible();
  }
  await expect(page.locator('[data-rapor-not="ay-secin"]')).toBeVisible();
});

// E9-T05 · rapor dosyası: oturumsuz istek dosya almaz.
test("oturumu olmayan dosya isteği 401 alır", async ({ request }) => {
  const cevap = await request.post("/raporlar/dosya", {
    data: { tur: "aylik", bicim: "pdf", ay: "2026-11", gostergeler: [] },
  });
  expect(cevap.status()).toBe(401);
  expect(cevap.headers()["cache-control"]).toContain("no-store");
});
