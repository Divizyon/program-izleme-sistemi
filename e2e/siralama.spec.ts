import { expect, test, type Page } from "@playwright/test";

// Listelerde sıralama tarayıcıda (T-0.16).
//
// Sıralama başlığına basınca tam sayfa yüklemesi olmamalı ve sunucuya istek
// gitmemeli (eskiden 14 okuma, erişim kaydı ve import_log satırı yeniden
// yazılıyordu). Adres sıralamayı taşır; sayfa yenilenince aynı sıralama gelir.
// Dev hesabıyla çalışır; hesap bilgileri ortam değişkeniyle verilmezse atlanır
// (e2e/giris.spec.ts ile aynı değişkenler).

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

/**
 * Sayfadan çıkan istekleri toplar: belge yüklemesi (tam sayfa), Server
 * Action (POST) ve Next'in sunucu bileşeni isteği (RSC başlığı).
 */
function sunucuIstekleriniTopla(page: Page): string[] {
  const istekler: string[] = [];
  page.on("request", (istek) => {
    const basliklar = istek.headers();
    if (
      istek.resourceType() === "document" ||
      istek.method() !== "GET" ||
      basliklar["rsc"] !== undefined ||
      basliklar["next-action"] !== undefined
    ) {
      istekler.push(`${istek.method()} ${istek.url()}`);
    }
  });
  return istekler;
}

const EKRANLAR = [
  { ad: "Ekip özeti", adres: "/katilim", baslik: /Ortalama Devam/ },
] as const;

test.describe("listelerde sıralama tarayıcıda (T-0.16)", () => {
  for (const ekran of EKRANLAR) {
    test(`${ekran.ad}: sıralama tam sayfa yüklemesi yapmaz, adres sıralamayı taşır`, async ({
      page,
    }) => {
      test.skip(
        !direktor.eposta || !direktor.parola,
        "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
      );

      await girisYap(page);
      await page.goto(ekran.adres);
      const baglanti = page.getByRole("link", { name: ekran.baslik });
      test.skip(
        (await baglanti.count()) === 0,
        "Dev'de bu ekranda tablo yok (veri yok ya da boş sonuç)",
      );
      const sutun = page.getByRole("columnheader", { name: ekran.baslik });

      // Tam sayfa yüklemesi olursa bu işaret kaybolur.
      await page.evaluate(() => {
        (window as unknown as { siralamaIsareti: boolean }).siralamaIsareti =
          true;
      });
      const istekler = sunucuIstekleriniTopla(page);

      await baglanti.click();
      await expect(page).toHaveURL(/[?&]sirala=devam(&|$)/);
      await expect(sutun).toHaveAttribute("aria-sort", "ascending");

      await baglanti.click();
      await expect(page).toHaveURL(/[?&]sirala=devam&yon=azalan/);
      await expect(sutun).toHaveAttribute("aria-sort", "descending");

      expect(
        await page.evaluate(
          () =>
            (window as unknown as { siralamaIsareti?: boolean })
              .siralamaIsareti,
        ),
      ).toBe(true);
      expect(istekler).toEqual([]);

      // Adres açılınca aynı sıralama gelir (sunucuda).
      await page.reload();
      await expect(sutun).toHaveAttribute("aria-sort", "descending");
    });
  }
});
