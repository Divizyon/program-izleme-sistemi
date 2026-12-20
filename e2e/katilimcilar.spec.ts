import { expect, test, type Page } from "@playwright/test";

// Katılım → Katılımcılar (196): filtreler, katılımcı ağacı, kişi kartı, trend.
// Kişi kartı tasarım (V2.1) gibi satırların üstünde açılır; satırlar yerinde kalır.
//
// Oturumsuz erişimin girişe yönlenmesi her zaman çalışır. Direktör hesabıyla
// yapılan kontroller hesap bilgisi ortam değişkeniyle verilmezse atlanır
// (parolalar repoya yazılmaz): E2E_DIREKTOR_EPOSTA / E2E_DIREKTOR_PAROLA.
// Dev'de katılımcı verisi yoksa ağaç testleri atlanır.

const GIRIS_SURESI = 20_000;
const ADRES = "/katilim/katilimcilar";

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

async function girisYapVeAc(page: Page) {
  await page.goto("/giris");
  // İki aşamalı giriş (Damla): önce "Giriş yap" formu açar.
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: GIRIS_SURESI });
  await page.goto(ADRES);
  await expect(page).toHaveURL(new RegExp(`${ADRES}$`));
}

test("oturumu olmayan istek girişe yönlenir ve dönüş adresi korunur", async ({
  page,
}) => {
  await page.goto(ADRES);
  await expect(page).toHaveURL(/\/giris\?sonra=%2Fkatilim%2Fkatilimcilar$/);
});

test.describe("direktör hesabıyla", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.beforeEach(() => {
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );
  });

  test("ekran açılır: ağaç kartı, filtreler ve devam trendi; dallar kapalı", async ({
    page,
  }) => {
    await girisYapVeAc(page);
    await expect(
      page.getByRole("heading", { name: "Katılımcı ağacı", level: 2 }),
    ).toBeVisible();
    await expect(page.locator('[aria-label="Devam trendi"]')).toBeVisible();
    const filtreler = page.getByRole("toolbar", { name: "Filtreler" });
    for (const ad of ["Ekip", "Tarih", "Yalnızca kritik"])
      await expect(filtreler.getByRole("button", { name: ad })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Haftalık", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Örnek veri")).toHaveCount(0);
    // Yenile ve son güncelleme tüm ekranlardan kalktı (19 Ara).
    await expect(page.getByRole("button", { name: "Yenile" })).toHaveCount(0);
    await expect(page.getByText("Son başarılı güncelleme")).toHaveCount(0);

    const agac = page.locator("[data-katilimcilar-agaci]");
    test.skip((await agac.count()) === 0, "Dev'de katılımcı verisi yok");
    await expect(
      page.getByText("Dalları açmak için soldaki squad'lardan birine tıkla"),
    ).toBeVisible();
    await expect(page.locator("[data-katilimcilar-dal]")).toHaveCount(0);
  });

  test("ekibe tıklayınca kişiler açılır, tekrar tıklayınca kapanır; kişi kartı açılır ve Esc ile kapanır", async ({
    page,
  }) => {
    await girisYapVeAc(page);
    const agac = page.locator("[data-katilimcilar-agaci]");
    test.skip((await agac.count()) === 0, "Dev'de katılımcı verisi yok");

    const ekip = agac.getByRole("button", { expanded: false }).first();
    await ekip.click();
    await expect(ekip).toHaveAttribute("aria-expanded", "true");
    const kisiler = page.locator("[data-katilimcilar-dal]");
    await expect(kisiler.first()).toBeVisible();

    // Kişi kartı
    const sonYOnce = (await kisiler.last().boundingBox())!.y;
    const kisi = kisiler.first().getByRole("button");
    await kisi.click();
    const kart = page.getByRole("dialog");
    await expect(kart).toBeVisible();
    await expect(kart.getByText("Katılım oranları")).toBeVisible();
    await expect(kart.getByText("Etkinlik katılımı")).toBeVisible();
    await expect(kart.getByText("Sprint katılımı")).toBeVisible();
    await expect(kart.getByText(/^Kritik eşik %(50|60|70)$/)).toBeVisible();

    // Kart satırların üstünde açılır (satırlar kaymaz) ve ağacın dışına taşmaz.
    const kutu = await kart.boundingBox();
    const agacKutu = await agac.boundingBox();
    expect(kutu).not.toBeNull();
    const sonSatir = kisiler.last();
    const sonOnce = sonYOnce;
    expect((await sonSatir.boundingBox())!.y).toBeCloseTo(sonOnce, 0);
    expect(kutu!.y).toBeGreaterThanOrEqual(agacKutu!.y);
    expect(kutu!.y + kutu!.height).toBeLessThanOrEqual(
      agacKutu!.y + agacKutu!.height + 1,
    );
    await page.keyboard.press("Escape");
    await expect(kart).toHaveCount(0);

    // Aynı kişiye tekrar tıklamak kartı kapatır; kapatma düğmesi de kapatır.
    await kisi.click();
    await expect(kart).toBeVisible();
    await kisi.click();
    await expect(kart).toHaveCount(0);
    await kisi.click();
    await kart.getByRole("button", { name: "Kişi kartını kapat" }).click();
    await expect(kart).toHaveCount(0);

    // Ekibe tekrar tıklayınca dallar kapanır.
    await ekip.click();
    await expect(kisiler).toHaveCount(0);
  });

  test("1366 px'te ağaç kutuya orantılı sığar: yatay kaydırma yok, son satırın yüzdesi kutunun içinde", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await girisYapVeAc(page);
    const agac = page.locator("[data-katilimcilar-agaci]");
    test.skip((await agac.count()) === 0, "Dev'de katılımcı verisi yok");
    await agac.getByRole("button", { expanded: false }).first().click();
    const satirlar = page.locator("[data-katilimcilar-dal]");
    await expect(satirlar.first()).toBeVisible();

    const kutu = page.locator("section[aria-label='Katılımcı ağacı']");
    const olcu = await kutu.evaluate((el) => ({
      tasma: el.scrollWidth - el.clientWidth,
      sayfa:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    }));
    expect(olcu.tasma).toBeLessThanOrEqual(0);
    expect(olcu.sayfa).toBeLessThanOrEqual(0);

    const kutuKutusu = (await kutu.boundingBox())!;
    const son = (await satirlar.last().boundingBox())!;
    // Sağda en az ~16 px nefes payı kalır (yüzde kutunun kenarına yapışmaz).
    expect(son.x + son.width).toBeLessThanOrEqual(
      kutuKutusu.x + kutuKutusu.width - 15,
    );
  });

  test("filtre değişince ağaç değişir: ekip seçimi kaldırılan squad ağaçtan çıkar", async ({
    page,
  }) => {
    await girisYapVeAc(page);
    const agac = page.locator("[data-katilimcilar-agaci]");
    test.skip((await agac.count()) === 0, "Dev'de katılımcı verisi yok");
    const once = await agac.getByRole("button", { expanded: false }).count();
    test.skip(once < 2, "Seçimi kaldırmak için en az iki ekip gerekir");

    const filtreler = page.getByRole("toolbar", { name: "Filtreler" });
    await filtreler.getByRole("button", { name: /^Ekip/ }).click();
    const secenekler = page
      .getByRole("group", { name: "Ekip filtresi" })
      .getByRole("checkbox");
    // 0: Tümünü seç; 1: ilk ekip.
    await secenekler.nth(1).click();
    await expect(page).toHaveURL(/[?&]ekip=/);
    await expect(agac.getByRole("button", { expanded: false })).toHaveCount(
      once - 1,
    );
    await expect(
      filtreler.getByRole("button", { name: /^Ekip/ }),
    ).toContainText(`${once - 1}/${once}`);
  });

  test("'Yalnızca kritik' çipi anahtardır: açınca eşik penceresi görünür, eşik adrese yazılır", async ({
    page,
  }) => {
    await girisYapVeAc(page);
    const filtreler = page.getByRole("toolbar", { name: "Filtreler" });
    const cip = filtreler.getByRole("button", { name: /Yalnızca kritik/ });
    await expect(cip).toHaveAttribute("aria-pressed", "false");
    await cip.click();
    await expect(page).toHaveURL(/[?&]devam=kritik/);
    await expect(cip).toHaveAttribute("aria-pressed", "true");
    const pencere = page.getByRole("group", { name: "Kritik eşik" });
    await expect(pencere.getByText("Devam oranı eşiği")).toBeVisible();
    await pencere.getByRole("button", { name: "%70 altı" }).click();
    await expect(page).toHaveURL(/[?&]esik=70/);
  });

  test("bir filtre penceresi açıkken başkası açılınca öncekinin yerini alır", async ({
    page,
  }) => {
    await girisYapVeAc(page);
    const filtreler = page.getByRole("toolbar", { name: "Filtreler" });
    await filtreler.getByRole("button", { name: /^Ekip/ }).click();
    await expect(
      page.getByRole("group", { name: "Ekip filtresi" }),
    ).toBeVisible();
    await filtreler.getByRole("button", { name: /^Tarih/ }).click();
    await expect(
      page.getByRole("group", { name: "Tarih filtresi" }),
    ).toBeVisible();
    await expect(
      page.getByRole("group", { name: "Ekip filtresi" }),
    ).toHaveCount(0);
  });
});
