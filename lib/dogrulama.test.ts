import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  clickupGorevSemasi,
  csvTarihi,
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

describe("csvTarihi · Türkçe tarih biçimleri", () => {
  const sema = z.object({ program_gunu: csvTarihi() });
  const sonuc = (deger: unknown) => dogrula(sema, { program_gunu: deger });

  it.each([
    ["2026-12-05"],
    ["05.12.2026"],
    ["5.12.2026"],
    ["05/12/2026"],
    ["5/12/2026"],
    [" 05.12.2026 "],
  ])("%s → 2026-12-05", (deger) => {
    expect(sonuc(deger)).toEqual({
      basarili: true,
      veri: { program_gunu: "2026-12-05" },
    });
  });

  it("noktalı ve eğik çizgili biçimi her zaman gün.ay.yıl okur", () => {
    expect(sonuc("03.04.2026")).toMatchObject({
      veri: { program_gunu: "2026-04-03" },
    });
    expect(sonuc("3/4/2026")).toMatchObject({
      veri: { program_gunu: "2026-04-03" },
    });
  });

  it.each([["31.02.2026"], ["29/02/2025"], ["5.13.2026"], ["00.12.2026"]])(
    "takvimde olmayan %s E03 verir",
    (deger) => {
      expect(sonuc(deger)).toMatchObject({
        basarili: false,
        hatalar: [{ alan: "program_gunu", kod: "E03" }],
      });
    },
  );

  it.each([
    ["05.12.26"],
    ["05-12-2026"],
    ["05.12/2026"],
    ["2026/12/05"],
    ["2026.12.05"],
    ["005.12.2026"],
    ["5 Aralık 2026"],
    ["2026-12-5"],
  ])("tanınmayan biçim %s E02 verir", (deger) => {
    expect(sonuc(deger)).toMatchObject({
      basarili: false,
      hatalar: [{ alan: "program_gunu", kod: "E02" }],
    });
  });

  it("boşsa E01 verir", () => {
    expect(sonuc("")).toMatchObject({
      basarili: false,
      hatalar: [{ alan: "program_gunu", kod: "E01" }],
    });
  });

  it("tarih() Türkçe biçimi kabul etmez (yalnızca CSV'de çevrilir)", () => {
    expect(
      dogrula(z.object({ program_gunu: tarih() }), {
        program_gunu: "05.12.2026",
      }),
    ).toMatchObject({ basarili: false, hatalar: [{ kod: "E02" }] });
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

describe("clickupGorevSemasi · T-11.1", () => {
  const gorevHatalari = (girdi: unknown) => {
    const sonuc = dogrula(clickupGorevSemasi, girdi);
    return sonuc.basarili ? [] : sonuc.hatalar.map((h) => [h.alan, h.kod]);
  };

  it("kimliği ve adı olan görevi kabul eder, diğer alanları korur", () => {
    const sonuc = dogrula(clickupGorevSemasi, {
      id: "86c1abcde",
      name: "  Giriş ekranını yap  ",
      status: { status: "in progress" },
    });
    expect(sonuc).toEqual({
      basarili: true,
      veri: {
        id: "86c1abcde",
        name: "Giriş ekranını yap",
        status: { status: "in progress" },
      },
    });
  });

  describe("E09 · görev kimliği eksik", () => {
    it.each([[undefined], [""], ["   "]])("kimlik %j ise", (id) => {
      expect(gorevHatalari({ id, name: "Görev" })).toEqual([["id", "E09"]]);
    });

    it("kimlik alanı hiç yoksa", () => {
      expect(gorevHatalari({ name: "Görev" })).toEqual([["id", "E09"]]);
    });

    it("mesajı sabit", () => {
      const sonuc = dogrula(clickupGorevSemasi, { name: "Görev" });
      expect(!sonuc.basarili && sonuc.hatalar[0].mesaj).toBe(
        "Görev kimliği eksik",
      );
    });
  });

  describe("E10 · görev adı eksik", () => {
    it.each([[undefined], [""], ["   "]])("ad %j ise", (name) => {
      expect(gorevHatalari({ id: "86c1abcde", name })).toEqual([
        ["name", "E10"],
      ]);
    });

    it("ad alanı hiç yoksa", () => {
      expect(gorevHatalari({ id: "86c1abcde" })).toEqual([["name", "E10"]]);
    });

    it("mesajı sabit", () => {
      const sonuc = dogrula(clickupGorevSemasi, { id: "86c1abcde" });
      expect(!sonuc.basarili && sonuc.hatalar[0].mesaj).toBe("Görev adı eksik");
    });
  });

  it("kimlik ve ad ikisi de yoksa iki hatayı birlikte döner", () => {
    expect(gorevHatalari({})).toEqual([
      ["id", "E09"],
      ["name", "E10"],
    ]);
  });

  it("kimlik ya da ad metin değilse E02 döner", () => {
    expect(gorevHatalari({ id: 123, name: ["Görev"] })).toEqual([
      ["id", "E02"],
      ["name", "E02"],
    ]);
  });

  it("zorunluMetin varsayılan olarak E01 dönmeye devam eder", () => {
    expect(dogrula(z.object({ a: zorunluMetin() }), {})).toMatchObject({
      hatalar: [{ alan: "a", kod: "E01" }],
    });
  });
});
