import { describe, expect, it } from "vitest";

import { planOzeti, TESLIM_PLANLANMADI_METNI } from "./baslangic-plani-ozeti";
import {
  PLAN_VERISI_YOK_METNI,
  planKaydiAl,
  type PlanGoreviGirdisi,
} from "./sprint-baslangic-plani";

function epic(id: string, bitisTarihi: string | null): PlanGoreviGirdisi {
  return {
    id,
    ad: `Epic ${id}`,
    ustGorevId: null,
    ekip: "izleme",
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

// Seçilen hafta: Pazartesi 7 Aralık – Pazar 13 Aralık 2026. Bugün 10 Aralık.
const SECILEN = "2026-12-09";
const BUGUN = "2026-12-10";

const kayit = plan([
  epic("onceki-pazar", "2026-12-06"),
  epic("pazartesi", "2026-12-07"),
  epic("carsamba", "2026-12-09"),
  epic("pazar", "2026-12-13"),
  epic("sonraki-pazartesi", "2026-12-14"),
  epic("tarihsiz", null),
]);

function ids(epicler: readonly { id: string }[]) {
  return epicler.map((e) => e.id);
}

describe("planOzeti", () => {
  it("seçilen haftanın planı ve bugüne kadarki plan ayrı sayılarla", () => {
    const ozet = planOzeti(kayit, SECILEN, BUGUN);
    if (ozet.durum !== "var") throw new Error("plan bekleniyordu");

    expect(ozet.hafta).toMatchObject({
      baslangic: "2026-12-07",
      bitis: "2026-12-13",
      sayi: 3,
      bosMetni: null,
    });
    expect(ozet.buguneKadar).toMatchObject({
      baslangic: null,
      bitis: BUGUN,
      sayi: 3,
      bosMetni: null,
    });
    expect(ids(ozet.buguneKadar.epicler)).toEqual([
      "onceki-pazar",
      "pazartesi",
      "carsamba",
    ]);
  });

  it("haftanın ilk ve son günündeki teslimler haftaya dahil", () => {
    const ozet = planOzeti(kayit, SECILEN, BUGUN);
    if (ozet.durum !== "var") throw new Error("plan bekleniyordu");

    expect(ids(ozet.hafta.epicler)).toEqual(["pazartesi", "carsamba", "pazar"]);
  });

  it("haftanın hangi günü seçilirse seçilsin aynı hafta", () => {
    for (const gun of ["2026-12-07", "2026-12-13"]) {
      const ozet = planOzeti(kayit, gun, BUGUN);
      if (ozet.durum !== "var") throw new Error("plan bekleniyordu");
      expect(ids(ozet.hafta.epicler)).toEqual([
        "pazartesi",
        "carsamba",
        "pazar",
      ]);
    }
  });

  it("tarihi eksik epic sayıma girmeden ayrı listede", () => {
    const ozet = planOzeti(kayit, SECILEN, BUGUN);
    if (ozet.durum !== "var") throw new Error("plan bekleniyordu");

    expect(ids(ozet.tarihiEksik)).toEqual(["tarihsiz"]);
    expect(ids(ozet.hafta.epicler)).not.toContain("tarihsiz");
    expect(ids(ozet.buguneKadar.epicler)).not.toContain("tarihsiz");
  });

  it("boş plan: iki bölümde de 'Başlangıçta teslim planlanmadı'", () => {
    const ozet = planOzeti(plan([]), SECILEN, BUGUN);
    if (ozet.durum !== "var") throw new Error("plan bekleniyordu");

    expect(ozet.hafta).toMatchObject({
      sayi: 0,
      bosMetni: TESLIM_PLANLANMADI_METNI,
    });
    expect(ozet.buguneKadar).toMatchObject({
      sayi: 0,
      bosMetni: TESLIM_PLANLANMADI_METNI,
    });
    expect(ozet.tarihiEksik).toEqual([]);
  });

  it("seçilen haftada teslim yoksa yalnızca o bölüm boş", () => {
    const ozet = planOzeti(kayit, "2026-11-25", BUGUN);
    if (ozet.durum !== "var") throw new Error("plan bekleniyordu");

    expect(ozet.hafta.bosMetni).toBe(TESLIM_PLANLANMADI_METNI);
    expect(ozet.buguneKadar.sayi).toBe(3);
  });

  it("kayıt yoksa 'Başlangıç planı kaydı bulunmuyor'", () => {
    for (const yok of [null, undefined]) {
      expect(planOzeti(yok, SECILEN, BUGUN)).toEqual({
        durum: "kayit_yok",
        metin: PLAN_VERISI_YOK_METNI,
      });
    }
    expect(PLAN_VERISI_YOK_METNI).toBe("Başlangıç planı kaydı bulunmuyor");
  });

  it("bozuk kayıt gösterilmez", () => {
    expect(() => planOzeti({ sprintId: 6 }, SECILEN, BUGUN)).toThrow();
  });

  it("epic'ler teslim tarihine göre sıralı", () => {
    const karisik = plan([
      epic("b", "2026-12-09"),
      epic("a", "2026-12-08"),
      epic("c", "2026-12-08"),
    ]);
    const ozet = planOzeti(karisik, SECILEN, BUGUN);
    if (ozet.durum !== "var") throw new Error("plan bekleniyordu");

    expect(ids(ozet.hafta.epicler)).toEqual(["a", "c", "b"]);
  });
});
