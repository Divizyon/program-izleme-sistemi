import { describe, expect, it } from "vitest";

import type { GelisimSatiri } from "@/lib/gelisim-sutunu";

import { programGelisimOrtalamasi } from "./program-gelisim-ortalamasi";

function satir(ek: Partial<GelisimSatiri>): GelisimSatiri {
  return {
    period_id: "p",
    sprint_id: 3,
    team_id: 1,
    result_status: "published",
    published_at: "2026-12-10T10:00:00Z",
    ...ek,
  };
}

describe("program gelişim ortalaması (E8-T03)", () => {
  it("son yayımlanan sprint; toplamların toplamı ÷ geçerli puanlı katılımcı", () => {
    const sonuc = programGelisimOrtalamasi([
      // Sprint 3: eski
      satir({ sprint_total_score: 10, scored_count: 4 }),
      // Sprint 4: Kuzey 3 kişi (3,2 + 3,8 + 4,0 = 11), Güney 2 kişi (2,5 + 3,5 = 6);
      // Güney'de bir kişinin puanı eksik: scored_count'a girmez.
      satir({
        period_id: "k4",
        sprint_id: 4,
        team_id: 1,
        published_at: "2026-12-15T09:00:00Z",
        sprint_total_score: 11,
        sprint_average_score: 11 / 3,
        scored_count: 3,
      }),
      satir({
        period_id: "g4",
        sprint_id: 4,
        team_id: 2,
        published_at: "2026-12-14T09:00:00Z",
        sprint_total_score: 6,
        sprint_average_score: 3,
        scored_count: 2,
      }),
    ]);
    // Elle: (3,2 + 3,8 + 4,0 + 2,5 + 3,5) ÷ 5 = 17 ÷ 5 = 3,4
    // (ekip ortalamalarının ortalaması 3,33 olurdu: ağırlıksız değil)
    expect(sonuc).toEqual({
      sprintId: 4,
      yayimTarihi: "2026-12-15T09:00:00Z",
      ortalama: 3.4,
      katilimciSayisi: 5,
    });
  });

  it("geçerli puanı olmayan ekip paydaya girmez; hiç yoksa ortalama boş", () => {
    expect(
      programGelisimOrtalamasi([
        satir({ team_id: 1, sprint_total_score: 8, scored_count: 2 }),
        satir({ team_id: 2, scored_count: 0 }),
      ]),
    ).toMatchObject({ ortalama: 4, katilimciSayisi: 2 });
    expect(
      programGelisimOrtalamasi([satir({ scored_count: 0 })]),
    ).toMatchObject({ ortalama: null, katilimciSayisi: 0 });
  });

  it("yayımlanmış dönem yoksa null (boş durum)", () => {
    expect(programGelisimOrtalamasi([])).toBeNull();
    expect(
      programGelisimOrtalamasi([
        satir({
          result_status: "approved",
          sprint_total_score: 8,
          scored_count: 2,
        }),
      ]),
    ).toBeNull();
  });

  it("sprinti olmayan dönem seçilmez", () => {
    expect(
      programGelisimOrtalamasi([
        satir({
          sprint_id: undefined,
          published_at: "2026-12-20T00:00:00Z",
          sprint_total_score: 5,
          scored_count: 1,
        }),
        satir({ sprint_total_score: 6, scored_count: 2 }),
      ]),
    ).toMatchObject({ sprintId: 3, ortalama: 3 });
  });
});

describe("test verisi (divizyon-veri seed 9, T-3.5)", () => {
  it("seed dönemi: elle hesapla aynı, eşik altı katılımcı paydada değil", () => {
    // Genel dönem puanları: 3,775 · 3,025 · 3,025 · 4,35 (geçerli) ve 3,15
    // (akranı eşik altında: scored_count'a girmez, unscored_count = 1).
    // Elle: (3,775 + 3,025 + 3,025 + 4,35) ÷ 4 = 14,175 ÷ 4 = 3,54375
    expect(
      programGelisimOrtalamasi([
        satir({
          sprint_total_score: 14.175,
          sprint_average_score: 3.54375,
          scored_count: 4,
        }),
      ]),
    ).toMatchObject({ ortalama: 3.54375, katilimciSayisi: 4 });
  });
});
