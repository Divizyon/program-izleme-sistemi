import { describe, expect, it } from "vitest";

import type { EkipDurumu } from "@/lib/ekip-durumu";

import {
  ekipAra,
  ekipAramasiOku,
  ekipleriSirala,
  gerideEkipSayisi,
  gerideFiltrele,
  siralamaOku,
  yalnizcaGerideOku,
} from "./geride-filtresi";

const GERIDE_1: EkipDurumu = {
  durum: "geride",
  gecikmisKartlar: ["US-1"],
  tarihiEksikKartlar: [],
};
const GERIDE_2: EkipDurumu = {
  durum: "geride",
  gecikmisKartlar: ["US-2", "US-3"],
  tarihiEksikKartlar: [],
};
const VERI_EKSIK: EkipDurumu = {
  durum: "veri_eksik",
  tarihiEksikKartlar: ["US-4"],
};
const PLANINDA: EkipDurumu = { durum: "planinda" };

describe("yalnizcaGerideOku · siralamaOku · ekipAramasiOku", () => {
  it("yalnızca ?durum=geride değerinde true döner", () => {
    expect(yalnizcaGerideOku("geride")).toBe(true);
    expect(yalnizcaGerideOku(["geride", "planinda"])).toBe(true);
    expect(yalnizcaGerideOku("planinda")).toBe(false);
    expect(yalnizcaGerideOku("")).toBe(false);
    expect(yalnizcaGerideOku(undefined)).toBe(false);
  });

  it("siralamaOku geçerli seçenekleri okur, bilinmeyende 'ad' döner", () => {
    expect(siralamaOku("gecikmis")).toBe("gecikmis");
    expect(siralamaOku("gecikme")).toBe("gecikme");
    expect(siralamaOku("ad")).toBe("ad");
    expect(siralamaOku("bilinmeyen")).toBe("ad");
    expect(siralamaOku(undefined)).toBe("ad");
  });

  it("ekipAramasiOku boşlukları kırpar", () => {
    expect(ekipAramasiOku("  İzleme  ")).toBe("İzleme");
    expect(ekipAramasiOku(undefined)).toBe("");
  });
});

describe("gerideEkipSayisi (AC-49.1)", () => {
  it("yalnızca geride ekipleri sayar; 'Veri eksik' ekipler sayılmaz", () => {
    expect(
      gerideEkipSayisi([
        { durum: GERIDE_1 },
        { durum: VERI_EKSIK },
        { durum: PLANINDA },
        { durum: { durum: "sprintte_kart_yok" } },
        { durum: { durum: "aktif_sprint_yok" } },
        { durum: null },
      ]),
    ).toBe(1);
  });

  it("geride ekip yoksa 0 döner", () => {
    expect(gerideEkipSayisi([{ durum: VERI_EKSIK }, { durum: PLANINDA }])).toBe(
      0,
    );
    expect(gerideEkipSayisi([])).toBe(0);
  });
});

describe("gerideFiltrele + ekipAra (AC-49.3 · AC-50.2)", () => {
  const satirlar = [
    { ad: "Program İzleme", durum: GERIDE_1 },
    { ad: "Günlük İzleme", durum: PLANINDA },
    { ad: "Marketplace", durum: GERIDE_2 },
    { ad: "360", durum: VERI_EKSIK },
  ];

  it("geride filtresi ve ekip adı araması iki koşulu birden uygular (Türkçe büyük/küçük harf duyarsız)", () => {
    const geride = gerideFiltrele(satirlar, true);
    expect(ekipAra(geride, "izleme").map((s) => s.ad)).toEqual([
      "Program İzleme",
    ]);
    expect(ekipAra(geride, "günlük")).toEqual([]);
  });

  it("arama boşsa tüm satırları korur", () => {
    expect(ekipAra(satirlar, "   ")).toHaveLength(4);
  });
});

describe("ekipleriSirala (T-50.1 · AC-50.1)", () => {
  const satirlar = [
    { ad: "Zeta", durum: GERIDE_2, enUzunGecikmeGunu: 3 },
    { ad: "Alfa", durum: GERIDE_2, enUzunGecikmeGunu: 7 },
    { ad: "Beta", durum: GERIDE_2, enUzunGecikmeGunu: 7 },
    { ad: "Gama", durum: GERIDE_1, enUzunGecikmeGunu: 10 },
    { ad: "Delta", durum: PLANINDA, enUzunGecikmeGunu: null },
  ];

  it("gecikmis: en çok gecikmiş kart üstte, eşitlikte en uzun gecikme, sonra ekip adı", () => {
    expect(ekipleriSirala(satirlar, "gecikmis").map((s) => s.ad)).toEqual([
      "Alfa",
      "Beta",
      "Zeta",
      "Gama",
      "Delta",
    ]);
  });

  it("gecikme: en uzun gecikme (gün) üstte, eşitlikte gecikmiş kart sayısı, sonra ekip adı", () => {
    expect(ekipleriSirala(satirlar, "gecikme").map((s) => s.ad)).toEqual([
      "Gama",
      "Alfa",
      "Beta",
      "Zeta",
      "Delta",
    ]);
  });

  it("ad: ekip adına göre Türkçe alfabetik sıralar", () => {
    expect(ekipleriSirala(satirlar, "ad").map((s) => s.ad)).toEqual([
      "Alfa",
      "Beta",
      "Delta",
      "Gama",
      "Zeta",
    ]);
  });
});
