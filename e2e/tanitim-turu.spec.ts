import { expect, test } from "@playwright/test";

// Tanıtım turu (207): her girişte bir kez açılır, çıkış yapılmadıkça yeniden
// açılmaz, Ayarlar › Yardım'dan başlatılır. Öteki testlerde tur görülmüş sayılır
// (playwright.config.ts); burada tarayıcı deposu boş başlar.

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

test.use({
  viewport: { width: 1440, height: 900 },
  storageState: { cookies: [], origins: [] },
});

test("ilk girişte açılır, atlanınca kalkar, Ayarlar'dan yeniden başlar", async ({
  page,
}) => {
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );
  await page.goto("/giris");
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();

  const ilk = page.getByRole("dialog", { name: "Bütün ekranlar burada" });
  await expect(ilk).toBeVisible({ timeout: 20_000 });
  await expect(ilk).toContainText("1 / 6");
  await ilk.getByRole("button", { name: "İleri" }).click();
  const ikinci = page.getByRole("dialog", { name: "Kişiler ve gelişimleri" });
  await expect(ikinci).toContainText("2 / 6");
  await ikinci.getByRole("button", { name: "Turu atla" }).click();
  await expect(ikinci).toBeHidden();

  await page.reload();
  await page.waitForTimeout(2_000); // tur açılacak olsa 900 ms'de gelirdi
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.getByRole("button", { name: /hesap penceresi/ }).click();
  await page.getByRole("button", { name: "Ayarlar", exact: true }).click();
  await page.getByRole("tab", { name: "Yardım" }).click();
  await page.getByRole("button", { name: "Turu yeniden başlat" }).click();
  await expect(ilk).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(ilk).toBeHidden();

  // Zilin solundaki soru işareti görüntülenen ekranın turunu başlatır.
  await page.goto("/katilim/liste");
  await expect(page.locator("main tbody tr").first()).toBeVisible();
  await page.getByRole("button", { name: "Bu ekranın turunu başlat" }).click();
  const ekran = page.locator("dialog[open]");
  await expect(ekran).toContainText("1 / 7");
  await expect(ekran).toContainText("Katılımcı Listesi");
  await ekran.getByRole("button", { name: "İleri" }).click();
  await expect(ekran).toContainText("Program ve ekip");
  await ekran.getByRole("button", { name: "Geri" }).click();
  await expect(ekran).toContainText("1 / 7");
  await ekran.getByRole("button", { name: "Turu atla" }).click();
  await expect(ekran).toBeHidden();
});

test("çıkış yapıp girince yeniden açılır; yalnız yenileyince açılmaz", async ({
  page,
}) => {
  test.slow(); // iki kez giriş yapılır
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );
  const tur = page.getByRole("dialog", { name: "Bütün ekranlar burada" });
  const gir = async () => {
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill(direktor.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();
    await expect(tur).toBeVisible({ timeout: 20_000 });
  };

  await page.goto("/giris");
  await gir();

  // Tur kapatılmadan yenilense de tekrar gelmez.
  await page.reload();
  const hesap = page.getByRole("button", { name: /hesap penceresi/ });
  await expect(hesap).toBeVisible();
  await page.waitForTimeout(2_000);
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  await hesap.click();
  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await expect(page).toHaveURL(/\/giris$/);
  await gir();
});
