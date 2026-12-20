import { expect, test, type Page } from "@playwright/test";

// Program İlerlemesi · dikkat işaretleri ve önceki sprinte göre değişim
// (E6-T05, F6.2). Kurallar birim testlerde (lib/dikkat-isaretleri.test.ts);
// burada ekranın sütunu, sırası ve notları denetlenir. Dev hesabıyla çalışır;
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

test.describe("Program İlerlemesi · dikkat işaretleri", () => {
  test.skip(
    !direktor.eposta || !direktor.parola,
    "E2E_DIREKTOR_EPOSTA ve E2E_DIREKTOR_PAROLA tanımlı değil",
  );

  test("Dikkat sütunu var; işaretli ekipler işaretsizlerin üstünde", async ({
    page,
  }) => {
    await girisYap(page);
    await page.goto("/program/ilerleme");

    const tablo = page.getByRole("table", {
      name: "Aktif ekipler ve ilerleme sütunları",
    });
    test.skip((await tablo.count()) === 0, "Seçili sprintte aktif ekip yok");

    await expect(
      tablo.getByRole("columnheader", { name: "Dikkat", exact: true }),
    ).toBeVisible();

    // Satır başına işaretli mi (Dikkat hücresinde neden listesi var mı).
    const satirlar = tablo.locator("tbody tr");
    const isaretli: boolean[] = [];
    for (let i = 0; i < (await satirlar.count()); i++) {
      const hucre = satirlar.nth(i).locator("td").first();
      isaretli.push((await hucre.locator("li").count()) > 0);
    }
    const ilkIsaretsiz = isaretli.indexOf(false);
    if (ilkIsaretsiz !== -1) {
      expect(isaretli.slice(ilkIsaretsiz).every((x) => !x)).toBe(true);
    }
  });
});
