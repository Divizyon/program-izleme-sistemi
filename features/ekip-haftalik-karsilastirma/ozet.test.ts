import { describe, expect, it } from "vitest";

import type { EkipSerisi } from "@/lib/ekip-haftalik-devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";

import {
  ekipSiralamasi,
  haftaOzeti,
  ozetCumlesi,
  programBoyuncaOran,
  sonBitenHafta,
} from "./ozet";

const nokta = (
  no: number,
  oran: number | null,
  payda = 10,
  devamEdiyor = false,
): HaftaNoktasi => ({
  no,
  baslangic: "2026-12-07",
  bitis: "2026-12-13",
  oran,
  payda: oran === null ? 0 : payda,
  devamEdiyor,
});

/** Son nokta devam eden hafta. */
const seri = (id: string, ad: string, ...oranlar: (number | null)[]) =>
  ({
    id,
    ad,
    noktalar: oranlar.map((o, i) =>
      nokta(i + 1, o, 10, i === oranlar.length - 1),
    ),
  }) satisfies EkipSerisi;

describe("son biten hafta", () => {
  it("devam eden haftadan önceki hafta; devam eden yoksa son hafta", () => {
    expect(sonBitenHafta([nokta(1, 50), nokta(2, 60, 10, true)])).toBe(0);
    expect(sonBitenHafta([nokta(1, 50), nokta(2, 60)])).toBe(1);
  });

  it("yalnızca devam eden hafta varsa ya da hafta yoksa null", () => {
    expect(sonBitenHafta([nokta(1, 50, 10, true)])).toBeNull();
    expect(sonBitenHafta([])).toBeNull();
  });
});

describe("program boyunca oran", () => {
  it("Katıldı toplamı / paydalar toplamı; verisiz hafta girmez", () => {
    // 10 paydada %50 (5 katıldı) + 30 paydada %100 (30 katıldı) → 35/40
    expect(
      programBoyuncaOran([nokta(1, 50, 10), nokta(2, null), nokta(3, 100, 30)]),
    ).toBeCloseTo(87.5);
  });

  it("hiç verisi yoksa null", () => {
    expect(programBoyuncaOran([nokta(1, null)])).toBeNull();
  });
});

describe("ekip sıralaması", () => {
  it("son biten haftaya göre yüksekten düşüğe; değişim önceki haftaya göre", () => {
    const { hafta, satirlar } = ekipSiralamasi([
      seri("1", "A", 50, 40, 99),
      seri("2", "B", 60, 90, 10),
      seri("3", "C", null, null, 50),
    ]);
    expect(hafta?.no).toBe(2);
    expect(satirlar.map((s) => [s.ekip.ad, s.buHafta])).toEqual([
      ["B", 90],
      ["A", 40],
      ["C", null],
    ]);
    expect(satirlar[0].degisim).toEqual({ puan: 30, yon: "artis" });
    expect(satirlar[1].degisim).toEqual({ puan: -10, yon: "dusus" });
    expect(satirlar[2].degisim).toBeNull();
    // Renk ve desen için ekibin özgün sırası korunur.
    expect(satirlar.map((s) => s.sira)).toEqual([1, 0, 2]);
  });
});

describe("hafta özeti", () => {
  it("en yüksek ve en düşük devam; eşitlikte bütün ekipler", () => {
    const ozet = haftaOzeti([
      seri("1", "A", 100, 0),
      seri("2", "B", 100, 0),
      seri("3", "C", 50, 0),
    ]);
    expect(ozet?.enYuksek).toEqual({ oran: 100, ekipler: ["A", "B"] });
    expect(ozet?.enDusuk).toEqual({ oran: 50, ekipler: ["C"] });
    expect(ozetCumlesi(ozet!)).toBe(
      "1. haftada %100,0 ile önde A ve B; %50,0 ile geride C.",
    );
  });

  it("bütün ekipler aynıysa tek cümle; veri yoksa özet yok", () => {
    const ayni = haftaOzeti([seri("1", "A", 75, 0), seri("2", "B", 75, 0)]);
    expect(ozetCumlesi(ayni!)).toBe("1. haftada bütün ekiplerin devamı %75,0.");
    expect(haftaOzeti([seri("1", "A", null, 50)])).toBeNull();
  });
});
