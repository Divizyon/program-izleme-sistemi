import { describe, expect, it } from "vitest";

import {
  KISMI_ILK_AY,
  aySonuKayitAni,
  aySonuSatirlari,
  ayinSonGunuMu,
  kayitAnininAyi,
  kayitAyi,
} from "./ay-sonu-kaydi";

describe("ayinSonGunuMu", () => {
  it("Türkiye saatine göre ayın son günü", () => {
    // 31 Aralık 2026 20:00 UTC = 23:00 TR
    expect(ayinSonGunuMu(new Date("2026-12-31T20:00:00Z"))).toBe(true);
    expect(ayinSonGunuMu(new Date("2026-12-30T20:00:00Z"))).toBe(false);
  });

  it("UTC'de son gün olsa da TR'de ertesi ayın ilk günüyse değil", () => {
    // 30 Kasım 22:00 UTC = 1 Aralık 01:00 TR
    expect(ayinSonGunuMu(new Date("2026-11-30T22:00:00Z"))).toBe(false);
    // 30 Kasım 20:30 UTC = 30 Kasım 23:30 TR
    expect(ayinSonGunuMu(new Date("2026-11-30T20:30:00Z"))).toBe(true);
  });

  it("Şubat: artık yıl ve normal yıl", () => {
    expect(ayinSonGunuMu(new Date("2027-02-28T20:00:00Z"))).toBe(true);
    expect(ayinSonGunuMu(new Date("2028-02-28T20:00:00Z"))).toBe(false);
    expect(ayinSonGunuMu(new Date("2028-02-29T20:00:00Z"))).toBe(true);
  });
});

describe("aySonuKayitAni", () => {
  it("son gün 23:00–23:59 (TR) arasında doğru", () => {
    expect(aySonuKayitAni(new Date("2026-12-31T20:00:00Z"))).toBe(true);
    expect(aySonuKayitAni(new Date("2026-12-31T20:59:59Z"))).toBe(true);
  });

  it("son gün ama başka saatte yanlış", () => {
    expect(aySonuKayitAni(new Date("2026-12-31T19:59:59Z"))).toBe(false);
    expect(aySonuKayitAni(new Date("2026-12-31T09:00:00Z"))).toBe(false);
  });

  it("23:00 ama son gün değilse yanlış", () => {
    expect(aySonuKayitAni(new Date("2026-12-30T20:00:00Z"))).toBe(false);
  });
});

describe("kayitAyi", () => {
  it("ayın ilk günü", () => {
    expect(kayitAyi("2026-11")).toBe("2026-11-01");
    expect(kayitAyi(KISMI_ILK_AY)).toBe("2026-11-01");
  });

  it("geçersiz ay hata verir", () => {
    expect(() => kayitAyi("2026-13")).toThrow();
    expect(() => kayitAyi("2026-1")).toThrow();
  });
});

describe("kayitAnininAyi", () => {
  it("kayıt anındaki TR takvim ayı", () => {
    expect(kayitAnininAyi(new Date("2026-12-31T20:00:00Z"))).toBe("2026-12");
  });
});

describe("aySonuSatirlari", () => {
  it("her metrik için bir satır", () => {
    expect(
      aySonuSatirlari(
        "2026-12",
        [
          { anahtar: "katilim_orani", deger: 66 },
          { anahtar: "urun_sayisi", deger: 0 },
        ],
        false,
      ),
    ).toEqual([
      {
        month: "2026-12-01",
        metric_key: "katilim_orani",
        value: 66,
        is_partial: false,
      },
      {
        month: "2026-12-01",
        metric_key: "urun_sayisi",
        value: 0,
        is_partial: false,
      },
    ]);
  });

  it("kaynağı okunamayan metriğin satırı yazılmaz", () => {
    expect(
      aySonuSatirlari(
        "2026-12",
        [
          { anahtar: "katilim_orani", deger: null },
          { anahtar: "urun_sayisi", deger: 4 },
          { anahtar: "bozuk", deger: Number.NaN },
        ],
        false,
      ).map((s) => s.metric_key),
    ).toEqual(["urun_sayisi"]);
  });

  it("Kasım kısmi işaretlenir", () => {
    const [satir] = aySonuSatirlari(
      KISMI_ILK_AY,
      [{ anahtar: "katilim_orani", deger: 60 }],
      true,
    );
    expect(satir).toEqual({
      month: "2026-11-01",
      metric_key: "katilim_orani",
      value: 60,
      is_partial: true,
    });
  });

  it("aynı anahtar iki kez gelirse hata verir", () => {
    expect(() =>
      aySonuSatirlari(
        "2026-12",
        [
          { anahtar: "a", deger: 1 },
          { anahtar: "a", deger: null },
        ],
        false,
      ),
    ).toThrow("Tekrarlanan metrik: a");
  });
});
