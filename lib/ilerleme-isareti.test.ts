import { describe, expect, it } from "vitest";

import {
  DEGERLENDIRICI_TURLERI,
  esigiBul,
  ISARET_TURLERI,
  KARSILASTIRMA_KAYNAKLARI,
  type IlerlemeIsareti,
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
  it("iki işaret türü, üç karşılaştırma kaynağı, dört değerlendirici türü", () => {
    expect(Object.keys(ISARET_TURLERI)).toEqual(["ilerleme_yok", "geriledi"]);
    expect(Object.keys(KARSILASTIRMA_KAYNAKLARI)).toHaveLength(3);
    expect(Object.keys(DEGERLENDIRICI_TURLERI)).toEqual([
      "oz",
      "akran",
      "mentor",
      "program_yurutucusu",
    ]);
  });

  it("örnek işaret tipe uyar", () => {
    const isaret: IlerlemeIsareti = {
      donemId: "d2",
      yetkinlikId: "iletisim",
      yetkinlikAdi: "İletişim",
      duzey: "katilimci",
      hedefId: "k1",
      ekipId: "e1",
      tur: "ilerleme_yok",
      kaynak: "donemler_arasi",
      esik: 0.5,
      esikVarsayilan: false,
      degisim: 0.2,
      degerlendiriciDegisimleri: [
        { tur: "oz", degisim: 0.4 },
        { tur: "akran", degisim: null },
      ],
    };
    expect(isaret.degerlendiriciDegisimleri).toHaveLength(2);
  });
});
