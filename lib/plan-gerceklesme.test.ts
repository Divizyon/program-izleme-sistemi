import { describe, expect, it } from "vitest";

import {
  planGerceklesmesi,
  projeyeGorePlanGerceklesmesi,
  SAYI_TURLERI,
} from "./plan-gerceklesme";
import { planKaydiAl, type PlanGoreviGirdisi } from "./sprint-baslangic-plani";
import type { EpicGuncelDurumu } from "./teslim-etiketi";

function us(
  id: string,
  bitisTarihi: string | null,
  ekip: string | null = "izleme",
): PlanGoreviGirdisi {
  return {
    id,
    ad: `US ${id}`,
    ustGorevId: null,
    ekip,
    bitisTarihi,
    aktif: true,
  };
}

function plan(gorevler: PlanGoreviGirdisi[]) {
  return planKaydiAl({
    sprintId: 6,
    kayitZamani: "2026-12-07T06:00:00.000Z",
    gorevler,
  });
}

const kapali = (kapanisZamani: string | null): EpicGuncelDurumu => ({
  durum: "CLOSED",
  kapanisZamani,
});
const acik: EpicGuncelDurumu = { durum: "in progress", kapanisZamani: null };

const BUGUN = "2026-12-10";
const kimlikler = (kartlar: readonly { id: string }[]) =>
  kartlar.map((k) => k.id);

// Örnek (belgede de var): bugün 10 Aralık. Plan: U-1 (8 Ara, kapalı),
// U-2 (9 Ara, açık), U-3 (10 Ara, kapalı), U-4 (14 Ara, erken kapandı),
// U-5 (tarihsiz), U-6 (10 Ara, ClickUp'ta silinmiş: izleme.tasks'ta yok).
const ORNEK = plan([
  us("U-1", "2026-12-08"),
  us("U-2", "2026-12-09"),
  us("U-3", "2026-12-10"),
  us("U-4", "2026-12-14"),
  us("U-5", null),
  us("U-6", "2026-12-10"),
]);
const DURUMLAR = new Map<string, EpicGuncelDurumu>([
  ["U-1", kapali("2026-12-08T10:00:00.000Z")],
  ["U-2", acik],
  ["U-3", kapali("2026-12-10T07:00:00.000Z")],
  ["U-4", kapali("2026-12-09T12:00:00.000Z")],
  ["U-5", acik],
]);

describe("planGerceklesmesi (AC-40.1, AC-40.2)", () => {
  const sonuc = planGerceklesmesi(ORNEK.epicler, DURUMLAR, BUGUN);

  it("dört sayı: başlangıçtaki toplam, bugüne kadar planlanan, tamamlanan, açık", () => {
    expect(kimlikler(sonuc.baslangic)).toEqual([
      "U-1",
      "U-2",
      "U-3",
      "U-6",
      "U-4",
      "U-5",
    ]);
    expect(kimlikler(sonuc.planlanan)).toEqual(["U-1", "U-2", "U-3", "U-6"]);
    expect(kimlikler(sonuc.tamamlanan)).toEqual(["U-1", "U-3"]);
    expect(kimlikler(sonuc.acik)).toEqual(["U-2", "U-6"]);
  });

  it("Tamamlanan + Açık = Bugüne kadar planlanan", () => {
    expect(sonuc.tamamlanan.length + sonuc.acik.length).toBe(
      sonuc.planlanan.length,
    );
    expect(
      [...kimlikler(sonuc.tamamlanan), ...kimlikler(sonuc.acik)].sort(),
    ).toEqual(kimlikler(sonuc.planlanan).sort());
  });

  it("hedef günü gelmemiş kart erken kapansa da planlanana girmiyor; tarihsiz kart yalnızca toplamda", () => {
    expect(kimlikler(sonuc.planlanan)).not.toContain("U-4");
    expect(kimlikler(sonuc.planlanan)).not.toContain("U-5");
    expect(kimlikler(sonuc.baslangic)).toEqual(
      expect.arrayContaining(["U-4", "U-5"]),
    );
  });

  it("ClickUp'ta bulunamayan kart kapalı sayılmıyor, açık", () => {
    expect(kimlikler(sonuc.acik)).toContain("U-6");
  });

  it("seçilen günden sonra kapanan kart o gün için açık (T-40.2 aynı kuralı kullanır)", () => {
    const dun = planGerceklesmesi(ORNEK.epicler, DURUMLAR, "2026-12-09");
    expect(kimlikler(dun.planlanan)).toEqual(["U-1", "U-2"]);
    expect(kimlikler(dun.tamamlanan)).toEqual(["U-1"]);
    expect(kimlikler(dun.acik)).toEqual(["U-2"]);
  });

  it("her kart bir kez sayılıyor", () => {
    const tekrarli = [...ORNEK.epicler, ORNEK.epicler[0]];
    const tekrar = planGerceklesmesi(tekrarli, DURUMLAR, BUGUN);
    expect(tekrar.baslangic).toHaveLength(6);
    expect(tekrar.tamamlanan).toHaveLength(2);
  });

  it("boş planda dört sayı da 0", () => {
    const bos = planGerceklesmesi([], DURUMLAR, BUGUN);
    for (const tur of SAYI_TURLERI) expect(bos[tur]).toEqual([]);
  });
});

describe("projeyeGorePlanGerceklesmesi", () => {
  it("her proje (ekip) bir satır; ekibi eşleşmemiş kartlar sonda ayrı satır", () => {
    const satirlar = projeyeGorePlanGerceklesmesi(
      plan([
        us("M-1", "2026-12-09", "marketplace"),
        us("G-1", "2026-12-08", "gunluk"),
        us("G-2", "2026-12-12", "gunluk"),
        us("X-1", "2026-12-09", null),
      ]),
      new Map([["G-1", kapali("2026-12-08T09:00:00.000Z")]]),
      BUGUN,
    );
    expect(
      satirlar.map((s) => [
        s.ekip,
        ...SAYI_TURLERI.map((tur) => s.kartlar[tur].length),
      ]),
    ).toEqual([
      ["gunluk", 2, 1, 1, 0],
      ["marketplace", 1, 1, 0, 1],
      [null, 1, 1, 0, 1],
    ]);
  });

  it("satırların toplamı planın tamamıyla aynı; kart iki projede sayılmıyor", () => {
    const satirlar = projeyeGorePlanGerceklesmesi(ORNEK, DURUMLAR, BUGUN);
    const toplam = planGerceklesmesi(ORNEK.epicler, DURUMLAR, BUGUN);
    for (const tur of SAYI_TURLERI) {
      expect(satirlar.reduce((t, s) => t + s.kartlar[tur].length, 0)).toBe(
        toplam[tur].length,
      );
    }
  });
});
