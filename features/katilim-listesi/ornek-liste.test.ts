import { describe, expect, it } from "vitest";

import { programdakiler, programEkipSayilari } from "./liste-karsilastirma";
import {
  ornekAd,
  ornekListeKisileri,
  ornekliModel,
  ornekliYetkinlik,
} from "./ornek-liste";
import type { TumListeModeli } from "./tum-liste";
import { PROFIL_EKSENLERI } from "./yetkinlik";

const gercek: TumListeModeli = {
  sprintAdlari: ["Sprint 1", "Sprint 2"],
  ekipler: ["360"],
  kisiler: [
    {
      id: "g1",
      ad: "Gerçek Kişi",
      ekip: "360",
      etkinlikOrani: 70,
      aktiflik: 60,
      sprintler: [],
      katildigiSprint: 0,
      ortalamaDevam: null,
    },
  ],
};

describe("ornek-liste", () => {
  it("adlar 110 kişide tekil", () => {
    const adlar = Array.from({ length: 110 }, (_, i) => ornekAd(i));
    expect(new Set(adlar).size).toBe(110);
  });

  it("Animasyon 50, Yeni Medya 60 kişi, dörder ekip; Yazılım'a karışmaz", () => {
    const model = ornekliModel(gercek);
    expect(programdakiler(model.kisiler, "yazilim").map((k) => k.id)).toEqual([
      "g1",
    ]);
    for (const [program, kisi, boylar] of [
      ["animasyon", 50, [13, 13, 12, 12]],
      ["yeni_medya", 60, [15, 15, 15, 15]],
    ] as const) {
      expect(programdakiler(model.kisiler, program)).toHaveLength(kisi);
      const ekipler = programEkipSayilari(
        model.ekipler,
        model.kisiler,
        program,
      );
      expect(ekipler.map((e) => e.kisi)).toEqual(boylar);
    }
  });

  it("değerler sabit ve aralıkta; sprintler gerçek sprint adlarıyla", () => {
    const a = ornekListeKisileri(gercek.sprintAdlari);
    expect(ornekListeKisileri(gercek.sprintAdlari)).toEqual(a);
    for (const k of a) {
      expect(k.sprintler.map((s) => s.ad)).toEqual(["Sprint 1", "Sprint 2"]);
      expect(k.etkinlikOrani).toBeGreaterThanOrEqual(55);
      expect(k.etkinlikOrani).toBeLessThanOrEqual(98);
      expect(k.katildigiSprint).toBe(2);
    }
  });

  it("360 puanları yalnız okuma tamamsa eklenir", () => {
    expect(ornekliYetkinlik({ durum: "yetkisiz" }, [])).toEqual({
      durum: "yetkisiz",
    });
    const veri = ornekliYetkinlik(
      { durum: "tamam", kisiler: { g1: [] } },
      gercek.sprintAdlari,
    );
    if (veri.durum !== "tamam") throw new Error("tamam bekleniyordu");
    expect(veri.kisiler.g1).toEqual([]);
    const donem = veri.kisiler["ornek-animasyon-1-kisi-1"][0];
    expect(donem.baslik).toBe("Sprint 2");
    expect(donem.yetkinlikler).toEqual([...PROFIL_EKSENLERI]);
    for (const puan of Object.values(donem.puanlar)) {
      expect(puan).toBeGreaterThanOrEqual(2.5);
      expect(puan).toBeLessThanOrEqual(4.8);
    }
  });
});
