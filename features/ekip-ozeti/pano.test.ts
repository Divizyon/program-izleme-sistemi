import { describe, expect, it } from "vitest";

import type { EtkinlikKaydi, KayitDurumu } from "@/lib/devam";

import { ekipPanosu, type PanoGirdisi } from "./pano";

// Haftalar: 23–29 Kasım (E1, E2), 30 Kasım–6 Aralık (E3, E4), 14–20 Aralık
// (E5, E6); 7–13 Aralık'ta etkinlik yok. E7 gelecekte. Tek numaralar program günü.
const gunler = [
  "2026-11-24",
  "2026-11-26",
  "2026-12-01",
  "2026-12-03",
  "2026-12-15",
  "2026-12-17",
  "2026-12-29",
];
const k = (id: string, durumlar: string): EtkinlikKaydi[] =>
  [...durumlar].map((d, i) => ({
    katilimciId: id,
    etkinlikId: `E${i + 1}`,
    durum: ({ K: "attended", O: "online", M: "excused", X: "absent" } as const)[
      d
    ] as KayitDurumu,
  }));
const uye = (id: string, baslangic = "2026-11-19") => ({ id, baslangic });
const girdi: PanoGirdisi = {
  ekipler: [
    {
      id: "2",
      ad: "Çınar",
      mentorler: [],
      katilimcilar: [uye("a"), uye("b")],
    },
    { id: "1", ad: "Boş", mentorler: [], katilimcilar: [] },
  ],
  devam: {
    bugun: "2026-12-22",
    etkinlikler: gunler.map((gun, i) => ({
      id: `E${i + 1}`,
      gun,
      senkronBasarili: true,
    })),
    kayitlar: [...k("a", "KKKOKK"), ...k("b", "KXKMXX")],
  },
  programGunleri: new Set(["E1", "E3", "E5", "E7"]),
  sprintler: [
    { baslangic: "2026-12-14", bitis: "2026-12-18" },
    { baslangic: "2026-11-30", bitis: "2026-12-06" },
    // Etkinliği olmayan ve gelecekteki sprint atlanır.
    { baslangic: "2026-12-07", bitis: "2026-12-13" },
    { baslangic: "2026-12-28", bitis: "2026-12-31" },
  ],
};

describe("ekipPanosu", () => {
  const p = ekipPanosu(girdi, 80);
  const cinar = p.ekipler.find((e) => e.ad === "Çınar")!;

  it("dağılım dört duruma ayrılır, toplamı paydadır", () => {
    expect(p.dagilim).toEqual({
      katildi: 7,
      online: 1,
      mazeretli: 1,
      katilmadi: 3,
    });
    expect(p.oran).toBeCloseTo((8 / 12) * 100);
  });

  it("son sprint etkinliği olan son sprinttir; fark tam puan", () => {
    // Son: 2/4, önceki: 3/4.
    expect(p.fark).toBe(-25);
    expect(cinar.fark).toBe(-25);
    // Son sprintte b hiç gelmedi: pasif. Öncekinde ikisi de aktifti.
    expect(p.aktivasyon).toEqual({ aktif: 1, dusuk: 0, pasif: 1, fark: -1 });
  });

  it("kişi durumları ortak kuralla; ekip kritik sayısı aynı kişiler", () => {
    expect(p.durumlar).toEqual({ normal: 1, sinirda: 0, kritik: 1 });
    expect(cinar.kritik).toBe(1);
  });

  it("etkinliği olmayan hafta girmez, hafta numarası programa göre", () => {
    expect(p.haftalar).toEqual([1, 2, 4]);
    expect(cinar.haftalik).toEqual([75, 75, 50]);
  });

  it("program günü ve diğer etkinlik oranları ayrı", () => {
    expect(cinar.programGunu).toBeCloseTo((5 / 6) * 100);
    expect(cinar.diger).toBeCloseTo((3 / 6) * 100);
  });

  it("üyesi olmayan ekipte ve etkinlik yokken değer null, sıfır değil", () => {
    expect(p.ekipler.find((e) => e.ad === "Boş")).toMatchObject({
      oran: null,
      fark: null,
      diger: null,
      kritik: 0,
    });
    const bos = ekipPanosu(
      { ...girdi, devam: { ...girdi.devam, etkinlikler: [] } },
      80,
    );
    expect(bos).toMatchObject({
      oran: null,
      fark: null,
      aktivasyon: null,
      haftalar: [],
    });
  });

  it("iki ekipteki kişi toplamda bir kez sayılır", () => {
    const iki = ekipPanosu(
      {
        ...girdi,
        ekipler: [
          ...girdi.ekipler,
          { id: "3", ad: "D", mentorler: [], katilimcilar: [uye("a")] },
        ],
      },
      80,
    );
    expect(iki.kisi).toBe(2);
  });
});
