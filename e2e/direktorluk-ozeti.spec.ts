import { expect, test } from "@playwright/test";

// Direktörlük özeti (E8-T01, IZL-US8.1.1).
//
// Oturumsuz erişimin girişe yönlenmesi her zaman çalışır. Direktör hesabıyla
// yapılan kontroller, giriş testleri gibi hesap bilgisi ortam değişkeniyle
// verilmezse atlanır (parolalar repoya yazılmaz):
//   E2E_DIREKTOR_EPOSTA / E2E_DIREKTOR_PAROLA

const GIRIS_SURESI = 20_000;

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

const KARTLAR = ["Katılım", "Üretim", "Gelişim", "Destek", "Ürün hedefi"];

test("oturumu olmayan istek girişe yönlenir ve dönüş adresi korunur", async ({
  page,
}) => {
  await page.goto("/ozet");

  await expect(page).toHaveURL(/\/giris\?sonra=%2Fozet$/);
  await expect(page.getByRole("button", { name: "Giriş yap" })).toBeVisible();
});

// Selçuk, 20 Ara: eski aylık özet ekranı menüden kalktı, /ozet → / yönlenir;
// bu ekranın girişli denetimleri yeni Direktörlük Özeti (/) için yazılana
// kadar atlanır.
test.describe.skip("direktör hesabıyla", () => {
  test.use({ viewport: { width: 1366, height: 768 } });

  test("1366 px'te üst bilgi ve beş kart alanı kaydırmasız görünür", async ({
    page,
  }) => {
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );

    await page.goto("/giris?sonra=%2Fozet");
    // İki aşamalı giriş (Damla): önce "Giriş yap" formu açar.
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill(direktor.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();

    await expect(page).toHaveURL(/\/ozet$/, { timeout: GIRIS_SURESI });
    await expect(
      page.getByRole("heading", { name: "Direktörlük Özeti", level: 1 }),
    ).toBeVisible();

    // Üst bilgi: dönem adı ve tarih aralığı; veri zamanı gösterilmez (197).
    await expect(page.getByText("En eski veri")).toHaveCount(0);
    for (const bilgi of ["donem", "aralik"]) {
      await expect(
        page.locator(`[data-ozet-bilgi="${bilgi}"]`),
      ).not.toBeEmpty();
    }

    // Beş kart alanı başlığıyla görünür, sırayla.
    for (const baslik of KARTLAR) {
      await expect(
        page.getByRole("heading", { name: baslik, level: 2 }),
      ).toBeVisible();
    }
    await expect(page.locator("[data-ozet-karti]")).toHaveCount(5);

    // E8-T06: her kartta bir durum var. Son güncelleme satırı ve Yenile
    // tüm ekranlardan kalktı (19 Ara).
    await expect(
      page
        .locator("[data-ozet-karti]")
        .filter({ hasText: "Son başarılı güncelleme" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Yenile" })).toHaveCount(0);
    await expect(page.locator("[data-kart-durumu]")).toHaveCount(5);

    // Sayfa dikey kaydırma gerektirmez; her kart pencerenin içinde.
    const olcu = await page.evaluate(() => ({
      kaydirma: document.documentElement.scrollHeight,
      pencere: window.innerHeight,
    }));
    expect(olcu.kaydirma).toBeLessThanOrEqual(olcu.pencere);

    const disarida = await page
      .locator("[data-ozet-karti]")
      .evaluateAll(
        (kartlar, yukseklik) =>
          kartlar.filter((k) => k.getBoundingClientRect().bottom > yukseklik)
            .length,
        olcu.pencere,
      );
    expect(disarida).toBe(0);

    // Sayfanın hiçbir yerinde (menü ve üst çubuk dahil) kişi adı ya da
    // e-posta yok: giriş yapan kullanıcının e-postası bile.
    const metin = await page.locator("body").innerText();
    expect(metin).not.toContain(direktor.eposta!);
    expect(metin).not.toMatch(/\S+@\S+\.\S+/);
  });
  test("her kart tek bir ayrıntı bağlantısı taşır ve doğru adrese gider (E8-T10)", async ({
    page,
  }) => {
    test.skip(
      !direktor.eposta || !direktor.parola,
      "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
    );

    await page.goto("/giris?sonra=%2Fozet");
    // İki aşamalı giriş (Damla): önce "Giriş yap" formu açar.
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await page.getByLabel("E-posta").fill(direktor.eposta!);
    await page.getByLabel("Parola").fill(direktor.parola!);
    await page.getByRole("button", { name: /Devam et/ }).click();
    await expect(page).toHaveURL(/\/ozet$/, { timeout: GIRIS_SURESI });

    const yollar: Record<string, string> = {
      katilim: "/katilim",
      destek: "/katilim/gunluk",
      uretim: "/program/ozet",
      gelisim: "/degerlendirme",
      urun_hedefi: "/program/urun-hedefi",
    };
    for (const [kod, yol] of Object.entries(yollar)) {
      const baglanti = page.locator(`[data-ozet-karti="${kod}"] a`);
      await expect(baglanti).toHaveCount(1);
      const href = (await baglanti.getAttribute("href")) ?? "";
      expect(new URL(href, "http://x").pathname).toBe(yol);
      // Tüm ekipler: ekip parametresi yok.
      expect(href).not.toContain("ekip=");
    }
    await page.locator('[data-ozet-karti="katilim"] a').click();
    await expect(page).toHaveURL(/\/katilim(\?|$)/);

    // Ayrıntı ekranında "Özete dön" özete götürür; özet aynı haliyle açılır.
    await page.getByRole("link", { name: "Özete dön" }).click();
    await expect(page).toHaveURL(/\/ozet$/);
    await expect(page.locator("[data-ozet-karti]")).toHaveCount(5);

    // Her ayrıntı ekranı geri bağlantısını gösterir.
    for (const yol of Object.values(yollar)) {
      await page.goto(`${yol}?geri=%2Fozet`);
      await expect(page.getByRole("link", { name: "Özete dön" })).toBeVisible();
    }
    // Menüden (geri olmadan) açılınca görünmez; dış adres kabul edilmez.
    await page.goto("/katilim");
    await expect(page.getByRole("link", { name: "Özete dön" })).toHaveCount(0);
    await page.goto("/katilim?geri=https%3A%2F%2Fkotu.example");
    await expect(page.getByRole("link", { name: "Özete dön" })).toHaveCount(0);
  });
});
