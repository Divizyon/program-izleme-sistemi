import { describe, expect, it } from "vitest";

import {
  durumSayilari,
  ekipDurumu,
  ekipDurumuMetni,
  type EkipDurumu,
} from "./ekip-durumu";
import type { PlanKarti } from "./plan-durumu";

// Bugün: 10 Aralık 2026, İstanbul saatiyle 14:00
const SIMDI = "2026-12-10T11:00:00Z";

function kart(id: string, durum: string, hedefTarih: string | null): PlanKarti {
  return { id, tur: "us", durum, hedefTarih };
}

function sprintte(kartlar: PlanKarti[]) {
  return { aktifSprintVar: true, kartlar };
}

describe("ekipDurumu", () => {
  // Task'taki tamamlanma koşulları
  it("gecikmesi olmayan ama tarihi eksik açık kartı olan ekip Veri eksik görünür ve kartlar listelenir", () => {
    const sonuc = ekipDurumu(
      sprintte([
        kart("us-1", "OPEN", "2026-12-20"),
        kart("us-2", "in progress", null),
        kart("us-3", "OPEN", null),
      ]),
      SIMDI,
    );

    expect(sonuc).toEqual({
      durum: "veri_eksik",
      tarihiEksikKartlar: ["us-2", "us-3"],
    });
  });

  it("hem gecikmiş hem tarihi eksik kartı olan ekip Geride görünür, iki grup ayrı sayılır", () => {
    const sonuc = ekipDurumu(
      sprintte([
        kart("us-1", "OPEN", "2026-12-09"),
        kart("us-2", "OPEN", "2026-12-08"),
        kart("us-3", "OPEN", null),
        kart("us-4", "OPEN", "2026-12-20"),
      ]),
      SIMDI,
    );

    expect(sonuc).toEqual({
      durum: "geride",
      gecikmisKartlar: ["us-1", "us-2"],
      tarihiEksikKartlar: ["us-3"],
    });
  });

  it("aktif sprint yoksa kartlara bakılmadan Aktif sprint yok döner", () => {
    expect(
      ekipDurumu(
        {
          aktifSprintVar: false,
          kartlar: [kart("us-1", "OPEN", "2026-12-01")],
        },
        SIMDI,
      ),
    ).toEqual({ durum: "aktif_sprint_yok" });
  });

  it("aktif sprintte kartı olmayan ekip Sprintte kart yok görünür", () => {
    expect(ekipDurumu(sprintte([]), SIMDI)).toEqual({
      durum: "sprintte_kart_yok",
    });
  });

  // Kapsam ortak iş sayım kuralından gelir (T-53.0)
  it("yalnızca alt görevi ya da silinen kartı olan ekip Sprintte kart yok görünür", () => {
    const kartlar: PlanKarti[] = [
      { id: "alt-1", tur: "alt_gorev", durum: "OPEN", hedefTarih: null },
      { ...kart("us-1", "OPEN", "2026-12-01"), silindi: true },
    ];

    expect(ekipDurumu(sprintte(kartlar), SIMDI)).toEqual({
      durum: "sprintte_kart_yok",
    });
  });

  it("tarihi eksik alt görev ekibi Veri eksik yapmaz", () => {
    const kartlar: PlanKarti[] = [
      kart("us-1", "OPEN", "2026-12-20"),
      { id: "alt-1", tur: "alt_gorev", durum: "OPEN", hedefTarih: null },
    ];

    expect(ekipDurumu(sprintte(kartlar), SIMDI)).toEqual({
      durum: "planinda",
    });
  });

  it("tarihi eksik CLOSED kart Veri eksik yapmaz", () => {
    expect(
      ekipDurumu(
        sprintte([
          kart("us-1", "OPEN", "2026-12-20"),
          kart("us-2", "CLOSED", null),
        ]),
        SIMDI,
      ),
    ).toEqual({ durum: "planinda" });
  });

  it("aynı kart iki kez gelirse kimliği bir kez listelenir", () => {
    expect(
      ekipDurumu(
        sprintte([kart("us-1", "OPEN", null), kart("us-1", "OPEN", null)]),
        SIMDI,
      ),
    ).toEqual({ durum: "veri_eksik", tarihiEksikKartlar: ["us-1"] });
  });
});

describe("ekipDurumuMetni", () => {
  it("her durumun yazılı metni var", () => {
    const durumlar: EkipDurumu[] = [
      { durum: "geride", gecikmisKartlar: [], tarihiEksikKartlar: [] },
      { durum: "planinda" },
      { durum: "veri_eksik", tarihiEksikKartlar: [] },
      { durum: "sprintte_kart_yok" },
      { durum: "aktif_sprint_yok" },
    ];

    expect(durumlar.map(ekipDurumuMetni)).toEqual([
      "Geride",
      "Planında",
      "Veri eksik",
      "Sprintte kart yok",
      "Aktif sprint yok",
    ]);
  });
});

describe("durumSayilari", () => {
  it("durum sayılarının toplamı ekip sayısına eşit", () => {
    const ekipler = [
      sprintte([kart("us-1", "OPEN", "2026-12-09")]), // Geride
      sprintte([
        kart("us-1", "OPEN", "2026-12-09"),
        kart("us-2", "OPEN", null),
      ]), // Geride
      sprintte([kart("us-1", "OPEN", "2026-12-20")]), // Planında
      sprintte([kart("us-1", "OPEN", null)]), // Veri eksik
      sprintte([]), // Sprintte kart yok
      { aktifSprintVar: false, kartlar: [] }, // Aktif sprint yok
    ];

    const sayilar = durumSayilari(ekipler.map((e) => ekipDurumu(e, SIMDI)));

    expect(sayilar).toEqual({
      geride: 2,
      planinda: 1,
      veri_eksik: 1,
      sprintte_kart_yok: 1,
      aktif_sprint_yok: 1,
    });
    expect(Object.values(sayilar).reduce((a, b) => a + b, 0)).toBe(
      ekipler.length,
    );
  });

  it("ekip yoksa bütün sayılar sıfır", () => {
    expect(Object.values(durumSayilari([]))).toEqual([0, 0, 0, 0, 0]);
  });
});
