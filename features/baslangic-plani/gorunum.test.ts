import { describe, expect, it } from "vitest";

import { ekranGorunumu, iterasyonAdiyla, MESAJLAR } from "./gorunum";

describe("iterasyonAdiyla", () => {
  const sprint = (id: number, programId: number) => ({
    id,
    programId,
    ad: `Sprint ${id}`,
    baslangic: "2026-11-19",
    bitis: "2026-11-24",
  });
  const iterasyonlar = [
    { id: 10, ad: "İterasyon 1" },
    { id: 20, ad: "İterasyon 2" },
  ];

  it("tek sprintli iterasyonda iterasyonun adı görünür", () => {
    expect(
      iterasyonAdiyla([sprint(1, 10), sprint(2, 20)], iterasyonlar).map(
        (s) => s.ad,
      ),
    ).toEqual(["İterasyon 1", "İterasyon 2"]);
  });

  it("iterasyonda birden çok sprint varsa ya da ad yoksa numara sprintten gelir", () => {
    expect(
      iterasyonAdiyla(
        [sprint(1, 10), sprint(2, 10), sprint(3, 30)],
        iterasyonlar,
      ).map((s) => s.ad),
    ).toEqual(["İterasyon 1", "İterasyon 2", "İterasyon 3"]);
  });
});

const tamam = {
  durum: "tamam" as const,
  programVar: true,
  sprintSayisi: 2,
  sprintSecili: true,
};

describe("ekranGorunumu (boş durumlar)", () => {
  it("her eksik veri için kendi mesajı", () => {
    expect(ekranGorunumu({ durum: "hata" })).toEqual({
      tur: "mesaj",
      metin: MESAJLAR.hata,
    });
    expect(ekranGorunumu({ ...tamam, programVar: false }).tur).toBe("mesaj");
    expect(ekranGorunumu({ ...tamam, sprintSayisi: 0 })).toMatchObject({
      metin: MESAJLAR.sprintYok,
    });
    expect(
      ekranGorunumu({ ...tamam, sprintSecili: false, plan: null }),
    ).toMatchObject({ metin: MESAJLAR.sprintSecilmedi });
    expect(
      ekranGorunumu({ ...tamam, plan: { durum: "tablo_yok" } }),
    ).toMatchObject({ metin: MESAJLAR.tabloYok });
    expect(
      ekranGorunumu({ ...tamam, plan: { durum: "hata", mesaj: "x" } }),
    ).toMatchObject({ metin: MESAJLAR.planOkunamadi });
  });

  it("kayıt yoksa 'Başlangıç planı kaydı bulunmuyor'", () => {
    expect(
      ekranGorunumu({ ...tamam, plan: { durum: "tamam", kayit: null } }),
    ).toEqual({ tur: "mesaj", metin: "Başlangıç planı kaydı bulunmuyor" });
  });

  it("bozuk kayıt gösterilmez", () => {
    expect(
      ekranGorunumu({
        ...tamam,
        plan: { durum: "tamam", kayit: { sprintId: "x" } },
      }),
    ).toMatchObject({ metin: MESAJLAR.planOkunamadi });
  });

  it("geçerli kayıt plan olarak döner", () => {
    const kayit = {
      sprintId: 6,
      kayitZamani: "2026-12-07T06:00:00.000Z",
      epicler: [],
    };
    expect(
      ekranGorunumu({ ...tamam, plan: { durum: "tamam", kayit } }),
    ).toEqual({ tur: "plan", kayit });
  });
});
