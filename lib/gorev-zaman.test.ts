import { describe, expect, it } from "vitest";

import {
  bitisTarihiCevir,
  gorevZamanAlanlari,
  ortalamaZamanTahmini,
  zamanTahminiDakika,
} from "./gorev-zaman";

// 10 Aralık 2026 01:00 İstanbul = 9 Aralık 2026 22:00 UTC
const ARALIK_10_0100 = Date.parse("2026-12-09T22:00:00Z");

describe("bitisTarihiCevir", () => {
  // Tamamlanma koşulu: 10 Aralık 01:00 önceki güne kaymıyor
  it("ClickUp'ta 10 Aralık 01:00 olan tarih 10 Aralık 01:00 kalır", () => {
    expect(bitisTarihiCevir(ARALIK_10_0100)).toBe("2026-12-10T01:00:00+03:00");
  });

  it("ClickUp'ın metin olarak gönderdiği milisaniyeyi de okur", () => {
    expect(bitisTarihiCevir(String(ARALIK_10_0100))).toBe(
      "2026-12-10T01:00:00+03:00",
    );
  });

  it("dönen değer aynı anı gösterir (veri kaybı yok)", () => {
    const sonuc = bitisTarihiCevir(ARALIK_10_0100);
    expect(Date.parse(sonuc!)).toBe(ARALIK_10_0100);
  });

  it("gece yarısına yakın saatlerde de günü korur", () => {
    // 10 Aralık 23:59 İstanbul = 10 Aralık 20:59 UTC
    expect(bitisTarihiCevir(Date.parse("2026-12-10T20:59:00Z"))).toBe(
      "2026-12-10T23:59:00+03:00",
    );
  });

  // Tamamlanma koşulu: girilmemişse boş
  it("bitiş tarihi girilmemişse null döner", () => {
    expect(bitisTarihiCevir(null)).toBeNull();
    expect(bitisTarihiCevir(undefined)).toBeNull();
    expect(bitisTarihiCevir("")).toBeNull();
  });

  it("geçersiz değer hata verir", () => {
    expect(() => bitisTarihiCevir("yarın")).toThrow(RangeError);
    expect(() => bitisTarihiCevir(-1)).toThrow(RangeError);
  });
});

describe("zamanTahminiDakika", () => {
  // Tamamlanma koşulu: 2 saat 30 dakika → 150
  it("2 saat 30 dakika 150 dakika olur", () => {
    expect(zamanTahminiDakika(2.5 * 60 * 60 * 1000)).toBe(150);
    expect(zamanTahminiDakika("9000000")).toBe(150);
  });

  it("dakikanın altındaki kesir en yakın dakikaya yuvarlanır", () => {
    expect(zamanTahminiDakika(90 * 1000)).toBe(2);
    expect(zamanTahminiDakika(29 * 1000)).toBe(0);
  });

  // Tamamlanma koşulu: girilmemişse boş, 0 yazılmıyor
  it("zaman tahmini girilmemişse null döner, 0 değil", () => {
    expect(zamanTahminiDakika(null)).toBeNull();
    expect(zamanTahminiDakika(undefined)).toBeNull();
  });
});

describe("gorevZamanAlanlari", () => {
  // Tamamlanma koşulu: girilmiş değerler aynı görünüyor
  it("girilmiş iki değeri tablo kolonlarına çevirir", () => {
    expect(
      gorevZamanAlanlari({
        due_date: String(ARALIK_10_0100),
        time_estimate: 9000000,
      }),
    ).toEqual({
      bitis_tarihi: "2026-12-10T01:00:00+03:00",
      zaman_tahmini_dk: 150,
    });
  });

  it("girilmemiş alanlar boş kalır", () => {
    expect(gorevZamanAlanlari({ due_date: null })).toEqual({
      bitis_tarihi: null,
      zaman_tahmini_dk: null,
    });
  });

  // Tamamlanma koşulu: değişen değer güncelleniyor (aynı girdi → yeni değer)
  it("ClickUp'ta değişen değer yeni sonucu verir", () => {
    const once = gorevZamanAlanlari({ time_estimate: 9000000 });
    const sonra = gorevZamanAlanlari({ time_estimate: 3600000 });
    expect(once.zaman_tahmini_dk).toBe(150);
    expect(sonra.zaman_tahmini_dk).toBe(60);
  });
});

describe("ortalamaZamanTahmini", () => {
  // Tamamlanma koşulu: tahmini boş olan görev hesaba girmiyor
  it("boş tahminleri hesaba katmaz, sıfır saymaz", () => {
    expect(ortalamaZamanTahmini([150, null, 90])).toBe(120);
  });

  it("hiç tahmin yoksa null döner", () => {
    expect(ortalamaZamanTahmini([null, null])).toBeNull();
    expect(ortalamaZamanTahmini([])).toBeNull();
  });

  it("0 dakika girilmiş tahmin hesaba girer", () => {
    expect(ortalamaZamanTahmini([0, 60])).toBe(30);
  });
});
