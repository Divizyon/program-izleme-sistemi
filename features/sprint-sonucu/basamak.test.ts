import { describe, expect, it } from "vitest";

import { basamak, ornekSonradan } from "./SprintSonucuGorunumu";

describe("ornekSonradan (halkadaki örnek dilim)", () => {
  it("yalnız sonradan tamamlanan yokken ve iş varken çizilir", () => {
    expect(ornekSonradan(0, 24)).toBe(3);
    expect(ornekSonradan(0, 2)).toBe(1);
    expect(ornekSonradan(2, 24)).toBe(0);
    expect(ornekSonradan(0, 0)).toBe(0);
  });
});

describe("basamak (tasarımdaki durum eşikleri)", () => {
  it("İyi ≥90, Takipte 80–89, Eşik altı <80, veri yok", () => {
    expect([100, 90, 89, 80, 79, 0, null].map(basamak)).toEqual([
      "iyi",
      "iyi",
      "takipte",
      "takipte",
      "esik_alti",
      "esik_alti",
      "bos",
    ]);
  });
});
