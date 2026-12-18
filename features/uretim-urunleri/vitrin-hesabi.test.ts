import { describe, expect, it } from "vitest";

import {
  halkaYaricapi,
  KATEGORISIZ,
  kategoriSecenekleri,
  onaUzaklik,
  onIndeks,
  platformSecenekleri,
  TUMU,
  vitrineSuz,
} from "./vitrin-hesabi";

const u = (kategori: string | null, platformlar: string[]) => ({
  kategori,
  platformlar,
});
const URUNLER = [
  u("Web", ["Web", "Mobil"]),
  u("Mobil", ["Mobil"]),
  u(null, ["Masaüstü"]),
  u("Web", ["Web"]),
];

describe("vitrin süzgeci", () => {
  it("kategori ve platformu birlikte uygular; Kategorisiz boş kategoriyi seçer", () => {
    expect(vitrineSuz(URUNLER, { kategori: "Web", platform: "Mobil" })).toEqual(
      [URUNLER[0]],
    );
    expect(
      vitrineSuz(URUNLER, { kategori: KATEGORISIZ, platform: TUMU }),
    ).toEqual([URUNLER[2]]);
    expect(
      vitrineSuz(URUNLER, { kategori: TUMU, platform: TUMU }),
    ).toHaveLength(4);
  });

  it("seçenekler veriden gelir; sayılar seçili platforma göre", () => {
    expect(platformSecenekleri([...URUNLER, u(null, ["TV"])])).toEqual([
      TUMU,
      "Web",
      "Mobil",
      "Masaüstü",
      "Diğer",
      "TV",
    ]);
    expect(kategoriSecenekleri(URUNLER, "Web")).toEqual([
      { ad: TUMU, sayi: 2 },
      { ad: "Web", sayi: 2 },
      { ad: "Mobil", sayi: 0 },
      { ad: "Yapay zekâ", sayi: 0 },
      { ad: "Blockchain", sayi: 0 },
      { ad: "Araç/Kütüphane", sayi: 0 },
      { ad: "Diğer", sayi: 0 },
      { ad: KATEGORISIZ, sayi: 0 },
    ]);
    expect(
      kategoriSecenekleri([u("Oyun", ["Web"])], TUMU).map((k) => k.ad),
    ).toContain("Oyun");
  });
});

describe("döner halka", () => {
  it("öndeki sıra eksi adımda da sarar; uzaklık en kısa yoldan", () => {
    expect(onIndeks(-1, 5)).toBe(4);
    expect(onIndeks(7, 5)).toBe(2);
    expect(onIndeks(3, 0)).toBe(0);
    expect(onaUzaklik(4, 0, 5)).toBe(-1);
    expect(onaUzaklik(1, 4, 5)).toBe(2);
  });

  it("yarıçap en az 320 ve kart sayısıyla büyür", () => {
    expect(halkaYaricapi(1)).toBe(320);
    expect(halkaYaricapi(6)).toBe(320);
    expect(halkaYaricapi(20)).toBeGreaterThan(halkaYaricapi(12));
  });
});
