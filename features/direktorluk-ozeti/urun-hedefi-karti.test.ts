import { describe, expect, it } from "vitest";

import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";

import { urunHedefiKarti } from "./urun-hedefi-karti";

const tamam = (hedef: number | null, hedefMetni: string, gerceklesen: number) =>
  ({
    durum: "tamam",
    donem: { baslangic: "2026-11-19", bitis: "2026-12-18" },
    sonGuncelleme: null,
    bolum: {
      durum: "tamam",
      hedef,
      hedefMetni,
      gerceklesen,
      tamamlanmaYuzdesi: null,
      tarihsizUrunSayisi: 0,
      dagilimlar: { sprint: [], ekip: [], olgunluk: [] },
    },
  }) as HedefGerceklesenVerisi;

describe("urunHedefiKarti (E8-T05)", () => {
  it("gerçekleşen / hedef, E6-T11'in okumasından", () => {
    expect(urunHedefiKarti(tamam(20, "20", 8))).toEqual({
      durum: "deger",
      deger: "8 / 20 ürün",
      gerceklesen: 8,
      hedef: 20,
    });
  });
  it("hedef yoksa 0 değil 'Hedef girilmedi'", () => {
    expect(urunHedefiKarti(tamam(null, "Hedef girilmedi", 5))).toEqual({
      durum: "mesaj",
      mesaj: "Hedef girilmedi",
    });
  });
  it("okunamazsa Veri yok, program yoksa mesaj", () => {
    expect(urunHedefiKarti({ durum: "hata" })).toEqual({
      durum: "mesaj",
      mesaj: "Veri yok",
    });
    expect(urunHedefiKarti({ durum: "program_yok" }).durum).toBe("mesaj");
  });
});
