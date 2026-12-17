import { describe, expect, it } from "vitest";

import { cubukModeli, esikKonumu } from "./cubuk-grafik";

describe("cubukModeli (182)", () => {
  it("yığında ölçek en büyük satır toplamı, parçalar art arda", () => {
    const m = cubukModeli(
      [
        { ad: "A", degerler: [3, 1] },
        { ad: "B", degerler: [1, 1] },
      ],
      "yigin",
    );
    expect(m.ust).toBe(4);
    expect(m.satirlar[0].parcalar).toEqual([
      { seri: 0, deger: 3, genislik: 75, baslangic: 0 },
      { seri: 1, deger: 1, genislik: 25, baslangic: 75 },
    ]);
    expect(m.satirlar[1].parcalar.map((p) => p.genislik)).toEqual([25, 25]);
  });

  it("yan yana çubukta ölçek en büyük tek değer", () => {
    const m = cubukModeli([{ ad: "A", degerler: [4, 2] }], "yan-yana");
    expect(m.ust).toBe(4);
    expect(m.satirlar[0].parcalar.map((p) => p.genislik)).toEqual([100, 50]);
    expect(m.satirlar[0].parcalar.every((p) => p.baslangic === 0)).toBe(true);
  });

  it("verilen üst sınır kullanılır (oran için 100)", () => {
    const m = cubukModeli([{ ad: "A", degerler: [82] }], "yigin", 100);
    expect(m.satirlar[0].parcalar[0].genislik).toBe(82);
  });

  it("olmayan değer sıfır gösterilmez: çubuk yok, satır boş", () => {
    const m = cubukModeli(
      [
        { ad: "A", degerler: [null] },
        { ad: "B", degerler: [5] },
      ],
      "yigin",
    );
    expect(m.satirlar[0]).toEqual({ ad: "A", parcalar: [], bos: true });
    expect(m.veriYok).toBe(false);
  });

  it("hiç değer yoksa Veri yok", () => {
    expect(cubukModeli([], "yigin").veriYok).toBe(true);
    expect(
      cubukModeli([{ ad: "A", degerler: [null, null] }], "yigin").veriYok,
    ).toBe(true);
  });

  it("gerçek sıfır veri sayılır (Veri yok değil)", () => {
    const m = cubukModeli([{ ad: "A", degerler: [0] }], "yigin");
    expect(m.veriYok).toBe(false);
    expect(m.satirlar[0].parcalar[0].genislik).toBe(0);
  });
});

describe("esikKonumu", () => {
  it("eşiğin ölçekteki yeri; dışındaysa null", () => {
    expect(esikKonumu(80, 100)).toBe(80);
    expect(esikKonumu(120, 100)).toBeNull();
    expect(esikKonumu(80, 0)).toBeNull();
  });
});

describe("bütün değerler 0", () => {
  it("boş grafik yerine metin (hepsiSifir)", () => {
    const m = cubukModeli(
      [
        { ad: "A", degerler: [0, 0] },
        { ad: "B", degerler: [null, 0] },
      ],
      "yigin",
    );
    expect(m.veriYok).toBe(false);
    expect(m.hepsiSifir).toBe(true);
  });
  it("bir değer bile varsa grafik çizilir", () => {
    expect(
      cubukModeli([{ ad: "A", degerler: [0, 1] }], "yigin").hepsiSifir,
    ).toBe(false);
  });
});
