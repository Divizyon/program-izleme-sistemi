import { describe, expect, it } from "vitest";

import {
  ayrintiSatirlari,
  bildirimGrubu,
  cubukOlcegi,
  goreliZaman,
  kaynakAdresi,
  okunanlariBuda,
  okunanlariCoz,
  okunmamisSayisi,
  turAdi,
} from "./bildirim";

describe("bildirimGrubu", () => {
  it("türleri tuvaldeki gruplara ayırır", () => {
    expect(bildirimGrubu("ekip_kritik")).toBe("kritik");
    expect(bildirimGrubu("talep_yanit_bekliyor")).toBe("destek");
    expect(bildirimGrubu("dusuk_katilimli_etkinlik")).toBe("etkinlik");
    expect(bildirimGrubu("urun_hedefi_gerisinde")).toBe("urun");
    expect(bildirimGrubu("ilerleme_yok")).toBe("ilerleme");
  });
  it("bilinmeyen tür ilerleme sayılır", () => {
    expect(bildirimGrubu("yeni_tur")).toBe("ilerleme");
    expect(turAdi("yeni_tur")).toBe("yeni_tur");
  });
});

describe("goreliZaman", () => {
  const simdi = new Date("2026-12-18T15:00:00Z"); // İstanbul 18:00
  it("dakika ve saat", () => {
    expect(goreliZaman("2026-12-18T14:59:40Z", simdi)).toBe("Az önce");
    expect(goreliZaman("2026-12-18T14:48:00Z", simdi)).toBe("12 dk önce");
    expect(goreliZaman("2026-12-18T12:00:00Z", simdi)).toBe("3 sa önce");
  });
  it("İstanbul gününe göre dün ve tarih", () => {
    expect(goreliZaman("2026-12-17T10:00:00Z", simdi)).toBe("Dün");
    expect(goreliZaman("2026-12-16T10:00:00Z", simdi)).toBe("16 Aralık 2026");
  });
  it("İstanbul'da gece yarısından önce dün", () => {
    // 17 Ara 23:30 İstanbul = 20:30Z; şimdi 18 Ara 00:30 İstanbul.
    expect(
      goreliZaman("2026-12-17T20:30:00Z", new Date("2026-12-17T21:30:00Z")),
    ).toBe("Dün");
  });
});

describe("cubukOlcegi", () => {
  it("oranlar 100 üzerinden", () => {
    expect(cubukOlcegi(66.7, 70)).toEqual({ doluluk: 66.7, esikYeri: 70 });
  });
  it("sayılar büyük olanın 1,25 katı üzerinden", () => {
    expect(cubukOlcegi(200, 100)).toEqual({ doluluk: 80, esikYeri: 40 });
  });
  it("eşik yoksa çizgi yok", () => {
    expect(cubukOlcegi(5, null).esikYeri).toBeNull();
  });
});

describe("ayrinti ve bağlantı", () => {
  it("dört kutu", () => {
    const s = ayrintiSatirlari({
      id: "a",
      tur: "ekip_kritik",
      aciklama: "x",
      deger: 1,
      esik: null,
      ilkGorulme: "2026-12-18T09:00:00Z",
      kararDurumu: "decided",
      baglanti: "/ekip",
    });
    expect(s.map((r) => r.ad)).toEqual([
      "Uyarı türü",
      "Eşik",
      "İlk görülme",
      "Karar",
    ]);
    expect(s[1]?.deger).toBe("—");
    expect(s[3]?.deger).toBe("Karar alındı");
  });
  it("yalnız uygulama içi bağlantı", () => {
    expect(kaynakAdresi("/ekip/1")).toBe("/ekip/1");
    expect(kaynakAdresi("//kotu.site")).toBeNull();
    expect(kaynakAdresi("https://x")).toBeNull();
  });
});

describe("okundu durumu", () => {
  it("bozuk kayıt boş sayılır", () => {
    expect(okunanlariCoz("{")).toEqual(new Set());
    expect(okunanlariCoz('[1,"a"]')).toEqual(new Set(["a"]));
  });
  it("kapanan uyarılar budanır, okunmamışlar sayılır", () => {
    const okunan = new Set(["a", "eski"]);
    const liste = [{ id: "a" }, { id: "b" }];
    expect(okunanlariBuda(okunan, liste)).toEqual(new Set(["a"]));
    expect(okunmamisSayisi(liste, okunan)).toBe(1);
  });
});
