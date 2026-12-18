import { describe, expect, it } from "vitest";

import {
  formatGun,
  formatGunAraligi,
  formatKisaGun,
  formatSaat,
  formatTarih,
  formatTarihSaat,
} from "./tarih";

describe("formatTarih", () => {
  it("gün, Türkçe ay adı ve yılı yazar", () => {
    expect(formatTarih("2026-11-29T11:30:00Z")).toBe("29 Kasım 2026");
  });

  it("gece yarısından sonraki UTC saatini İstanbul'un ertesi gününe çevirir", () => {
    // UTC 28 Kasım 22:15 = İstanbul 29 Kasım 01:15
    expect(formatTarih("2026-11-28T22:15:00Z")).toBe("29 Kasım 2026");
  });

  it("İstanbul gece yarısından hemen önceki anı aynı günde tutar", () => {
    // UTC 28 Kasım 20:59 = İstanbul 28 Kasım 23:59
    expect(formatTarih("2026-11-28T20:59:00Z")).toBe("28 Kasım 2026");
  });

  it("Date ve milisaniye girdisini de kabul eder", () => {
    const an = new Date("2026-01-05T08:05:00Z");
    expect(formatTarih(an)).toBe("5 Ocak 2026");
    expect(formatTarih(an.getTime())).toBe("5 Ocak 2026");
  });

  it("geçersiz tarihte RangeError atar", () => {
    expect(() => formatTarih("tarih değil")).toThrow(RangeError);
  });
});

describe("formatTarihSaat", () => {
  it("İstanbul saatine göre gg.aa.yyyy ss:dd yazar", () => {
    expect(formatTarihSaat("2026-11-29T11:30:00Z")).toBe("29.11.2026 14:30");
  });

  it("gece yarısını 24 saatlik biçimde 00 olarak yazar ve günü ilerletir", () => {
    expect(formatTarihSaat("2026-11-29T21:30:00Z")).toBe("30.11.2026 00:30");
  });

  it("geçersiz tarihte RangeError atar", () => {
    expect(() => formatTarihSaat(Number.NaN)).toThrow(RangeError);
  });
});

describe("formatGun", () => {
  it("günü yalnızca sayıyla GG.AA.YYYY yazar, ay adı yok", () => {
    expect(formatGun("2026-12-07")).toBe("07.12.2026");
    expect(formatGun("2027-01-31")).toBe("31.01.2027");
  });

  it("geçersiz girdide hata verir", () => {
    expect(() => formatGun("7.12.2026")).toThrow(RangeError);
  });
});

describe("formatSaat", () => {
  it("İstanbul saatine göre 24 saatlik saat", () => {
    expect(formatSaat("2026-11-29T11:30:00Z")).toBe("14:30");
    expect(formatSaat("2026-11-29T21:05:00Z")).toBe("00:05");
  });

  it("geçersiz tarihte hata verir", () => {
    expect(() => formatSaat("bozuk")).toThrow(RangeError);
  });
});

describe("formatKisaGun", () => {
  it("gün ve kısa ay adı", () => {
    expect(formatKisaGun("2026-12-07")).toBe("7 Ara");
    expect(formatKisaGun("2026-10-05")).toBe("5 Eki");
  });

  it("geçersiz günde hata verir", () => {
    expect(() => formatKisaGun("7.12.2026")).toThrow(RangeError);
  });
});

describe("formatGunAraligi", () => {
  it("aynı ayda: '16–22 Kasım 2026'", () => {
    expect(formatGunAraligi("2026-11-16", "2026-11-22")).toBe(
      "16–22 Kasım 2026",
    );
  });

  it("ay değişirse: '30 Kasım–6 Aralık 2026'", () => {
    expect(formatGunAraligi("2026-11-30", "2026-12-06")).toBe(
      "30 Kasım–6 Aralık 2026",
    );
  });

  it("yıl değişirse iki yılı da yazar", () => {
    expect(formatGunAraligi("2026-12-28", "2027-01-03")).toBe(
      "28 Aralık 2026–3 Ocak 2027",
    );
  });

  it("geçersiz günde hata verir", () => {
    expect(() => formatGunAraligi("bozuk", "2026-11-22")).toThrow(RangeError);
  });
});
