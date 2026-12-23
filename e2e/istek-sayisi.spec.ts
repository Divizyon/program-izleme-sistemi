import { expect, test } from "@playwright/test";

// Sayfa açık dururken istek döngüsü olmasın (23 Aralık): menüdeki dinamik
// adreslerin ön yüklemesi kendini durmadan yineliyor, açık sekme saniyede
// ~350 istek atıyordu. Hesap verilmezse atlanır (raporlar.spec.ts gibi).

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

test("menü grupları açıkken sayfa durmadan istek atmaz", async ({ page }) => {
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );
  let istek = 0;
  page.on("request", (r) => {
    if (r.url().includes("_rsc=")) istek++;
  });

  await page.goto("/giris?sonra=%2Fprogram%2Fplan");
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();
  await expect(page).toHaveURL(/\/program\/plan$/, { timeout: 20_000 });

  const turuAtla = page.getByRole("button", { name: "Turu atla" });
  await turuAtla.click();
  const kapali = page
    .getByRole("navigation", { name: "Panel menüsü" })
    .locator("button[aria-expanded=false]");
  while ((await kapali.count()) > 0) await kapali.first().click();

  await page.waitForTimeout(4000);
  expect(istek).toBeLessThan(100);
});
