import { describe, expect, it } from "vitest";

import { basamak } from "./SprintSonucuGorunumu";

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
