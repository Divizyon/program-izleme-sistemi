import { expect, test } from "@playwright/test";

// Raporlar (E9-T01, US-9.1.1) · Aylık rapor V1 · Program Raporu.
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

test("direktör hesabıyla aylık rapor açılır; arşiv penceresi ve Program Raporu çalışır", async ({
  page,
}) => {
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );

  await page.goto("/giris?sonra=%2Fraporlar");
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();
  await expect(page).toHaveURL(/\/raporlar$/, { timeout: GIRIS_SURESI });

  const serit = page.getByRole("region", { name: "Rapor dönemi" });
  // Başlık ve hazırlanma tarihi kalktı (23 Aralık); düğmeler duruyor.
  await expect(serit.getByText("Hazırlanma tarihi")).toHaveCount(0);
  await expect(serit.getByText("Aylık rapor")).toHaveCount(0);

  // Rapor arşivi bir pencere: aylar listelenir, kapatılınca sayfa yerinde.
  await serit.getByRole("button", { name: "Rapor arşivi" }).click();
  const arsiv = page.getByRole("dialog", { name: "Rapor arşivi" });
  await expect(arsiv.getByRole("list", { name: "Raporlar" })).toBeVisible();
  await arsiv.getByRole("button", { name: "Arşivi kapat" }).click();
  await expect(arsiv).toBeHidden();

  // Sprint raporu Yazılım Programı'na taşındı; eski adresi oraya yönlenir.
  await expect(serit.getByRole("link")).toHaveCount(0);
  await page.goto("/raporlar/sprint");
  await expect(page).toHaveURL(/\/program\/rapor$/, { timeout: GIRIS_SURESI });
  await expect(
    page
      .getByRole("region", { name: "Rapor dönemi" })
      .getByRole("button", { name: "Rapor arşivi" }),
  ).toBeVisible();
});

// E9-T05 · rapor dosyası: oturumsuz istek dosya almaz.
test("oturumu olmayan dosya isteği 401 alır", async ({ request }) => {
  const cevap = await request.post("/raporlar/dosya", {
    data: { tur: "aylik", bicim: "pdf", ay: "2026-11", gostergeler: [] },
  });
  expect(cevap.status()).toBe(401);
  expect(cevap.headers()["cache-control"]).toContain("no-store");
});
