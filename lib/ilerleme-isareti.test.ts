import { describe, expect, it } from "vitest";

import {
  DEGERLENDIRICI_ADLARI,
  DEGERLENDIRICI_SIRASI,
  esigiBul,
  yetkinlikKimlikHaritasi,
  ISARET_ADLARI,
  KAYNAK_ADLARI,
  type YetkinlikIsareti,
} from "./ilerleme-isareti";

const ESIKLER = [
  { yetkinlikId: "iletisim", esik: 0.5, degisti: "2026-12-10T09:00:00Z" },
];

describe("esigiBul", () => {
  it("belirlenmiş eşik varsa onu ve değişiklik zamanını verir", () => {
    expect(esigiBul(ESIKLER, "iletisim", 0.3)).toEqual({
      esik: 0.5,
      varsayilan: false,
      degisti: "2026-12-10T09:00:00Z",
    });
  });

  it("eşik belirlenmemişse varsayılanı kullanır ve bunu belirtir", () => {
    expect(esigiBul(ESIKLER, "takim", 0.3)).toEqual({
      esik: 0.3,
      varsayilan: true,
      degisti: null,
    });
  });
});

describe("sözlükler", () => {
  it("değerlendirici kodları 360 rater_type değerleriyle aynı", () => {
    expect(DEGERLENDIRICI_SIRASI).toEqual([
      "self",
      "teammate",
      "mentor",
      "program_team",
    ]);
    expect(Object.keys(DEGERLENDIRICI_ADLARI)).toEqual([
      ...DEGERLENDIRICI_SIRASI,
    ]);
  });

  it("iki işaret türü, üç karşılaştırma kaynağı", () => {
    expect(Object.keys(ISARET_ADLARI)).toEqual(["ilerleme_yok", "geriledi"]);
    expect(Object.keys(KAYNAK_ADLARI)).toEqual([
      "iki_donem",
      "donem_ici_envanter",
      "baslangictan_envanter",
    ]);
  });

  it("örnek işaret tipe uyar", () => {
    const isaret: YetkinlikIsareti = {
      donem: "d2",
      yetkinlikId: "iletisim",
      yetkinlikAdi: "İletişim",
      duzey: "katilimci",
      ekipId: "e1",
      ekipAdi: "Ekip 1",
      katilimciId: "k1",
      katilimciAdi: "Katılımcı 1",
      tur: "ilerleme_yok",
      kaynak: "iki_donem",
      esik: 0.5,
      varsayilanEsik: false,
      degisim: 0.2,
    };
    expect(isaret.kaynak).toBe("iki_donem");
  });
});

describe("yetkinlikKimlikHaritasi", () => {
  it("ad → kimlik; eksik satır atlanır", () => {
    const h = yetkinlikKimlikHaritasi([
      { competency_id: "c1", competency_name: "İletişim" },
      { competency_id: "c1", competency_name: "İletişim" },
      { competency_id: null, competency_name: "Takım" },
      { competency_id: "c3", competency_name: null },
    ]);
    expect([...h]).toEqual([["İletişim", "c1"]]);
  });
});
