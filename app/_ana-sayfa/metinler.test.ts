import { describe, expect, it } from "vitest";

import { ekipKisaltmasi, sprintGecenPayi, sprintKalanMetni } from "./metinler";

const SPRINT = { baslangic: "2026-12-07", bitis: "2026-12-20" };

describe("sprintKalanMetni", () => {
  it("bitiş günü: bugün bitiyor", () => {
    expect(sprintKalanMetni(SPRINT, "2026-12-20")).toBe("bugün bitiyor");
  });

  it("sprint içinde kalan gün sayısı", () => {
    expect(sprintKalanMetni(SPRINT, "2026-12-14")).toBe("6 gün kaldı");
    expect(sprintKalanMetni(SPRINT, "2026-12-07")).toBe("13 gün kaldı");
  });

  it("sprint dışında: başlamadı / bitti", () => {
    expect(sprintKalanMetni(SPRINT, "2026-12-06")).toBe("başlamadı");
    expect(sprintKalanMetni(SPRINT, "2026-12-21")).toBe("bitti");
  });
});

describe("sprintGecenPayi", () => {
  it("başlamadan 0, bitiş gününden sonra 1", () => {
    expect(sprintGecenPayi(SPRINT, "2026-12-06")).toBe(0);
    expect(sprintGecenPayi(SPRINT, "2026-12-20")).toBe(1);
    expect(sprintGecenPayi(SPRINT, "2026-12-25")).toBe(1);
  });

  it("aradaki gün geçen süre / toplam süre", () => {
    expect(sprintGecenPayi(SPRINT, "2026-12-07")).toBe(0);
    expect(sprintGecenPayi(SPRINT, "2026-12-14")).toBeCloseTo(7 / 13);
  });
});

describe("ekipKisaltmasi", () => {
  it("çok kelimede baş harfler, Türkçe büyük harf", () => {
    expect(ekipKisaltmasi("Program İzleme")).toBe("Pİ");
    expect(ekipKisaltmasi("divizyon günlüğü")).toBe("DG");
    expect(ekipKisaltmasi("360 Değerlendirme")).toBe("360");
  });

  it("tek kelimede ilk üç harf", () => {
    expect(ekipKisaltmasi("Marketplace")).toBe("MAR");
  });
});
