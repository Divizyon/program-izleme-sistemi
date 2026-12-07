import { describe, expect, it } from "vitest";

import {
  BOS_SONUC_MESAJLARI,
  bosSonucDurumu,
  sifirlaGosterilsinMi,
} from "./bos-sonuc";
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
