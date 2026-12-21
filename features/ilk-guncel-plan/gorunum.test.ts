import { describe, expect, it } from "vitest";

import { ekranGorunumu, MESAJLAR } from "./gorunum";

const kayit = {
  sprintId: 4,
  kayitZamani: "2026-12-07T00:05:00Z",
  epicler: [
    { id: "a", ad: "Kart a", ekip: "squad-01", ilkTeslimTarihi: "2026-12-08" },
  ],
};

const tamam = {
  durum: "tamam" as const,
  programVar: true,
  sprintSayisi: 2,
  sprintSecili: true,
};

describe("ekranGorunumu (T-44.1)", () => {
  it.each([
    [{ durum: "hata" as const }, MESAJLAR.hata],
    [{ ...tamam, programVar: false }, MESAJLAR.programYok],
    [{ ...tamam, sprintSayisi: 0 }, MESAJLAR.sprintYok],
    [{ ...tamam, sprintSecili: false, plan: null }, MESAJLAR.sprintSecilmedi],
    [{ ...tamam, plan: { durum: "tablo_yok" as const } }, MESAJLAR.tabloYok],
    [
      { ...tamam, plan: { durum: "hata" as const, mesaj: "x" } },
      MESAJLAR.planOkunamadi,
    ],
    [
      { ...tamam, plan: { durum: "tamam" as const, kayit: { bozuk: true } } },
      MESAJLAR.planOkunamadi,
    ],
  ])("%j → mesaj", (veri, metin) => {
    expect(ekranGorunumu(veri)).toEqual({ tur: "mesaj", metin });
  });

  it("kayıt yoksa plan ekranındaki boş metin", () => {
    const g = ekranGorunumu({
      ...tamam,
      plan: { durum: "tamam", kayit: null },
    });
    expect(g).toEqual({
      tur: "mesaj",
      metin: "Başlangıç planı kaydı bulunmuyor",
    });
  });

  it("epic etiketi olan kart yoksa mesaj", () => {
    const g = ekranGorunumu({
      ...tamam,
      plan: { durum: "tamam", kayit },
      etiketler: new Map([["a", ["pi-us-41"]]]),
      guncelTarihler: new Map([["a", "2026-12-08"]]),
    });
    expect(g).toEqual({ tur: "mesaj", metin: MESAJLAR.epicYok });
  });

  it("plan: ilk ve güncel tarih, değişen sayısı", () => {
    const g = ekranGorunumu({
      ...tamam,
      plan: { durum: "tamam", kayit },
      etiketler: new Map([["a", ["pi-e2"]]]),
      guncelTarihler: new Map([["a", "2026-12-10"]]),
    });
    expect(g.tur).toBe("plan");
    if (g.tur !== "plan") return;
    expect(g.kayitZamani).toBe("2026-12-07T00:05:00Z");
    expect(g.plan.degisenSayisi).toBe(1);
    expect(g.plan.epicler[0].kartlar[0]).toMatchObject({
      ilkTarih: "2026-12-08",
      guncelTarih: "2026-12-10",
    });
  });
});
