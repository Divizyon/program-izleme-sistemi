import { describe, expect, it } from "vitest";

import { formatGecikme, gecikme } from "./gecikme";

// Bugün: 10 Aralık 2026, İstanbul saatiyle 14:00
const SIMDI = "2026-12-10T11:00:00Z";

describe("gecikme", () => {
  // Task'taki tamamlanma koşulları
  it("hedef tarihi dün olan açık kart 1 gün gecikmiş görünür", () => {
    const sonuc = gecikme(
      { durum: "in progress", hedefTarih: "2026-12-09" },
      SIMDI,
    );
    expect(sonuc).toEqual({ durum: "gecikmis", gun: 1 });
    expect(formatGecikme(sonuc)).toBe("1 gün gecikmiş");
  });

  it("hedef tarihi bugün olan kart gecikmemiş görünür", () => {
    expect(
      gecikme({ durum: "in progress", hedefTarih: "2026-12-10" }, SIMDI),
    ).toEqual({
      durum: "gecikmemis",
    });
  });

  it("hedef tarihinden önce kapanmış kart gecikmemiş görünür", () => {
    expect(
      gecikme({ durum: "CLOSED", hedefTarih: "2026-12-09" }, SIMDI),
    ).toEqual({
      durum: "gecikmemis",
    });
  });

  it("gecikme süresi gün farkıdır", () => {
    expect(gecikme({ durum: "open", hedefTarih: "2026-12-01" }, SIMDI)).toEqual(
      {
        durum: "gecikmis",
        gun: 9,
      },
    );
  });

  it("hedef tarihi ileride olan kart gecikmemiştir", () => {
    expect(
      gecikme({ durum: "open", hedefTarih: "2026-12-20" }, SIMDI).durum,
    ).toBe("gecikmemis");
  });

  it("CLOSED dışındaki her durum açık sayılır (blocked dahil)", () => {
    for (const durum of ["open", "in review", "blocked", "accepted"]) {
      expect(gecikme({ durum, hedefTarih: "2026-12-09" }, SIMDI).durum).toBe(
        "gecikmis",
      );
    }
  });

  it("durum büyük/küçük harf fark etmez", () => {
    expect(
      gecikme({ durum: " Closed ", hedefTarih: "2026-12-01" }, SIMDI).durum,
    ).toBe("gecikmemis");
  });

  it("hedef tarihi olmayan açık kart için tarih_yok döner", () => {
    const sonuc = gecikme({ durum: "open", hedefTarih: null }, SIMDI);
    expect(sonuc).toEqual({ durum: "tarih_yok" });
    expect(formatGecikme(sonuc)).toBeNull();
  });
});

describe("İstanbul takvimi", () => {
  it("UTC'de hâlâ dün olan gece yarısı sonrası İstanbul'da bugündür", () => {
    // 10 Aralık 00:30 İstanbul = 9 Aralık 21:30 UTC
    const geceYarisi = "2026-12-09T21:30:00Z";
    expect(
      gecikme({ durum: "open", hedefTarih: "2026-12-09" }, geceYarisi),
    ).toEqual({
      durum: "gecikmis",
      gun: 1,
    });
  });

  it("ClickUp'ın milisaniye hedef tarihi İstanbul gününe çevrilir", () => {
    // 9 Aralık 2026 23:59 İstanbul = 9 Aralık 20:59 UTC
    const hedef = Date.parse("2026-12-09T20:59:00Z");
    expect(gecikme({ durum: "open", hedefTarih: hedef }, SIMDI)).toEqual({
      durum: "gecikmis",
      gun: 1,
    });
  });

  it("geçersiz tarih hata verir", () => {
    expect(() =>
      gecikme({ durum: "open", hedefTarih: "yarın" }, SIMDI),
    ).toThrow(RangeError);
  });
});
