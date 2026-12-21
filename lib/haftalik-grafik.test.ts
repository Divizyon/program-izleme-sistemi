import { describe, expect, it } from "vitest";

import type { HaftaNoktasi } from "./haftalik-devam";
import {
  aralikMetni,
  cizimHesapla,
  GRAFIK,
  ipucuMetni,
} from "./haftalik-grafik";

const nokta = (no: number, oran: number | null): HaftaNoktasi => ({
  no,
  baslangic: "2026-12-07",
  bitis: "2026-12-13",
  oran,
  payda: oran === null ? 0 : 10,
  devamEdiyor: false,
});

describe("grafik çizimi (T-30.1)", () => {
  it("Y ekseni %0–100: %0 altta, %100 üstte", () => {
    const { yKonumu } = cizimHesapla([nokta(1, 50)]);
    expect(yKonumu(100)).toBe(GRAFIK.ust);
    expect(yKonumu(0)).toBe(GRAFIK.yukseklik - GRAFIK.alt);
  });

  it("her hafta bir x konumu; verisiz hafta nokta almıyor ve çizgi orada kesiliyor", () => {
    const { noktalar, parcalar } = cizimHesapla([
      nokta(1, 80),
      nokta(2, 70),
      nokta(3, null),
      nokta(4, 60),
      nokta(5, 65),
    ]);
    expect(noktalar).toHaveLength(5);
    expect(noktalar[2].y).toBeNull();
    expect(parcalar).toHaveLength(2);
  });

  it("verisiz hafta %0 gibi çizilmiyor", () => {
    const { noktalar, yKonumu } = cizimHesapla([nokta(1, null), nokta(2, 0)]);
    expect(noktalar[0].y).toBeNull();
    expect(noktalar[1].y).toBe(yKonumu(0));
  });

  it("üzerine gelince hafta, tarih aralığı ve kesin oran", () => {
    expect(ipucuMetni({ ...nokta(2, (7 / 9) * 100) })).toBe(
      "2. hafta · 7–13 Aralık 2026 · %77,8",
    );
    expect(ipucuMetni({ ...nokta(3, 50), devamEdiyor: true })).toBe(
      "3. hafta · 7–13 Aralık 2026 · %50,0 (hafta devam ediyor)",
    );
    expect(aralikMetni("2026-11-30", "2026-12-06")).toBe(
      "30 Kasım–6 Aralık 2026",
    );
    expect(aralikMetni("2026-12-28", "2027-01-03")).toBe(
      "28 Aralık 2026–3 Ocak 2027",
    );
  });
});
