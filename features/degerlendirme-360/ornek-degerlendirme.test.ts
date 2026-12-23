import { describe, expect, it } from "vitest";

import {
  ornekDegerlendirme,
  ornekProgramEkipleri,
} from "./ornek-degerlendirme";

const yetki = {
  okunduguAn: "2026-12-23T09:00:00.000Z",
  kisiDuzeyi: true,
  iliskiGorur: true,
};

describe("örnek değerlendirme verisi (23 Ara)", () => {
  it("Animasyon 50, Yeni Medya 60 kişi; üç dönem, en yeni üstte", () => {
    for (const [program, kisi] of [
      ["animasyon", 50],
      ["yeni_medya", 60],
    ] as const) {
      const v = ornekDegerlendirme(program, yetki);
      expect(v.donemler).toHaveLength(3);
      for (const d of v.donemler) expect(d.kisiPuanlari).toHaveLength(kisi);
      expect(v.donemSecenekleri[0]?.ad).toBe("Aralık değerlendirmesi");
      for (const s of v.donemSecenekleri)
        expect(v.programEkipSonuclari[s.anahtar]).toBeDefined();
    }
  });

  it("ekipler örnek ekipler; adlar tekrar etmez, iki programda da ayrı", () => {
    const an = ornekDegerlendirme("animasyon", yetki).donemler[0]!;
    const ym = ornekDegerlendirme("yeni_medya", yetki).donemler[0]!;
    const adlar = [...an.kisiPuanlari, ...ym.kisiPuanlari].map(
      (k) => k.katilimci,
    );
    expect(new Set(adlar).size).toBe(110);
    expect(new Set(an.kisiPuanlari.map((k) => k.ekip))).toEqual(
      new Set(ornekProgramEkipleri("animasyon")),
    );
  });

  it("puanlar 1–5 arasında; her açılışta aynı", () => {
    const a = ornekDegerlendirme("yeni_medya", yetki);
    expect(ornekDegerlendirme("yeni_medya", yetki)).toEqual(a);
    const puanlar = a.donemler.flatMap((d) => [
      ...d.kisiSeviyeleri.map((s) => s.puan),
      ...d.rolSeviyeleri.map((s) => s.puan),
    ]);
    for (const p of puanlar) {
      expect(p).toBeGreaterThanOrEqual(1);
      expect(p).toBeLessThanOrEqual(5);
    }
  });

  it("gerçek okumanın yetkisini izler", () => {
    const v = ornekDegerlendirme("animasyon", {
      ...yetki,
      kisiDuzeyi: false,
      iliskiGorur: false,
    });
    expect(v.kisiDuzeyiGosteriliyor).toBe(false);
    expect(v.iliskiler).toBeNull();
  });
});
