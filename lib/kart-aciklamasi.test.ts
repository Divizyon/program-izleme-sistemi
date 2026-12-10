import { describe, expect, it } from "vitest";

import { duzMetin, kartAciklamasiniAyristir } from "./kart-aciklamasi";

const ORNEK = `User Story (US-29): Direktör olarak listeleri sıralamak istiyorum.

Ne yapılacak: Sütuna tıklayınca sıralama.

**Karşıladığı AC'ler:** AC-29.1, 29.2

Tamamlanma koşulu:
☑ Artan ve azalan sıralama çalışıyor.
☐ Eşit oranlı iki satırda devamsız \\_fazla\\_ olan üstte.
*   ☐ Filtre açıkken yalnızca görünen satırlar sıralanıyor.

Waiting on: T-28.1`;

describe("kart açıklaması (T-54.2)", () => {
  it("hikâye, AC'ler ve koşullar ayrışıyor", () => {
    const a = kartAciklamasiniAyristir(ORNEK);
    expect(a?.hikaye).toBe(
      "User Story (US-29): Direktör olarak listeleri sıralamak istiyorum.",
    );
    expect(a?.acler).toBe("AC-29.1, 29.2");
    expect(a?.kosullar).toEqual([
      { metin: "Artan ve azalan sıralama çalışıyor.", karsilandi: true },
      {
        metin: "Eşit oranlı iki satırda devamsız _fazla_ olan üstte.",
        karsilandi: false,
      },
      {
        metin: "Filtre açıkken yalnızca görünen satırlar sıralanıyor.",
        karsilandi: false,
      },
    ]);
    expect(a?.ozet).toEqual({ karsilanan: 1, toplam: 3 });
  });

  it("'Tamamlanma koşulu' başlığı varsa yalnızca altındaki kutular sayılır", () => {
    const a = kartAciklamasiniAyristir(
      "☐ başlıktan önceki not\n\nTamamlanma Koşulu:\n☑ bir",
    );
    expect(a?.kosullar).toEqual([{ metin: "bir", karsilandi: true }]);
  });

  it("başlık yoksa açıklamadaki bütün kutulu satırlar", () => {
    const a = kartAciklamasiniAyristir("Kabul kriterleri\n ☐ bir\n☑ iki");
    expect(a?.ozet).toEqual({ karsilanan: 1, toplam: 2 });
  });

  it("koşul yoksa özet null, hikâye yoksa null", () => {
    const a = kartAciklamasiniAyristir("Yalnızca bir not.");
    expect(a).toMatchObject({
      hikaye: null,
      acler: null,
      kosullar: [],
      ozet: null,
      metin: "Yalnızca bir not.",
    });
  });

  it("açıklama yoksa ya da boşsa null", () => {
    expect(kartAciklamasiniAyristir(null)).toBeNull();
    expect(kartAciklamasiniAyristir("  \n ")).toBeNull();
  });

  it("boş kutu satırı koşul sayılmaz", () => {
    expect(kartAciklamasiniAyristir("☐ \n☑ tamam")?.ozet).toEqual({
      karsilanan: 1,
      toplam: 1,
    });
  });

  it("düz metin markdown işaretlerini temizler", () => {
    expect(duzMetin("**Kalın** ve \\_kaçış\\_ ve \\#")).toBe(
      "Kalın ve _kaçış_ ve #",
    );
  });
});
