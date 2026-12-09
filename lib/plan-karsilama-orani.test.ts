import { describe, expect, it } from "vitest";

import {
  planKarsilamaOrani,
  TESLIM_HEDEFI_YOK_METNI,
} from "./plan-karsilama-orani";
import { planKaydiAl, type PlanGoreviGirdisi } from "./sprint-baslangic-plani";
import type { EpicGuncelDurumu } from "./teslim-etiketi";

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
    kayitZamani: "2026-12-01T06:00:00.000Z",
    gorevler,
  });
}

function kapali(kapanisZamani: string | null): EpicGuncelDurumu {
  return { durum: "CLOSED", kapanisZamani };
}
const acik: EpicGuncelDurumu = { durum: "in progress", kapanisZamani: null };

const SECILEN = "2026-12-10";

describe("planKarsilamaOrani", () => {
  it("4 planlı epic'ten 3'ü kapalıysa '%75 (3/4)'", () => {
    const sonuc = planKarsilamaOrani(
      {
        kayit: plan([
          epic("e1", "2026-12-03"),
          epic("e2", "2026-12-05"),
          epic("e3", "2026-12-08"),
          epic("e4", "2026-12-10"),
          epic("e5", "2026-12-18"),
        ]),
        guncelDurumlar: new Map([
          ["e1", kapali("2026-12-02T12:00:00.000Z")],
          ["e2", kapali("2026-12-06T12:00:00.000Z")],
          ["e3", kapali("2026-12-08T12:00:00.000Z")],
          ["e4", acik],
          ["e5", kapali("2026-12-04T12:00:00.000Z")],
        ]),
      },
      SECILEN,
    );
    expect(sonuc).toEqual({
      durum: "var",
      planlanan: 4,
      kapanan: 3,
      oran: 75,
      metin: "%75 (3/4)",
    });
  });

  it("ileri tarihe planlanıp erken kapanan epic hedef günü gelene kadar orana girmiyor", () => {
    const girdi = {
      kayit: plan([epic("e1", "2026-12-03"), epic("ileride", "2026-12-18")]),
      guncelDurumlar: new Map([
        ["e1", acik],
        ["ileride", kapali("2026-12-04T12:00:00.000Z")],
      ]),
    };
    expect(planKarsilamaOrani(girdi, SECILEN).metin).toBe("%0 (0/1)");
    expect(planKarsilamaOrani(girdi, "2026-12-18").metin).toBe("%50 (1/2)");
  });

  it("plan yoksa 'Teslim hedefi yok'", () => {
    expect(
      planKarsilamaOrani({ kayit: null, guncelDurumlar: new Map() }, SECILEN),
    ).toEqual({ durum: "hedef_yok", metin: TESLIM_HEDEFI_YOK_METNI });
  });

  it("seçilen güne kadar planlı epic yoksa 'Teslim hedefi yok'", () => {
    const sonuc = planKarsilamaOrani(
      {
        kayit: plan([epic("ileride", "2026-12-18"), epic("tarihsiz", null)]),
        guncelDurumlar: new Map(),
      },
      SECILEN,
    );
    expect(sonuc.metin).toBe(TESLIM_HEDEFI_YOK_METNI);
  });

  it("teslim tarihi olmayan epic sayılmaz", () => {
    const sonuc = planKarsilamaOrani(
      {
        kayit: plan([epic("e1", "2026-12-03"), epic("tarihsiz", null)]),
        guncelDurumlar: new Map([
          ["e1", kapali("2026-12-03T08:00:00.000Z")],
          ["tarihsiz", kapali("2026-12-03T08:00:00.000Z")],
        ]),
      },
      SECILEN,
    );
    expect(sonuc.metin).toBe("%100 (1/1)");
  });

  it("açık, yeniden açılan, engelli ve bulunamayan epic kapalı sayılmaz", () => {
    const sonuc = planKarsilamaOrani(
      {
        kayit: plan([
          epic("acik", "2026-12-03"),
          epic("yeniden", "2026-12-03"),
          epic("engelli", "2026-12-03"),
          epic("silinen", "2026-12-03"),
          epic("kapali", "2026-12-03"),
        ]),
        guncelDurumlar: new Map([
          ["acik", acik],
          [
            "yeniden",
            { durum: "in progress", kapanisZamani: "2026-12-02T10:00:00.000Z" },
          ],
          ["engelli", { durum: "BLOCKED", kapanisZamani: null }],
          ["kapali", { durum: "Closed", kapanisZamani: null }],
        ]),
      },
      SECILEN,
    );
    expect(sonuc.metin).toBe("%20 (1/5)");
  });

  it("seçilen günden sonra kapanan epic o gün için kapalı sayılmaz (Türkiye günü)", () => {
    const girdi = {
      kayit: plan([epic("e1", "2026-12-03"), epic("e2", "2026-12-03")]),
      guncelDurumlar: new Map([
        // Türkiye'de 10 Aralık 23:30 → seçilen gün içinde.
        ["e1", kapali("2026-12-10T20:30:00.000Z")],
        // Türkiye'de 11 Aralık 00:30 → seçilen günden sonra.
        ["e2", kapali("2026-12-10T21:30:00.000Z")],
      ]),
    };
    expect(planKarsilamaOrani(girdi, SECILEN).metin).toBe("%50 (1/2)");
    expect(planKarsilamaOrani(girdi, "2026-12-11").metin).toBe("%100 (2/2)");
  });

  it("küsuratlı oran bir basamakla", () => {
    const sonuc = planKarsilamaOrani(
      {
        kayit: plan([
          epic("e1", "2026-12-03"),
          epic("e2", "2026-12-03"),
          epic("e3", "2026-12-03"),
        ]),
        guncelDurumlar: new Map([
          ["e1", kapali("2026-12-03T08:00:00.000Z")],
          ["e2", kapali("2026-12-03T08:00:00.000Z")],
        ]),
      },
      SECILEN,
    );
    expect(sonuc.metin).toBe("%66,7 (2/3)");
  });
});
