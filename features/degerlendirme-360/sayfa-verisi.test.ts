import { describe, expect, it } from "vitest";

import { ornekDegerlendirme } from "./ornek-degerlendirme";
import { sayfaVerisi } from "./sayfa-verisi";

const veri = ornekDegerlendirme("animasyon", {
  okunduguAn: "2026-12-23T09:00:00.000Z",
  kisiDuzeyi: true,
  iliskiGorur: true,
});

describe("sayfaVerisi · sayfa yalnız kendi verisini gönderir", () => {
  it("ilişki satırları yalnız değerlendirme sayfasına gider", () => {
    expect(sayfaVerisi(veri, "degerlendirme").iliskiler).toBe(veri.iliskiler);
    expect(sayfaVerisi(veri, "genel").iliskiler).toEqual([]);
  });

  it("yetkisi olmayanda null null kalır", () => {
    const yetkisiz = { ...veri, iliskiler: null };
    expect(sayfaVerisi(yetkisiz, "puanlar").iliskiler).toBeNull();
    expect(sayfaVerisi(yetkisiz, "degerlendirme").iliskiler).toBeNull();
  });

  it("açık uçlu metinler yalnız puanlar sayfasına gider", () => {
    const metinli = {
      ...veri,
      donemler: veri.donemler.map((d) => ({
        ...d,
        metinler: [{}] as unknown as typeof d.metinler,
      })),
    };
    const sayi = (s: Parameters<typeof sayfaVerisi>[1]) =>
      sayfaVerisi(metinli, s).donemler.flatMap((d) => d.metinler).length;
    expect(sayi("puanlar")).toBe(veri.donemler.length);
    expect(sayi("genel") + sayi("degerlendirme") + sayi("rol")).toBe(0);
  });
});
