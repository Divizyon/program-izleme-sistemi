import { describe, expect, it } from "vitest";

import { basamak, ornekliSquadlar } from "./SprintSonucuGorunumu";

const sq = (id: number, sonradan: number, acik: number) => ({
  id,
  ad: `Ekip ${id}`,
  toplam: 10,
  plan: [],
  tamamlanan: [],
  tamamlananToplam: 10 - acik,
  sprintSonu: 10 - acik - sonradan,
  sonradan,
  acik,
  haftaSayisi: 4,
});

describe("ornekliSquadlar (örnek sonradan tamamlanan)", () => {
  it("hiç sonradan yokken açık işi olan her squad'a 1 sonradan; toplam tutar", () => {
    const o = ornekliSquadlar([sq(1, 0, 3), sq(2, 0, 1), sq(3, 0, 0)]);
    expect(o.map((s) => [s.sonradan, s.acik, s.tamamlananToplam])).toEqual([
      [1, 2, 8],
      [1, 0, 10],
      [0, 0, 10],
    ]);
    for (const s of o) {
      expect(s.sprintSonu + s.sonradan + s.acik).toBe(s.toplam);
    }
  });

  it("gerçek sonradan varsa değişmez", () => {
    const g = [sq(1, 2, 3), sq(2, 0, 1)];
    expect(ornekliSquadlar(g)).toBe(g);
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
