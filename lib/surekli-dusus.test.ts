import { describe, expect, it } from "vitest";

import type { HaftaAraligi } from "./degisim";
import { surekliDusus, tamamlanmisProgramHaftalari } from "./surekli-dusus";

const hafta = (baslangic: string, bitis: string): HaftaAraligi => ({
  baslangic,
  bitis,
});
const H1 = hafta("2026-11-16", "2026-11-22");
const H2 = hafta("2026-11-23", "2026-11-29");
const H3 = hafta("2026-11-30", "2026-12-06");
const H4 = hafta("2026-12-07", "2026-12-13");

function oranlar(o: Record<string, number | null>) {
  return (h: HaftaAraligi) => o[h.baslangic] ?? null;
}

describe("tamamlanmisProgramHaftalari", () => {
  it("içinde etkinlik olan ve bitmiş haftalar, eskiden yeniye", () => {
    expect(
      tamamlanmisProgramHaftalari(
        ["2026-12-01", "2026-11-19", "2026-11-20", "2026-12-09"],
        "2026-12-10",
      ),
    ).toEqual([H1, H3]);
  });

  it("oturum planlanmamış hafta atlanır; devam eden hafta girmez", () => {
    // 23–29 Kasım'da etkinlik yok; 7–13 Aralık devam ediyor.
    const h = tamamlanmisProgramHaftalari(
      ["2026-11-19", "2026-12-02", "2026-12-08"],
      "2026-12-08",
    );
    expect(h.map((x) => x.baslangic)).toEqual(["2026-11-16", "2026-11-30"]);
  });
});

describe("surekliDusus", () => {
  it("H1 > H2 > H3 ise etiket; son üç haftanın oranları döner", () => {
    const s = surekliDusus(
      [H1, H2, H3],
      oranlar({ [H1.baslangic]: 90, [H2.baslangic]: 75, [H3.baslangic]: 60 }),
    );
    expect(s).toEqual({ haftalar: [H1, H2, H3], oranlar: [90, 75, 60] });
  });

  it("H4 ≥ H3 olunca etiket kalkar (pencere kayar)", () => {
    const o = {
      [H1.baslangic]: 90,
      [H2.baslangic]: 75,
      [H3.baslangic]: 60,
      [H4.baslangic]: 60,
    };
    expect(surekliDusus([H1, H2, H3], oranlar(o))).not.toBeNull();
    expect(surekliDusus([H1, H2, H3, H4], oranlar(o))).toBeNull();
    expect(
      surekliDusus([H1, H2, H3, H4], oranlar({ ...o, [H4.baslangic]: 70 })),
    ).toBeNull();
  });

  it("H4 < H3 ise etiket sürer, yeni pencereyle (H2 > H3 > H4)", () => {
    const s = surekliDusus(
      [H1, H2, H3, H4],
      oranlar({
        [H1.baslangic]: 50,
        [H2.baslangic]: 80,
        [H3.baslangic]: 70,
        [H4.baslangic]: 65,
      }),
    );
    expect(s?.oranlar).toEqual([80, 70, 65]);
  });

  it("eşitlik düşüş sayılmaz; tek düşüş yetmez", () => {
    const o = (a: number, b: number, c: number) =>
      oranlar({ [H1.baslangic]: a, [H2.baslangic]: b, [H3.baslangic]: c });
    expect(surekliDusus([H1, H2, H3], o(80, 80, 70))).toBeNull();
    expect(surekliDusus([H1, H2, H3], o(80, 70, 70))).toBeNull();
    expect(surekliDusus([H1, H2, H3], o(70, 80, 60))).toBeNull();
  });

  it("karşılaştırma ekrandaki yuvarlanmış oranlarla (T-31.0)", () => {
    // 70,04 ve 70,01 ekranda ikisi de %70,0: düşüş değil.
    expect(
      surekliDusus(
        [H1, H2, H3],
        oranlar({
          [H1.baslangic]: 80,
          [H2.baslangic]: 70.04,
          [H3.baslangic]: 70.01,
        }),
      ),
    ).toBeNull();
  });

  it("üçten az program haftası ya da oranı olmayan hafta varsa etiket yok", () => {
    expect(surekliDusus([H2, H3], oranlar({}))).toBeNull();
    expect(
      surekliDusus(
        [H1, H2, H3],
        oranlar({
          [H1.baslangic]: 90,
          [H2.baslangic]: null,
          [H3.baslangic]: 60,
        }),
      ),
    ).toBeNull();
  });

  it("takvimde ardışık olmayan program haftaları da karşılaştırılır", () => {
    const s = surekliDusus(
      [H1, H3, H4],
      oranlar({ [H1.baslangic]: 90, [H3.baslangic]: 80, [H4.baslangic]: 70 }),
    );
    expect(s?.haftalar).toEqual([H1, H3, H4]);
  });
});
