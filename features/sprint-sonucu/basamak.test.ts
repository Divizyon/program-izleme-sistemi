import { describe, expect, it } from "vitest";

import { basamak } from "./SprintSonucuGorunumu";

describe("basamak (tasarımdaki renk eşikleri)", () => {
  it("≥95, 90–94, 80–89, <80, veri yok", () => {
    expect([95, 94, 90, 89, 80, 79, null].map(basamak)).toEqual([
      "cok_iyi",
      "iyi",
      "iyi",
      "orta",
      "orta",
      "esik_alti",
      "bos",
    ]);
  });
});
