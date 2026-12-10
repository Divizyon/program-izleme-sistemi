import { describe, expect, it } from "vitest";

import { seviyePuanDegisimi } from "@/lib/seviye-degisimi";

import {
  BEKLENIYOR_360,
  seviyeSonuclarinaCevir,
  seviyeTanimlari,
  sonucSatirindan,
  type AdaptorSatiri,
} from "./seviye-adaptoru";

const satir = (ek: Partial<AdaptorSatiri> = {}): AdaptorSatiri => ({
  sprintId: "4",
  katilimciId: "ali",
  yetkinlik: "iletisim",
  tur: "yetkinlik",
  kaynak: "regular",
  rol: "mentor",
  tanim: "v1",
  seviye: "Gelişen",
  puan: 3.2,
  ...ek,
});

describe("T-3.4 adaptörü (T-3.3)", () => {
  it("bugünkü pizle_360_v1 satırında rol ve tanım yok: 360 bekleniyor", () => {
    const a = sonucSatirindan({
      sprint_id: 4,
      participant_id: "ali",
      competency_id: 7,
      competency_name: "İletişim",
      competency_type: "yetkinlik",
      period_source: "regular",
      indicator: "level",
      level_label: "Gelişen",
      competency_score: 3.2,
    });
    expect(a).toMatchObject({
      sprintId: "4",
      yetkinlik: "7",
      tur: "yetkinlik",
      rol: null,
      tanim: null,
    });
    const sonuc = seviyeSonuclarinaCevir([a!]);
    expect(sonuc).toEqual({
      durum: "bekleniyor",
      metin: `${BEKLENIYOR_360}: değerlendirici rolü, yetkinlik tanımı`,
      eksikAlanlar: ["rol", "tanim"],
    });
  });

  it("puan satırı (indicator = score) adaptöre girmez", () => {
    expect(
      sonucSatirindan({ period_source: "regular", indicator: "score" }),
    ).toBeNull();
  });

  it("alanlar tamamsa T-3.4 girdisi oluşur; ekip düzeyi satır girmez", () => {
    const sonuc = seviyeSonuclarinaCevir([
      satir(),
      satir({ katilimciId: null }),
      satir({ sprintId: "5", seviye: "Yetkin", puan: 4 }),
    ]);
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;
    expect(sonuc.sonuclar).toHaveLength(2);
    const degisim = seviyePuanDegisimi({
      sprintler: [
        { id: "5", ad: "Sprint 2", baslangic: "2026-11-25" },
        { id: "4", ad: "Sprint 1", baslangic: "2026-11-19" },
      ],
      sonuclar: sonuc.sonuclar,
      seviyeListeleri: new Map([
        [
          "4",
          [
            { etiket: "Gelişen", sira: 1 },
            { etiket: "Yetkin", sira: 2 },
          ],
        ],
        [
          "5",
          [
            { etiket: "Gelişen", sira: 1 },
            { etiket: "Yetkin", sira: 2 },
          ],
        ],
      ]),
    });
    expect(JSON.stringify(degisim)).toContain("Gelişen → Yetkin");
  });

  it("seviye listesi dönem bazında ve sıraya göre", () => {
    const harita = seviyeTanimlari([
      { period_id: "d1", level_label: "Yetkin", level_rank: 2 },
      { period_id: "d1", level_label: "Gelişen", level_rank: 1 },
    ]);
    expect(harita.get("d1")).toEqual([
      { etiket: "Gelişen", sira: 1 },
      { etiket: "Yetkin", sira: 2 },
    ]);
  });
});
