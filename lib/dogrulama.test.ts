import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  dogrula,
  HATA_KODLARI,
  izinliDeger,
  kimlik,
  semaSurumu,
  tarih,
  zorunluMetin,
  type HataKodu,
} from "./dogrulama";

// Testlerde kullanılan örnek sözlükler; gerçek durum değerleri değildir.
const ORNEK_KAYNAKLAR = ["manuel", "csv"] as const;
const ORNEK_SURUMLER = ["1"] as const;

const ornekSema = z.object({
  katilimci_id: kimlik(),
  program_gunu: tarih(),
  kaynak: izinliDeger(ORNEK_KAYNAKLAR),
  sema_surumu: semaSurumu(ORNEK_SURUMLER),
  giren_kisi: zorunluMetin(),
});

const gecerliKayit = {
  katilimci_id: "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c",
  program_gunu: "2026-12-04",
  kaynak: "csv",
  sema_surumu: "1",
  giren_kisi: "Test Kullanıcı",
};

function kodlar(girdi: unknown): Array<[string, HataKodu]> {
  const sonuc = dogrula(ornekSema, girdi);
  if (sonuc.basarili) return [];
  return sonuc.hatalar.map((h) => [h.alan, h.kod]);
}

describe("dogrula", () => {
  it("geçerli kaydı kabul eder ve kırpılmış veriyi döner", () => {
    const sonuc = dogrula(ornekSema, {
      ...gecerliKayit,
      giren_kisi: "  Test Kullanıcı  ",
    });
    expect(sonuc).toEqual({ basarili: true, veri: gecerliKayit });
  });

  it("bütün hataları birden, alan adıyla döner", () => {
    expect(
      kodlar({ ...gecerliKayit, kaynak: "excel", program_gunu: "" }),
    ).toEqual([
      ["program_gunu", "E01"],
      ["kaynak", "E04"],
    ]);
  });

  it("her hataya kodun sabit mesajını ekler", () => {
    const sonuc = dogrula(ornekSema, {
      ...gecerliKayit,
      giren_kisi: undefined,
    });
    expect(sonuc).toEqual({
      basarili: false,
      hatalar: [{ alan: "giren_kisi", kod: "E01", mesaj: HATA_KODLARI.E01 }],
    });
  });

  it("nesne olmayan girdiyi E02 sayar", () => {
    expect(kodlar("kayıt değil")).toEqual([["", "E02"]]);
  });
});

describe("E01 · zorunlu alan eksik", () => {
  it.each([
    ["katilimci_id"],
    ["program_gunu"],
    ["kaynak"],
    ["sema_surumu"],
    ["giren_kisi"],
  ])("%s alanı hiç yoksa", (alan) => {
    const kayit: Record<string, unknown> = { ...gecerliKayit };
    delete kayit[alan];
    expect(kodlar(kayit)).toEqual([[alan, "E01"]]);
  });

  it.each([[""], ["   "], [null]])("alan %j ise", (deger) => {
    // null bir değerdir, eksik sayılmaz: biçim hatası (E02) döner.
    const beklenen: HataKodu = deger === null ? "E02" : "E01";
    expect(kodlar({ ...gecerliKayit, giren_kisi: deger })).toEqual([
      ["giren_kisi", beklenen],
    ]);
  });
});

describe("E02 · alanın biçimi hatalı", () => {
  it("kimlik UUID değilse", () => {
    expect(kodlar({ ...gecerliKayit, katilimci_id: "12345" })).toEqual([
      ["katilimci_id", "E02"],
    ]);
  });

  it.each([["04.12.2026"], ["2026-12-4"], ["2026-12-04T10:00:00Z"]])(
    "tarih %s ise",
    (deger) => {
      expect(kodlar({ ...gecerliKayit, program_gunu: deger })).toEqual([
        ["program_gunu", "E02"],
      ]);
    },
  );

  it("metin beklenen alana sayı gelirse", () => {
    expect(kodlar({ ...gecerliKayit, giren_kisi: 42 })).toEqual([
      ["giren_kisi", "E02"],
    ]);
  });
});

describe("E03 · takvimde olmayan tarih", () => {
  it.each([["2026-02-30"], ["2026-13-01"], ["2026-04-31"], ["2025-02-29"]])(
    "%s",
    (deger) => {
      expect(kodlar({ ...gecerliKayit, program_gunu: deger })).toEqual([
        ["program_gunu", "E03"],
      ]);
    },
  );

  it("artık yılın 29 Şubat'ını kabul eder", () => {
    expect(kodlar({ ...gecerliKayit, program_gunu: "2028-02-29" })).toEqual([]);
  });
});

describe("E04 · izin verilmeyen değer", () => {
  it("listede olmayan değer", () => {
    expect(kodlar({ ...gecerliKayit, kaynak: "excel" })).toEqual([
      ["kaynak", "E04"],
    ]);
  });

  it("büyük/küçük harf farkını hata sayar", () => {
    expect(kodlar({ ...gecerliKayit, kaynak: "CSV" })).toEqual([
      ["kaynak", "E04"],
    ]);
  });

  it("baştaki ve sondaki boşluğu hata saymaz", () => {
    expect(kodlar({ ...gecerliKayit, kaynak: " csv " })).toEqual([]);
  });
});

describe("E05 · desteklenmeyen şema sürümü", () => {
  it("desteklenmeyen sürüm", () => {
    expect(kodlar({ ...gecerliKayit, sema_surumu: "2" })).toEqual([
      ["sema_surumu", "E05"],
    ]);
  });
});

describe("HATA_KODLARI", () => {
  it("her kodun boş olmayan bir mesajı var", () => {
    for (const mesaj of Object.values(HATA_KODLARI)) {
      expect(mesaj.length).toBeGreaterThan(0);
    }
  });
});
