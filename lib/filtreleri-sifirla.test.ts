import { describe, expect, it } from "vitest";

import {
  filtreleriSifirla,
  sifirlamaSorgusu,
  sifirlaGorunurMu,
} from "./filtreleri-sifirla";
import { ortakFiltreyiOku, type OrtakFiltre } from "./ortak-filtre";

const EKIPLER = ["Ekip 1", "Ekip 2", "Ekip 3"];
const ALANLAR = ["ad", "oran"] as const;

function oku(parametreler: Record<string, string | string[]>) {
  return ortakFiltreyiOku(parametreler, {
    ekipler: EKIPLER,
    siralamaAlanlari: ALANLAR,
  });
}

describe("sifirlaGorunurMu (AC-38.1)", () => {
  it("varsayılan durumda (ilk açılış) buton görünmüyor", () => {
    expect(sifirlaGorunurMu(oku({}))).toBe(false);
  });

  it("ekip, tarih ya da devam filtresi değişince görünüyor", () => {
    expect(sifirlaGorunurMu(oku({ ekip: "Ekip 1" }))).toBe(true);
    expect(
      sifirlaGorunurMu(oku({ baslangic: "2026-12-01", bitis: "2026-12-07" })),
    ).toBe(true);
    expect(sifirlaGorunurMu(oku({ devam: "kritik" }))).toBe(true);
  });

  it("geçersiz değerler varsayılana düştüğü için buton görünmüyor", () => {
    expect(
      sifirlaGorunurMu(oku({ ekip: "Yok", devam: "acik", bitis: "x" })),
    ).toBe(false);
  });

  it("yalnızca sıralama değiştiyse görünmüyor (sıralama filtre değil)", () => {
    expect(sifirlaGorunurMu(oku({ sirala: "oran", yon: "azalan" }))).toBe(
      false,
    );
  });
});

describe("filtreleriSifirla (AC-38.2)", () => {
  it("Ekip = Tümü, Tarih = Tüm Program, Devam filtresi = Kapalı oluyor", () => {
    const filtre = oku({
      ekip: ["Ekip 1", "Ekip 2"],
      baslangic: "2026-12-01",
      bitis: "2026-12-07",
      devam: "kritik",
    });
    expect(filtreleriSifirla(filtre)).toEqual({
      ekipler: [],
      tarih: { tur: "tum-program" },
      devamFiltresi: false,
      siralama: null,
    });
  });

  it("sıralama korunuyor", () => {
    const filtre = oku({ ekip: "Ekip 1", sirala: "oran", yon: "azalan" });
    expect(filtreleriSifirla(filtre).siralama).toEqual({
      alan: "oran",
      yon: "azalan",
    });
  });

  it("girdiyi değiştirmiyor", () => {
    const filtre: OrtakFiltre = oku({ ekip: "Ekip 1", devam: "kritik" });
    filtreleriSifirla(filtre);
    expect(filtre).toMatchObject({ ekipler: ["Ekip 1"], devamFiltresi: true });
  });
});

describe("sifirlamaSorgusu", () => {
  it("bütün filtreler sıfırlanınca boş sorgu (ilk açılış adresi)", () => {
    const filtre = oku({ ekip: "Ekip 1", devam: "kritik" });
    expect(sifirlamaSorgusu(filtre)).toBe("");
  });

  it("sıralama sorguda kalıyor; okununca varsayılan filtre çıkıyor", () => {
    const sorgu = sifirlamaSorgusu(
      oku({ ekip: "Ekip 2", sirala: "ad", devam: "kritik" }),
    );
    expect(sorgu).toBe("sirala=ad");
    const geri = oku(Object.fromEntries(new URLSearchParams(sorgu)));
    expect(sifirlaGorunurMu(geri)).toBe(false);
  });
});
