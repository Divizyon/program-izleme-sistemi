import { expect, test } from "@playwright/test";

// Kişi düzeyi sonuçlara erişim (E5-T09, US-5.5.1 ve US-5.5.3).
//
// Bağlantı başkasıyla paylaşılsa bile oturumu olmayan istek girişe yönlenir
// (koşul 2); bu testler her zaman çalışır, Supabase'e gitmez. Direktör
// hesabıyla yapılan kontroller (E2E_DIREKTOR_EPOSTA / E2E_DIREKTOR_PAROLA)
// giriş testleri gibi hesap bilgisi yoksa atlanır; parolalar repoya yazılmaz.

const KISI_DUZEYI_ADRESLER = [
  "/degerlendirme",
  "/program/ilerleme/ekip/1",
  "/katilim/katilimcilar",
  "/katilim/katilimcilar/00000000-0000-4000-8000-000000000001",
  "/erisim-kayitlari",
];

for (const adres of KISI_DUZEYI_ADRESLER) {
  test(`oturumsuz ${adres} girişe yönlenir ve dönüş adresi korunur`, async ({
    page,
  }) => {
    await page.goto(adres);

    await expect(page).toHaveURL(
      new RegExp(`/giris\\?sonra=${encodeURIComponent(adres)}$`),
    );
    await expect(page.getByRole("button", { name: "Giriş yap" })).toBeVisible();
    // Kişi düzeyi içerik girişten önce hiç gelmez.
    await expect(page.locator("main")).not.toContainText("Mehmet");
  });
}

const direktor = {
  eposta: process.env.E2E_DIREKTOR_EPOSTA,
  parola: process.env.E2E_DIREKTOR_PAROLA,
};

test("direktör erişim kayıtları ekranını açar; değiştirme ve silme düğmesi yok", async ({
  page,
}) => {
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );

  await page.goto("/giris?sonra=%2Ferisim-kayitlari");
  // İki aşamalı giriş (Damla): önce "Giriş yap" formu açar.
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.getByLabel("E-posta").fill(direktor.eposta!);
  await page.getByLabel("Parola").fill(direktor.parola!);
  await page.getByRole("button", { name: /Devam et/ }).click();

  await expect(page).toHaveURL(/\/erisim-kayitlari$/, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { name: "Erişim kayıtları", level: 1 }),
  ).toBeVisible();
  await expect(page.getByLabel("Başlangıç günü")).toBeVisible();
  await expect(page.getByLabel("Bitiş günü")).toBeVisible();
  await expect(page.getByLabel(/Katılımcı/)).toBeVisible();
  await expect(page.getByRole("button", { name: /sil|düzenle/i })).toHaveCount(
    0,
  );
});
