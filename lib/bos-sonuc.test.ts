import { describe, expect, it } from "vitest";

import {
  BOS_SONUC_MESAJLARI,
  bosSonucDurumu,
  etkinlikKaydiVarMi,
  sifirlaGosterilsinMi,
} from "./bos-sonuc";
import type { Etkinlik, KayitDurumu } from "./devam";
import { filtreyiDegistir, ORTAK_FILTRE_VARSAYILAN } from "./ortak-filtre";

describe("bosSonucDurumu (T-39.1)", () => {
  it("aralıkta program günü yoksa ilk mesaj (AC-39.1)", () => {
    expect(bosSonucDurumu({ programGunleri: [], kayitVar: true })).toBe(
      "program_gunu_yok",
    );
  });

  it("program günü var, katılım kaydı yoksa ikinci mesaj (AC-39.2)", () => {
    expect(
      bosSonucDurumu({ programGunleri: ["2026-12-01"], kayitVar: false }),
    ).toBe("kayit_yok");
  });

  it("ikisi birden geçerliyse ilk mesaj (AC-39.3)", () => {
    expect(bosSonucDurumu({ programGunleri: [], kayitVar: false })).toBe(
      "program_gunu_yok",
    );
  });

  it("program günü ve kayıt varsa mesaj yok", () => {
    expect(
      bosSonucDurumu({ programGunleri: ["2026-12-01"], kayitVar: true }),
    ).toBeNull();
  });

  it("mesaj metinleri task'taki gibi", () => {
    expect(BOS_SONUC_MESAJLARI).toEqual({
      program_gunu_yok:
        "Bu tarih aralığında planlı program günü bulunmamaktadır",
      kayit_yok: "Seçili ekip ve tarih aralığı için katılım kaydı bulunamadı",
    });
  });
});

describe("sifirlaGosterilsinMi (T-39.1)", () => {
  const ekipSecili = filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, {
    ekipler: ["Ekip 1"],
  });

  it("kayıt yoksa filtre varsayılanda olsa bile görünür", () => {
    expect(sifirlaGosterilsinMi(ORTAK_FILTRE_VARSAYILAN, "kayit_yok")).toBe(
      true,
    );
  });

  it("diğer durumlarda T-38.1 kuralı geçerli", () => {
    expect(sifirlaGosterilsinMi(ORTAK_FILTRE_VARSAYILAN, null)).toBe(false);
    expect(
      sifirlaGosterilsinMi(ORTAK_FILTRE_VARSAYILAN, "program_gunu_yok"),
    ).toBe(false);
    expect(sifirlaGosterilsinMi(ekipSecili, null)).toBe(true);
  });
});

describe("etkinlikKaydiVarMi (etkinlik bazı, T-20.0)", () => {
  const etkinlikler: Etkinlik[] = [
    { id: "sabah", gun: "2026-12-01", senkronBasarili: true },
    { id: "oglen", gun: "2026-12-01", senkronBasarili: true },
  ];

  it("seçimdeki katılımcının aralıktaki bir etkinlikte kaydı varsa evet", () => {
    expect(
      etkinlikKaydiVarMi({
        etkinlikler,
        kayitlar: [{ katilimciId: "a", etkinlikId: "oglen", durum: "excused" }],
        katilimciIdleri: ["a"],
      }),
    ).toBe(true);
  });

  it("aynı gündeki başka bir etkinliğin kaydı, o etkinlik listede değilse sayılmıyor", () => {
    expect(
      etkinlikKaydiVarMi({
        etkinlikler: [etkinlikler[0]],
        kayitlar: [
          { katilimciId: "a", etkinlikId: "oglen", durum: "attended" },
        ],
        katilimciIdleri: ["a"],
      }),
    ).toBe(false);
  });

  it("başka katılımcının, eşleşmemiş ya da dört değer dışındaki kayıt sayılmıyor", () => {
    expect(
      etkinlikKaydiVarMi({
        etkinlikler,
        kayitlar: [
          { katilimciId: "b", etkinlikId: "sabah", durum: "attended" },
          { katilimciId: null, etkinlikId: "sabah", durum: "attended" },
          {
            katilimciId: "a",
            etkinlikId: "sabah",
            durum: "late" as KayitDurumu,
          },
        ],
        katilimciIdleri: ["a"],
      }),
    ).toBe(false);
  });

  it("etkinlik yoksa ya da seçimde katılımcı yoksa hayır", () => {
    const kayitlar = [
      { katilimciId: "a", etkinlikId: "sabah", durum: "attended" as const },
    ];
    expect(
      etkinlikKaydiVarMi({ etkinlikler: [], kayitlar, katilimciIdleri: ["a"] }),
    ).toBe(false);
    expect(
      etkinlikKaydiVarMi({ etkinlikler, kayitlar, katilimciIdleri: [] }),
    ).toBe(false);
  });
});
