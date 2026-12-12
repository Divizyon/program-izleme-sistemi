import { describe, expect, it } from "vitest";

import {
  dagilimToplami,
  ekipDagilimi,
  hedefGerceklesen,
  HEDEF_GERCEKLESEN_METINLERI as M,
  olgunlukDagilimi,
  sprintDagilimi,
  tamamlanmaYuzdesi,
  type GerceklesenUrun,
} from "./urun-hedef-gerceklesen";

const S3 = { id: "3", ad: "Sprint 3", baslangic: "2026-11-24" };
const S4 = { id: "4", ad: "Sprint 4", baslangic: "2026-12-08" };

const u = (id: string, ek: Partial<GerceklesenUrun> = {}): GerceklesenUrun => ({
  id,
  sprint: S4,
  ekip: "Kuzey",
  olgunluk: "beta",
  ...ek,
});

// Örnek: 7 gerçekleşen ürün.
const URUNLER = [
  u("1"),
  u("2", { olgunluk: "demo" }),
  u("3", { sprint: S3, ekip: "Güney", olgunluk: "live" }),
  u("4", { sprint: S3, ekip: "Güney" }),
  u("5", { sprint: null, ekip: "Batı", olgunluk: "discontinued" }),
  u("6", { ekip: null }),
  u("7", { olgunluk: null }),
];

describe("tamamlanma yüzdesi", () => {
  it("gerçekleşen ÷ hedef, tam yüzde", () => {
    expect(tamamlanmaYuzdesi(7, 10)).toBe(70);
    expect(tamamlanmaYuzdesi(2, 3)).toBe(67);
    expect(tamamlanmaYuzdesi(12, 10)).toBe(120);
    expect(tamamlanmaYuzdesi(0, 10)).toBe(0);
  });

  it("hedef girilmediyse yüzde yok", () => {
    expect(tamamlanmaYuzdesi(7, null)).toBeNull();
    expect(tamamlanmaYuzdesi(7, 0)).toBeNull();
  });
});

describe("dağılımlar: toplam gerçekleşene eşit", () => {
  it("sprint: eskiden yeniye, sprinti bilinmeyen ayrı satırda", () => {
    const d = sprintDagilimi(URUNLER);
    expect(d.map((s) => [s.ad, s.sayi])).toEqual([
      ["Sprint 3", 2],
      ["Sprint 4", 4],
      [M.sprintYok, 1],
    ]);
    expect(dagilimToplami(d)).toBe(URUNLER.length);
  });

  it("ekip: ada göre, ekibi bilinmeyen ayrı satırda", () => {
    const d = ekipDagilimi(URUNLER);
    expect(d.map((s) => [s.ad, s.sayi])).toEqual([
      ["Batı", 1],
      ["Güney", 2],
      ["Kuzey", 3],
      [M.ekipYok, 1],
    ]);
    expect(dagilimToplami(d)).toBe(URUNLER.length);
  });

  it("olgunluk: dört seviye her zaman (0 dahil), boş seviye ayrı satırda", () => {
    const d = olgunlukDagilimi(URUNLER);
    expect(d.map((s) => [s.ad, s.sayi])).toEqual([
      ["Demo", 1],
      ["Beta", 3],
      ["Yayında", 1],
      ["Durduruldu", 1],
      [M.seviyeYok, 1],
    ]);
    expect(dagilimToplami(d)).toBe(URUNLER.length);
    expect(olgunlukDagilimi([]).map((s) => s.sayi)).toEqual([0, 0, 0, 0]);
  });

  it("bilinmeyen yoksa bilinmeyen satırı çıkmaz", () => {
    expect(sprintDagilimi([u("1")]).map((s) => s.ad)).toEqual(["Sprint 4"]);
  });
});

describe("bölüm (F6.4 AC-02, AC-03, AC-05)", () => {
  it("hedef, gerçekleşen, yüzde ve dağılımlar", () => {
    const b = hedefGerceklesen({
      kaynak: "tamam",
      hedef: 10,
      gerceklesen: URUNLER,
    });
    expect(b).toMatchObject({
      durum: "tamam",
      hedef: 10,
      hedefMetni: "10 ürün",
      gerceklesen: 7,
      tamamlanmaYuzdesi: 70,
    });
    if (b.durum !== "tamam") throw new Error();
    for (const d of Object.values(b.dagilimlar)) {
      expect(dagilimToplami(d)).toBe(b.gerceklesen);
    }
  });

  it("hedef girilmediyse 'Hedef girilmedi', gerçekleşen ve dağılım yine görünür", () => {
    const b = hedefGerceklesen({
      kaynak: "tamam",
      hedef: null,
      gerceklesen: URUNLER,
    });
    expect(b).toMatchObject({
      hedefMetni: M.hedefGirilmedi,
      tamamlanmaYuzdesi: null,
      gerceklesen: 7,
    });
  });

  it("Marketplace okunamazsa yalnızca 'Veri yok'", () => {
    expect(
      hedefGerceklesen({ kaynak: "okunamadi", hedef: 10, gerceklesen: [] }),
    ).toEqual({ durum: "veri_yok", metin: "Veri yok" });
  });

  it("hiç gerçekleşen ürün yoksa 0, yüzde 0", () => {
    const b = hedefGerceklesen({ kaynak: "tamam", hedef: 5, gerceklesen: [] });
    expect(b).toMatchObject({ gerceklesen: 0, tamamlanmaYuzdesi: 0 });
  });
});
