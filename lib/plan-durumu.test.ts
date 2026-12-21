import { describe, expect, it } from "vitest";

import { planDurumu, planDurumuEtiketi, type PlanKarti } from "./plan-durumu";

// Bugün: 10 Aralık 2026, İstanbul saatiyle 14:00
const SIMDI = "2026-12-10T11:00:00Z";

function kart(id: string, durum: string, hedefTarih: string | null): PlanKarti {
  return { id, tur: "us", durum, hedefTarih };
}

describe("planDurumu", () => {
  // Task'taki tamamlanma koşulları
  it("en az bir gecikmiş kartı olan ekip Geride görünür", () => {
    const kartlar = [
      kart("us-1", "in progress", "2026-12-09"),
      kart("us-2", "OPEN", "2026-12-20"),
      kart("us-3", "CLOSED", "2026-12-01"),
    ];

    expect(planDurumu(kartlar, SIMDI)).toBe("geride");
  });

  it("gecikmiş kartı olmayan ve bütün açık kartlarının tarihi olan ekip Planında görünür", () => {
    const kartlar = [
      kart("us-1", "in progress", "2026-12-10"),
      kart("us-2", "OPEN", "2026-12-20"),
      kart("us-3", "CLOSED", "2026-12-01"),
    ];

    expect(planDurumu(kartlar, SIMDI)).toBe("planinda");
  });

  // Kuralın sınırları
  it("gecikmiş ve tarihi eksik kartı birlikte olan ekip Geride görünür", () => {
    const kartlar = [
      kart("us-1", "OPEN", "2026-12-09"),
      kart("us-2", "OPEN", null),
    ];

    expect(planDurumu(kartlar, SIMDI)).toBe("geride");
  });

  it("gecikmesi olmayan ama tarihi eksik açık kartı olan ekip için karar vermez", () => {
    const kartlar = [
      kart("us-1", "OPEN", "2026-12-20"),
      kart("us-2", "OPEN", null),
    ];

    expect(planDurumu(kartlar, SIMDI)).toBeNull();
  });

  it("tarihi eksik ama CLOSED kart Planında olmayı engellemez", () => {
    const kartlar = [
      kart("us-1", "OPEN", "2026-12-20"),
      kart("us-2", "CLOSED", null),
    ];

    expect(planDurumu(kartlar, SIMDI)).toBe("planinda");
  });

  it("sprintte kart yoksa karar vermez", () => {
    expect(planDurumu([], SIMDI)).toBeNull();
  });

  it("engellenmiş kart da hedef günü geçmişse ekibi Geride yapar", () => {
    expect(planDurumu([kart("us-1", "BLOCKED", "2026-12-09")], SIMDI)).toBe(
      "geride",
    );
  });

  // Kapsam ortak iş sayım kuralından gelir (T-53.0)
  it("gecikmiş alt görev ekibi Geride yapmaz", () => {
    const kartlar: PlanKarti[] = [
      kart("us-1", "OPEN", "2026-12-20"),
      {
        id: "alt-1",
        tur: "alt_gorev",
        durum: "OPEN",
        hedefTarih: "2026-12-01",
      },
    ];

    expect(planDurumu(kartlar, SIMDI)).toBe("planinda");
  });

  it("silinen gecikmiş kart ekibi Geride yapmaz", () => {
    const kartlar: PlanKarti[] = [
      kart("us-1", "OPEN", "2026-12-20"),
      { ...kart("us-2", "OPEN", "2026-12-01"), silindi: true },
    ];

    expect(planDurumu(kartlar, SIMDI)).toBe("planinda");
  });

  it("aynı kart iki kez gelirse son halini kullanır", () => {
    const kapandi = [
      kart("us-1", "OPEN", "2026-12-01"),
      kart("us-1", "CLOSED", "2026-12-01"),
    ];
    const yenidenAcildi = [
      kart("us-1", "CLOSED", "2026-12-01"),
      kart("us-1", "OPEN", "2026-12-01"),
    ];

    expect(planDurumu(kapandi, SIMDI)).toBe("planinda");
    expect(planDurumu(yenidenAcildi, SIMDI)).toBe("geride");
  });

  it("günü İstanbul saatine göre karşılaştırır", () => {
    // UTC 9 Aralık 22:30 = İstanbul 10 Aralık 01:30 → hedef günü bugün
    const kartlar = [kart("us-1", "OPEN", "2026-12-09T22:30:00Z")];

    expect(planDurumu(kartlar, SIMDI)).toBe("planinda");
  });
});

describe("planDurumuEtiketi", () => {
  it("durumun yazılı etiketini verir", () => {
    expect(planDurumuEtiketi("geride")?.metin).toBe("Geride");
    expect(planDurumuEtiketi("planinda")?.metin).toBe("Planında");
  });

  it("durum yoksa etiket vermez", () => {
    expect(planDurumuEtiketi(null)).toBeNull();
  });
});
