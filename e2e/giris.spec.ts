import { expect, test, type Browser } from "@playwright/test";

// Giriş akışı (T-0.3).
//
// İlk test her zaman çalışır: oturumu olmayan istek Supabase'e gitmeden
// girişe yönlenir. Diğerleri gerçek dev hesaplarıyla giriş yapar; hesap
// bilgileri ortam değişkeniyle verilmezse atlanır. Parolalar repoya yazılmaz.
//
//   E2E_DIREKTOR_EPOSTA / E2E_DIREKTOR_PAROLA · direktor rolündeki hesap
//   E2E_ROLSUZ_EPOSTA / E2E_ROLSUZ_PAROLA     · izleme rolü olmayan hesap

// Giriş, Supabase Auth'a gidip dönen bir sunucu isteğidir. Dev hesabıyla
// testler paralel giriş yaptığında yanıt 5 sn'lik varsayılan beklemeyi
// aşabiliyor ("Giriş yapılıyor…" düğmesiyle kalıyor; T-0.12 takibi). Girişten
// sonraki ilk kontrol bu süreyi bekler; diğer kontroller varsayılanda kalır.
const GIRIS_SURESI = 20_000;

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};
const rolsuz = {
  eposta: process.env.E2E_ROLSUZ_EPOSTA,
  parola: process.env.E2E_ROLSUZ_PAROLA,
};

test("oturumu olmayan istek girişe yönlenir ve dönüş adresi korunur", async ({
  page,
}) => {
  await page.goto("/program");

  await expect(page).toHaveURL(/\/giris\?sonra=%2Fprogram$/);
  await expect(page.getByLabel("E-posta")).toBeVisible();
});

test.describe("dev hesaplarıyla", () => {
  // Bu testler aynı direktör hesabını paralel kullanır. Çıkış yalnızca o
  // tarayıcının oturumunu kapattığı için (scope: local, T-0.12) birbirlerinin
  // oturumunu düşürmezler; bunu aşağıdaki iki bağlamlı test doğrular.

  test("girişten sonra istenen sayfaya döner", async ({ page }) => {
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );

    await page.goto("/program");
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill(direktor.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();

    await expect(page).toHaveURL(/\/program$/, { timeout: GIRIS_SURESI });
    await expect(page.getByRole("heading", { name: "Ekipler" })).toBeVisible();
  });

  test("yanlış parola girişe izin vermez", async ({ page }) => {
    test.skip(!direktor.eposta, "E2E_DIREKTOR_EPOSTA tanımlı değil");

    await page.goto("/giris");
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill("yanlis-parola");
    await page.getByRole("button", { name: /Devam et/ }).click();

    await expect(page.getByText("E-posta ya da parola hatalı.")).toBeVisible({
      timeout: GIRIS_SURESI,
    });
    await expect(page).toHaveURL(/\/giris$/);
  });

  test("direktor menüden ekranlara gider (T-0.7)", async ({ page }) => {
    test.slow(); // on iki ekran açılır
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );

    await page.goto("/giris");
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill(direktor.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: GIRIS_SURESI });

    const menu = page.getByRole("navigation", { name: "Panel menüsü" });
    await expect(menu).toBeVisible();

    // Alt başlığı olan gruplar okla açılır; açık olan grup açık kalır.
    for (const [ad, adres, grup] of [
      ["Katılımcılar", "/katilim/liste"],
      ["Etkinlikler", "/etkinlikler"],
      ["Program Planı", "/program/plan", "Yazılım Programı"],
      ["Program İlerlemesi", "/program/ilerleme", "Yazılım Programı"],
      ["Program Sonucu", "/program/kapanis", "Yazılım Programı"],
      ["Program Raporu", "/program/rapor", "Yazılım Programı"],
      ["Ekip Özeti", "/katilim", "Yazılım Programı"],
      [
        "Yetkinlik Seviyeleri",
        "/degerlendirme/yazilim/seviyeler",
        "Yazılım Programı",
      ],
      ["Ürünler", "/uretim"],
      ["Raporlar", "/raporlar"],
      ["Talep ve Destek", "/talep-destek"],
      ["Direktörlük Özeti", "/"],
    ] as const) {
      const baglanti = menu
        .getByRole("link", { name: ad, exact: true })
        .first();
      // Sayfa yüklenirken menü bir kez yeniden çizilir; o sırada açılan grup
      // kapanabilir, o yüzden açma ve seçme birlikte yeniden denenir.
      await expect(async () => {
        if (grup) {
          const baslik = menu.getByRole("button", { name: grup });
          if ((await baslik.getAttribute("aria-expanded")) !== "true") {
            await baslik.click({ timeout: 2_000 });
          }
        }
        await baglanti.click({ timeout: 2_000 });
      }).toPass({ timeout: 15_000 });
      await expect(page).toHaveURL((u) => u.pathname === adres);
      await expect(baglanti).toHaveAttribute("aria-current", "page");
      await expect(page.getByText("403 Yetkisiz Erişim")).toHaveCount(0);
    }

    // Dar menüde ikona basınca sayfa açılır, menü genişler ve açık kalır.
    await page.getByRole("button", { name: "Menüyü kapat" }).click();
    await menu.getByRole("link", { name: "Katılımcılar", exact: true }).click();
    await expect(page).toHaveURL(/\/katilim\/liste$/);
    await expect(
      page.getByRole("button", { name: "Menüyü kapat" }),
    ).toBeVisible();
    await expect(
      menu.getByRole("link", { name: "Katılımcılar", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Menüyü kapat" }),
    ).toBeVisible();
  });

  test("izleme rolü olmayan hesap panelde 403 alır", async ({ page }) => {
    test.skip(
      !rolsuz.eposta || !rolsuz.parola,
      "E2E_ROLSUZ_EPOSTA ve E2E_ROLSUZ_PAROLA tanımlı değil",
    );

    await page.goto("/giris");
    await page.getByLabel("E-posta").fill(rolsuz.eposta!);
    await page.getByLabel("Parola").fill(rolsuz.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();

    await expect(page.getByText("403 Yetkisiz Erişim")).toBeVisible({
      timeout: GIRIS_SURESI,
    });
    // Rolü olmayan hesaba menü çizilmez (T-0.7).
    await expect(
      page.getByRole("navigation", { name: "Panel menüsü" }),
    ).toHaveCount(0);
  });

  test("direktor giriş yapar, paneli görür ve çıkış yapar", async ({
    page,
  }) => {
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );

    await page.goto("/");
    await expect(page).toHaveURL(/\/giris$/);
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill(direktor.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();

    await expect(page).toHaveURL(/\/$/, { timeout: GIRIS_SURESI });
    await expect(
      page.getByRole("heading", { name: "Direktörlük Özeti", level: 1 }),
    ).toBeVisible();

    // Çıkış üst bardaki hesap penceresinde (195).
    await page.getByRole("button", { name: /hesap penceresi/ }).click();
    await page.getByRole("button", { name: "Çıkış yap" }).click();
    await expect(page).toHaveURL(/\/giris$/);
  });

  test("bir tarayıcıda çıkış, aynı hesabın başka tarayıcıdaki oturumunu kapatmaz (T-0.12)", async ({
    browser,
  }) => {
    test.slow(); // giriş ekranı dört kez açılır
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );

    const a = await girisYapmisSayfa(browser);
    const b = await girisYapmisSayfa(browser);

    await a.getByRole("button", { name: /hesap penceresi/ }).click();
    await a.getByRole("button", { name: "Çıkış yap" }).click();
    await expect(a).toHaveURL(/\/giris$/);

    // Diğer bağlam sunucudan yeniden ister: oturum hâlâ geçerli olmalı.
    await b.goto("/program");
    await expect(b).toHaveURL(/\/program$/);
    await expect(b.getByRole("heading", { name: "Ekipler" })).toBeVisible();

    // Çıkan bağlam korumalı sayfaya giremez.
    await a.goto("/program");
    await expect(a).toHaveURL(/\/giris\?sonra=%2Fprogram$/);

    await a.context().close();
    await b.context().close();
  });
});

/** Ayrı bir tarayıcı bağlamında (ayrı çerezler) direktör olarak giriş yapar. */
async function girisYapmisSayfa(browser: Browser) {
  const baglam = await browser.newContext();
  const sayfa = await baglam.newPage();
  await sayfa.goto("/giris");
  await sayfa.getByLabel("E-posta").fill(direktor.eposta!);
  await sayfa.getByLabel("Parola").fill(direktor.parola!);
  await sayfa.getByRole("button", { name: /Devam et/ }).click();
  await expect(sayfa).toHaveURL(/\/$/, { timeout: GIRIS_SURESI });
  return sayfa;
}
