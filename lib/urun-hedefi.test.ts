import { describe, expect, it } from "vitest";

import {
  HEDEF_GIRILMEDI,
  URUN_HEDEFI_UYARISI,
  donemKimligiSemasi,
  donemSec,
  gecerliUrunHedefi,
  hedefGecmisi,
  hedefMetni,
  urunHedefiDogrula,
  urunHedefiniDuzenleyebilir,
  type HedefSatiri,
} from "./urun-hedefi";

describe("urunHedefiDogrula", () => {
  it.each([
    ["1", 1],
    [" 12 ", 12],
    ["999999", 999_999],
  ])("%s kabul edilir", (girdi, deger) => {
    expect(urunHedefiDogrula(girdi)).toEqual({ basarili: true, deger });
  });

  it.each(["", "   ", "0", "-1", "-12", "2,5", "2.5", "1e2", "abc", "1000000"])(
    "%s reddedilir",
    (girdi) => {
      expect(urunHedefiDogrula(girdi)).toEqual({
        basarili: false,
        uyari: URUN_HEDEFI_UYARISI,
      });
    },
  );

  it("alan hiç gelmezse (null) reddedilir", () => {
    expect(urunHedefiDogrula(null)).toMatchObject({ basarili: false });
  });
});

describe("donemKimligiSemasi", () => {
  it("rakamlardan oluşan kimliği kabul eder", () => {
    expect(donemKimligiSemasi.parse("42")).toBe(42);
  });

  it.each(["", "0", "-1", "x", "1.5"])("%s reddedilir", (girdi) => {
    expect(donemKimligiSemasi.safeParse(girdi).success).toBe(false);
  });
});

describe("urunHedefiniDuzenleyebilir", () => {
  it("yalnızca Direktörlük", () => {
    expect(urunHedefiniDuzenleyebilir("direktor")).toBe(true);
    expect(urunHedefiniDuzenleyebilir(null)).toBe(false);
  });
});

const SATIRLAR: HedefSatiri[] = [
  { id: 3, value: 15, set_by: "b", set_at: "2026-12-12T10:00:00Z" },
  { id: 1, value: 10, set_by: "a", set_at: "2026-12-10T09:00:00Z" },
  { id: 2, value: 12, set_by: "b", set_at: "2026-12-11T09:00:00Z" },
];

describe("hedefGecmisi", () => {
  it("kim, ne zaman, eski ve yeni değer; en yeni başta", () => {
    expect(hedefGecmisi(SATIRLAR)).toEqual([
      { id: 3, kisiId: "b", zaman: "2026-12-12T10:00:00Z", eski: 12, yeni: 15 },
      { id: 2, kisiId: "b", zaman: "2026-12-11T09:00:00Z", eski: 10, yeni: 12 },
      {
        id: 1,
        kisiId: "a",
        zaman: "2026-12-10T09:00:00Z",
        eski: null,
        yeni: 10,
      },
    ]);
  });

  it("set_at eşitse id'ye göre sıralar", () => {
    const ayniAn = "2026-12-12T10:00:00Z";
    expect(
      hedefGecmisi([
        { id: 8, value: 9, set_by: "a", set_at: ayniAn },
        { id: 7, value: 5, set_by: "a", set_at: ayniAn },
      ]).map((d) => [d.eski, d.yeni]),
    ).toEqual([
      [5, 9],
      [null, 5],
    ]);
  });

  it("değeri bozuk satırı atlar", () => {
    expect(
      hedefGecmisi([
        { id: 1, value: 0, set_by: "a", set_at: "2026-12-10T09:00:00Z" },
        { id: 2, value: 4, set_by: "a", set_at: "2026-12-11T09:00:00Z" },
      ]),
    ).toEqual([
      {
        id: 2,
        kisiId: "a",
        zaman: "2026-12-11T09:00:00Z",
        eski: null,
        yeni: 4,
      },
    ]);
  });

  it("satır yoksa boş", () => {
    expect(hedefGecmisi([])).toEqual([]);
  });
});

describe("gecerliUrunHedefi ve hedefMetni", () => {
  it("geçerli hedef en son satır", () => {
    expect(gecerliUrunHedefi(SATIRLAR)).toBe(15);
    expect(hedefMetni(15)).toBe("15 ürün");
  });

  it("hedef girilmemişse null ve 'Hedef girilmedi'", () => {
    expect(gecerliUrunHedefi([])).toBeNull();
    expect(hedefMetni(null)).toBe(HEDEF_GIRILMEDI);
    expect(HEDEF_GIRILMEDI).toBe("Hedef girilmedi");
  });
});

describe("donemSec", () => {
  const donemler = [
    { id: 1, ad: "Güz", baslangic: "2026-09-01", bitis: "2026-11-18" },
    { id: 2, ad: "Kış", baslangic: "2026-11-19", bitis: "2026-12-18" },
  ];

  it("adresteki dönemi seçer", () => {
    expect(donemSec("1", donemler, "2026-12-12")?.id).toBe(1);
    expect(donemSec(["1", "2"], donemler, "2026-12-12")?.id).toBe(1);
  });

  it("dönem yoksa ya da bilinmiyorsa bugünkü dönem", () => {
    expect(donemSec(undefined, donemler, "2026-12-12")?.id).toBe(2);
    expect(donemSec("99", donemler, "2026-12-12")?.id).toBe(2);
  });

  it("hiç dönem yoksa null", () => {
    expect(donemSec(undefined, [], "2026-12-12")).toBeNull();
  });
});
