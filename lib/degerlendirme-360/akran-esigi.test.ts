import { describe, expect, it } from "vitest";

import {
  akranEsigiAltinda,
  akranlariSay,
  esigiUygula,
  type IliskiOzeti,
} from "./akran-esigi";

const iliski = (
  ratee: string,
  rater: string,
  tur = "teammate",
  donem = "d1",
): IliskiOzeti => ({
  period_id: donem,
  rater_id: rater,
  ratee_id: ratee,
  rater_type: tur,
});

describe("akran eşiği (T-3.3, 10 Aralık 01:26)", () => {
  const sayim = akranlariSay([
    iliski("ali", "a1"),
    iliski("ali", "a2"),
    iliski("ali", "a2"), // aynı akran iki kez sayılmaz
    iliski("ali", "m1", "mentor"),
    iliski("buse", "a1"),
    iliski("buse", "a2"),
    iliski("buse", "a3"),
  ]);

  it("farklı akranlar sayılır, akran olmayan değerlendirici sayılmaz", () => {
    expect(sayim.sayilar.get("d1:ali")).toBe(2);
    expect(sayim.sayilar.get("d1:buse")).toBe(3);
  });

  it("akran puanı boş ve akran sayısı 3'ün altında: eşik altında", () => {
    expect(akranEsigiAltinda("d1", "ali", sayim, null)).toBe(true);
    expect(akranEsigiAltinda("d1", "can", sayim, null)).toBe(true);
  });

  it("akran puanı doluysa 360'ın kararı ezilmez", () => {
    expect(akranEsigiAltinda("d1", "ali", sayim, 3.8)).toBe(false);
  });

  it("3 akranı olan ama puanı boş gelen kişi eşik altında sayılmaz", () => {
    expect(akranEsigiAltinda("d1", "buse", sayim, null)).toBe(false);
  });

  it("ilişki satırı olmayan dönemde 360'ın boş akran puanı esas", () => {
    expect(akranEsigiAltinda("d2", "ali", sayim, null)).toBe(true);
    expect(akranEsigiAltinda("d2", "ali", sayim, 4)).toBe(false);
  });

  it("eşik altında akran ve genel puan boş, diğerleri olduğu gibi", () => {
    const puanlar = { self_score: 4, teammate_score: 3, overall_score: 3.5 };
    expect(esigiUygula(puanlar, true)).toEqual({
      self_score: 4,
      teammate_score: null,
      overall_score: null,
    });
    expect(esigiUygula(puanlar, false)).toBe(puanlar);
  });
});
