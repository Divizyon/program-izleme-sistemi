import { describe, expect, it } from "vitest";

import {
  ekipTalepOzeti,
  ilkYanitSuresi,
  sureMetni,
  type Talep,
} from "./talep-ozeti";

// Test verisi: Türkiye saati (UTC+3). Sprint 1–14 Aralık 2026.
const SPRINT = { baslangic: "2026-12-01", bitis: "2026-12-14" };
const EKIPLER = [
  { id: 1, uygulama: "a", ad: "Atlas" },
  { id: 2, uygulama: "b", ad: "Boğaz" },
  { id: 3, uygulama: "c", ad: "Ceylan" },
];
const an = (s: string) => `${s}+03:00`;
const talep = (ek: Partial<Talep> = {}): Talep => ({
  ekipId: 1,
  acilma: an("2026-12-03T10:00:00"),
  ilkYanit: null,
  durum: "open",
  ...ek,
});

describe("ekipTalepOzeti", () => {
  it("sayılar ve ortalama elle hesapla aynı", () => {
    const ozet = ekipTalepOzeti(
      [
        // Atlas: 1 sa ve 3 sa'te yanıtlanan iki talep, bir bekleyen.
        talep({ ilkYanit: an("2026-12-03T11:00:00"), durum: "answered" }),
        talep({ ilkYanit: an("2026-12-03T13:00:00"), durum: "closed" }),
        talep(),
        // Boğaz: yalnızca bekleyen.
        talep({ ekipId: 2 }),
      ],
      EKIPLER,
      SPRINT,
    );
    expect(ozet).toEqual([
      {
        ekipId: 1,
        ekipAdi: "Atlas",
        toplam: 3,
        yanitlanan: 2,
        bekleyen: 1,
        // (1 sa + 3 sa) / 2 = 2 sa; bekleyen ortalamaya girmez.
        ortalamaYanitMs: 2 * 3_600_000,
      },
      {
        ekipId: 2,
        ekipAdi: "Boğaz",
        toplam: 1,
        yanitlanan: 0,
        bekleyen: 1,
        ortalamaYanitMs: null,
      },
      // Talebi olmayan aktif ekip 0 ile görünür.
      {
        ekipId: 3,
        ekipAdi: "Ceylan",
        toplam: 0,
        yanitlanan: 0,
        bekleyen: 0,
        ortalamaYanitMs: null,
      },
    ]);
  });

  it("geri alınan (cancelled) talep hiçbir sayıya girmez", () => {
    const [atlas] = ekipTalepOzeti(
      [
        talep({ durum: "cancelled" }),
        talep({ durum: "cancelled", ilkYanit: an("2026-12-03T10:30:00") }),
      ],
      EKIPLER,
      SPRINT,
    );
    expect(atlas).toMatchObject({ toplam: 0, yanitlanan: 0, bekleyen: 0 });
    expect(atlas.ortalamaYanitMs).toBeNull();
  });

  it("Üstlendi ama yanıtsız talep bekleyen sayılır; yanıtlı ama açık talep yanıtlandı", () => {
    const [atlas] = ekipTalepOzeti(
      [
        talep({ durum: "claimed" }),
        talep({ durum: "open", ilkYanit: an("2026-12-03T10:30:00") }),
      ],
      EKIPLER,
      SPRINT,
    );
    expect(atlas).toMatchObject({ toplam: 2, yanitlanan: 1, bekleyen: 1 });
  });

  it("ekibi boş (mentor) talep ekip tablosuna girmez", () => {
    const ozet = ekipTalepOzeti([talep({ ekipId: null })], EKIPLER, SPRINT);
    expect(ozet.every((e) => e.toplam === 0)).toBe(true);
  });

  it("sprint dışında açılan talep sayılmaz; gün Türkiye saatine göre", () => {
    const ozet = ekipTalepOzeti(
      [
        // 30 Kasım 23:30 TR: sprint dışı.
        talep({ acilma: an("2026-11-30T23:30:00") }),
        // 14 Aralık 23:30 TR (UTC'de 14 Aralık 20:30): sprintte.
        talep({ acilma: an("2026-12-14T23:30:00") }),
        // 15 Aralık 00:10 TR (UTC'de hâlâ 14 Aralık): sprint dışı.
        talep({ acilma: an("2026-12-15T00:10:00") }),
      ],
      EKIPLER,
      SPRINT,
    );
    expect(ozet[0].toplam).toBe(1);
  });
});

describe("ilkYanitSuresi", () => {
  it("açılış → ilk yanıt; yanıt yoksa null", () => {
    expect(
      ilkYanitSuresi({
        acilma: an("2026-12-03T10:00:00"),
        ilkYanit: an("2026-12-03T10:45:00"),
      }),
    ).toBe(45 * 60_000);
    expect(
      ilkYanitSuresi({ acilma: an("2026-12-03T10:00:00"), ilkYanit: null }),
    ).toBeNull();
  });
});

describe("sureMetni", () => {
  it("dakika, saat ve gün olarak yazar", () => {
    expect(sureMetni(30_000)).toBe("1 dk'dan az");
    expect(sureMetni(45 * 60_000)).toBe("45 dk");
    expect(sureMetni(2 * 3_600_000)).toBe("2 sa");
    expect(sureMetni(3 * 3_600_000 + 20 * 60_000)).toBe("3 sa 20 dk");
    expect(sureMetni(2 * 86_400_000 + 3 * 3_600_000)).toBe("2 g 3 sa");
  });
});
