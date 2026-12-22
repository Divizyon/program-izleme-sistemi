import { describe, expect, it } from "vitest";

import { programUrunSayilari } from "./gelisim-programi";

describe("programUrunSayilari", () => {
  it("ürünleri kategorisinin birimine göre sayar; birimi bilinmeyen dışarıda kalmaz", () => {
    const birim = new Map([
      ["1", "yazilim"],
      ["2", "yazilim"],
      ["3", "animasyon"],
      ["4", "yeni_medya"],
      ["5", "baska"],
      ["9", "yazilim"], // sayılmayan ürün
    ]);
    expect(programUrunSayilari(["1", "2", "3", "4", "5", "6"], birim)).toEqual({
      toplam: 6,
      programlar: { yazilim: 2, animasyon: 1, yeni_medya: 1 },
      belirsiz: 2,
    });
  });

  it("ürün yoksa hepsi 0", () => {
    expect(programUrunSayilari([], new Map())).toEqual({
      toplam: 0,
      programlar: { yazilim: 0, animasyon: 0, yeni_medya: 0 },
      belirsiz: 0,
    });
  });
});
