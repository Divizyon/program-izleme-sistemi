import { describe, expect, it } from "vitest";

import {
  agacYerlesimi,
  baglantiEgrisi,
  EKIP_ARALIK,
  EKIP_YUKSEKLIK,
  EN_AZ_YUKSEKLIK,
  KART_YUKSEKLIK,
  kartUst,
  KENAR,
  KISI_ARALIK,
  KISI_YUKSEKLIK,
} from "./agac-yerlesimi";

describe("ağaç yerleşimi", () => {
  it("başlangıçta hiçbir dal açık değil: kişi satırı yok, ekipler ortalı", () => {
    const y = agacYerlesimi(4, null);
    expect(y.kisiUst).toEqual([]);
    expect(y.yukseklik).toBe(EN_AZ_YUKSEKLIK);
    const ilk = y.ekipUst[0];
    const son = y.ekipUst[3] + EKIP_YUKSEKLIK;
    // Üst ve alt boşluk eşit: ekipler tuvalde ortalı.
    expect(ilk).toBeCloseTo(y.yukseklik - son, 6);
  });

  it("seçili ekibin kişileri sıralı, aralıklı ve tuvalin içinde", () => {
    const y = agacYerlesimi(4, { sira: 0, kisiSayisi: 14 });
    expect(y.kisiUst).toHaveLength(14);
    expect(y.kisiUst[1] - y.kisiUst[0]).toBe(KISI_YUKSEKLIK + KISI_ARALIK);
    expect(y.kisiUst[0]).toBeGreaterThanOrEqual(KENAR);
    expect(y.kisiUst[13] + KISI_YUKSEKLIK).toBeLessThanOrEqual(
      y.yukseklik - KENAR,
    );
  });

  it("çok kişili ekip tuvali uzatır; satırlar taşmaz", () => {
    const y = agacYerlesimi(2, { sira: 1, kisiSayisi: 40 });
    expect(y.yukseklik).toBeGreaterThan(EN_AZ_YUKSEKLIK);
    expect(y.kisiUst[39] + KISI_YUKSEKLIK).toBeLessThanOrEqual(
      y.yukseklik - KENAR,
    );
  });

  it("ekip kartları arasındaki boşluk sabit", () => {
    const y = agacYerlesimi(3, null);
    expect(y.ekipUst[1] - y.ekipUst[0]).toBe(EKIP_YUKSEKLIK + EKIP_ARALIK);
  });

  it("kişi kartı satıra hizalanır ama tuvalin dışına taşmaz", () => {
    const y = agacYerlesimi(4, { sira: 0, kisiSayisi: 14 });
    const ilk = kartUst(y.kisiUst[0], y.yukseklik);
    const son = kartUst(y.kisiUst[13], y.yukseklik);
    expect(ilk).toBeGreaterThanOrEqual(16);
    expect(son + KART_YUKSEKLIK).toBeLessThanOrEqual(y.yukseklik - 16);
  });

  it("bağlantı eğrisi iki noktayı birleştirir", () => {
    expect(baglantiEgrisi(0, 10, 100, 50)).toBe(
      "M 0 10 C 50 10, 50 50, 100 50",
    );
  });
});
