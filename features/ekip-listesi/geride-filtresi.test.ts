import { describe, expect, it } from "vitest";

import type { EkipDurumu } from "@/lib/ekip-durumu";

import {
  gerideEkipSayisi,
  gerideFiltrele,
  yalnizcaGerideOku,
} from "./geride-filtresi";

const GERIDE: EkipDurumu = {
  durum: "geride",
  gecikmisKartlar: ["US-1"],
  tarihiEksikKartlar: [],
};
const VERI_EKSIK: EkipDurumu = {
  durum: "veri_eksik",
  tarihiEksikKartlar: ["US-2"],
};
const PLANINDA: EkipDurumu = { durum: "planinda" };

describe("yalnizcaGerideOku (T-49.1)", () => {
  it("yalnızca ?durum=geride değerinde true döner", () => {
    expect(yalnizcaGerideOku("geride")).toBe(true);
    expect(yalnizcaGerideOku(["geride", "planinda"])).toBe(true);
    expect(yalnizcaGerideOku("planinda")).toBe(false);
    expect(yalnizcaGerideOku("")).toBe(false);
    expect(yalnizcaGerideOku(undefined)).toBe(false);
  });
});

describe("gerideEkipSayisi (AC-49.1)", () => {
  it("yalnızca geride ekipleri sayar; 'Veri eksik' ekipler sayılmaz", () => {
    expect(
      gerideEkipSayisi([
        { durum: GERIDE },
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

describe("gerideFiltrele (AC-49.3)", () => {
  const satirlar = [
    { ad: "Program İzleme", durum: GERIDE },
    { ad: "Günlük", durum: VERI_EKSIK },
    { ad: "Marketplace", durum: PLANINDA },
    { ad: "360", durum: null },
  ];

  it("filtre açıkken yalnızca geride ekipleri döndürür", () => {
    expect(gerideFiltrele(satirlar, true).map((s) => s.ad)).toEqual([
      "Program İzleme",
    ]);
  });

  it("filtre kapalıyken bütün satırları korur", () => {
    expect(gerideFiltrele(satirlar, false)).toHaveLength(4);
  });
});
