import { describe, expect, it } from "vitest";

import { ekipKisaltmasi, sprintKalanMetni } from "./metinler";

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
