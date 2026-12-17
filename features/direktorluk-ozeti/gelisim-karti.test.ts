import { describe, expect, it } from "vitest";

import type { GelisimSatiri } from "@/lib/gelisim-sutunu";

import { GELISIM_METINLERI as M, gelisimKarti } from "./gelisim-karti";

const ADLAR = new Map([[4, "Sprint 4"]]);

const satir = (ek: Partial<GelisimSatiri>): GelisimSatiri => ({
  period_id: "p",
  sprint_id: 4,
  team_id: 1,
  result_status: "published",
  published_at: "2026-12-15T09:00:00Z",
  ...ek,
});

const tamam = (satirlar: GelisimSatiri[]) =>
  gelisimKarti({
    durum: "okundu",
    sonuc: { durum: "tamam", satirlar, hatalar: [] },
    sprintAdlari: ADLAR,
  });

describe("Gelişim kartı (E8-T03)", () => {
  it("program ortalaması 1–5, bir ondalık; dönem adı görünür (AC-1, AC-2)", () => {
    expect(
      tamam([
        satir({ team_id: 1, sprint_total_score: 11, scored_count: 3 }),
        satir({ team_id: 2, sprint_total_score: 6, scored_count: 2 }),
      ]),
    ).toEqual({
      durum: "deger",
      deger: "3,4 / 5",
      etiket: "program ortalaması · 1–5 ölçeği",
      donemAdi: "Sprint 4",
      not: "5 katılımcının geçerli puanı",
    });
  });

  it("yayımlanmış dönem yoksa hata değil boş durum (AC-3)", () => {
    expect(tamam([])).toEqual({ durum: "mesaj", mesaj: M.donemYok });
  });

  it("geçerli puan yoksa '—' ve nedeni", () => {
    expect(tamam([satir({ scored_count: 0 })])).toMatchObject({
      deger: "—",
      not: M.puanYok,
    });
  });

  it("okuma durumları mesajla", () => {
    const k = (sonuc: Parameters<typeof gelisimKarti>[0]) =>
      gelisimKarti(sonuc);
    expect(k({ durum: "hata" })).toEqual({ durum: "mesaj", mesaj: M.hata });
    expect(
      k({ durum: "okundu", sonuc: { durum: "yetkisiz" }, sprintAdlari: ADLAR }),
    ).toEqual({ durum: "mesaj", mesaj: M.yetkisiz });
    expect(
      k({
        durum: "okundu",
        sonuc: { durum: "gorunum_yok" },
        sprintAdlari: ADLAR,
      }),
    ).toEqual({ durum: "mesaj", mesaj: M.veriYok });
  });

  it("adı bilinmeyen sprint kimliğiyle", () => {
    expect(
      gelisimKarti({
        durum: "okundu",
        sonuc: {
          durum: "tamam",
          satirlar: [satir({ sprint_total_score: 4, scored_count: 1 })],
          hatalar: [],
        },
        sprintAdlari: new Map(),
      }),
    ).toMatchObject({ donemAdi: "Sprint 4", deger: "4 / 5" });
  });
});
