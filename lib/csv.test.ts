import { describe, expect, it } from "vitest";
import { z } from "zod";

import { csvDogrula, csvMetniniCoz, csvOku, csvSablonu } from "./csv";
import { csvTarihi, izinliDeger, kimlik, tarih } from "./dogrulama";

// Testlerde kullanılan örnek şema; gerçek katılım şeması değildir.
const ornekSema = z.object({
  katilimci_id: kimlik(),
  program_gunu: tarih(),
  durum: izinliDeger(["a", "b", "c"]),
});

const ID = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("csvMetniniCoz", () => {
  const TURKCE = "ad;soyad\nIşıl;Güneş\nİsmail;Çağdaş\nÖzgür;Uğur\n";

  it("UTF-8 dosyayı olduğu gibi okur", () => {
    expect(csvMetniniCoz(new TextEncoder().encode(TURKCE))).toBe(TURKCE);
  });

  it("Excel'in Windows-1254 dosyasındaki Türkçe harfleri bozmaz", () => {
    // ı ş ğ İ Ş Ğ ü ö ç Ü Ö Ç harflerinin Windows-1254 baytları
    const baytlar = new Uint8Array([
      0xfd, 0xfe, 0xf0, 0xdd, 0xde, 0xd0, 0xfc, 0xf6, 0xe7, 0xdc, 0xd6, 0xc7,
    ]);
    expect(csvMetniniCoz(baytlar)).toBe("ışğİŞĞüöçÜÖÇ");
  });

  it("Windows-1254 dosya csvOku ile satırlara ayrılır", () => {
    // "ad;şehir\nAyşe;Iğdır" Windows-1254 olarak
    const baytlar = new Uint8Array([
      0x61, 0x64, 0x3b, 0xfe, 0x65, 0x68, 0x69, 0x72, 0x0a, 0x41, 0x79, 0xfe,
      0x65, 0x3b, 0x49, 0xf0, 0x64, 0xfd, 0x72,
    ]);
    expect(csvOku(csvMetniniCoz(baytlar))).toEqual([
      { satir: 1, degerler: ["ad", "şehir"] },
      { satir: 2, degerler: ["Ayşe", "Iğdır"] },
    ]);
  });

  it("BOM'lu UTF-8 dosyada BOM'u csvOku atar", () => {
    const baytlar = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode("ad;şehir\nAyşe;Iğdır"),
    ]);
    expect(csvOku(csvMetniniCoz(baytlar))?.[0].degerler).toEqual([
      "ad",
      "şehir",
    ]);
  });

  it("ArrayBuffer da kabul eder", () => {
    const baytlar = new TextEncoder().encode(TURKCE);
    expect(csvMetniniCoz(baytlar.buffer)).toBe(TURKCE);
  });
});

describe("csvOku", () => {
  it("virgülle ayrılmış satırları okur", () => {
    expect(csvOku("a,b\n1,2\n")).toEqual([
      { satir: 1, degerler: ["a", "b"] },
      { satir: 2, degerler: ["1", "2"] },
    ]);
  });

  it("Türkçe Excel'in noktalı virgülünü başlıktan tanır", () => {
    expect(csvOku("a;b\r\n1,5;2\r\n")).toEqual([
      { satir: 1, degerler: ["a", "b"] },
      { satir: 2, degerler: ["1,5", "2"] },
    ]);
  });

  it('tırnaklı alanı, "" kaçışını ve alan içi satır sonunu okur', () => {
    expect(csvOku('a,b\n"x, y","dedi ""merhaba""\nikinci satır"\n3,4')).toEqual(
      [
        { satir: 1, degerler: ["a", "b"] },
        { satir: 2, degerler: ["x, y", 'dedi "merhaba"\nikinci satır'] },
        { satir: 4, degerler: ["3", "4"] },
      ],
    );
  });

  it("baştaki BOM'u atar", () => {
    expect(csvOku("﻿a,b\n1,2")?.[0].degerler).toEqual(["a", "b"]);
  });

  it("boş satırları atlar ama satır numarasını korur", () => {
    expect(csvOku("a\n\n1\n\n\n2\n")).toEqual([
      { satir: 1, degerler: ["a"] },
      { satir: 3, degerler: ["1"] },
      { satir: 6, degerler: ["2"] },
    ]);
  });

  it("kapanmamış tırnakta null döner", () => {
    expect(csvOku('a,b\n"kapanmadı,2')).toBeNull();
  });
});

describe("csvSablonu", () => {
  it("şemanın alanlarını başlık satırı olarak yazar", () => {
    expect(csvSablonu(ornekSema)).toBe("katilimci_id,program_gunu,durum\r\n");
  });
});

describe("csvDogrula", () => {
  it("10 satırın 2'si hatalıysa 8 satırı kabul eder, raporda 2 satır gösterir", () => {
    const satirlar = Array.from({ length: 10 }, (_, i) => {
      const n = i + 1;
      if (n === 4) return `${ID(n)},2026-02-30,a`; // E03
      if (n === 9) return `${ID(n)},2026-12-04,x`; // E04
      return `${ID(n)},2026-12-04,b`;
    });
    const metin = ["katilimci_id,program_gunu,durum", ...satirlar].join("\n");

    const sonuc = csvDogrula(ornekSema, metin);

    expect(sonuc.basarili).toBe(true);
    if (!sonuc.basarili) return;
    expect(sonuc.gecerliSatirlar).toHaveLength(8);
    expect(sonuc.reddedilenSatirSayisi).toBe(2);
    expect(sonuc.hatalar).toEqual([
      {
        satir: 5,
        alan: "program_gunu",
        kod: "E03",
        mesaj: "Takvimde olmayan tarih",
      },
      { satir: 10, alan: "durum", kod: "E04", mesaj: "İzin verilmeyen değer" },
    ]);
    expect(sonuc.gecerliSatirlar.map((s) => s.satir)).toEqual([
      2, 3, 4, 6, 7, 8, 9, 11,
    ]);
  });

  it("Excel'in Türkçe tarihini çevirir; geçersiz tarihli satırı numarasıyla reddeder", () => {
    const sema = z.object({
      katilimci_id: kimlik(),
      program_gunu: csvTarihi(),
    });
    const metin = [
      "katilimci_id;program_gunu",
      `${ID(1)};2026-12-05`,
      `${ID(2)};05.12.2026`,
      `${ID(3)};31.02.2026`,
      `${ID(4)};5/12/2026`,
      `${ID(5)};12-05-2026`,
    ].join("\r\n");

    const sonuc = csvDogrula(sema, metin);

    expect(sonuc.basarili).toBe(true);
    if (!sonuc.basarili) return;
    expect(sonuc.gecerliSatirlar).toEqual([
      { satir: 2, veri: { katilimci_id: ID(1), program_gunu: "2026-12-05" } },
      { satir: 3, veri: { katilimci_id: ID(2), program_gunu: "2026-12-05" } },
      { satir: 5, veri: { katilimci_id: ID(4), program_gunu: "2026-12-05" } },
    ]);
    expect(sonuc.hatalar).toEqual([
      {
        satir: 4,
        alan: "program_gunu",
        kod: "E03",
        mesaj: "Takvimde olmayan tarih",
      },
      {
        satir: 6,
        alan: "program_gunu",
        kod: "E02",
        mesaj: "Alanın biçimi hatalı",
      },
    ]);
  });

  it("bir satırdaki bütün hataları raporlar, satırı bir kez sayar", () => {
    const sonuc = csvDogrula(
      ornekSema,
      "katilimci_id,program_gunu,durum\n123,,x\n",
    );
    expect(sonuc.basarili && sonuc.reddedilenSatirSayisi).toBe(1);
    expect(sonuc.hatalar.map((h) => [h.satir, h.alan, h.kod])).toEqual([
      [2, "katilimci_id", "E02"],
      [2, "program_gunu", "E01"],
      [2, "durum", "E04"],
    ]);
  });

  it("sütun sırası farklı olabilir, fazladan sütun yok sayılır", () => {
    const sonuc = csvDogrula(
      ornekSema,
      `not,durum,program_gunu,katilimci_id\nserbest,c,2026-12-04,${ID(1)}`,
    );
    expect(sonuc.basarili && sonuc.gecerliSatirlar).toEqual([
      {
        satir: 2,
        veri: { katilimci_id: ID(1), program_gunu: "2026-12-04", durum: "c" },
      },
    ]);
  });

  it("başlıktaki boşlukları yok sayar", () => {
    const sonuc = csvDogrula(
      ornekSema,
      ` katilimci_id , program_gunu , durum \n${ID(1)},2026-12-04,a`,
    );
    expect(sonuc.basarili && sonuc.gecerliSatirlar).toHaveLength(1);
  });

  it("E06 · sütun sayısı başlıkla uyuşmayan satırı reddeder", () => {
    const sonuc = csvDogrula(
      ornekSema,
      `katilimci_id,program_gunu,durum\n${ID(1)},2026-12-04\n${ID(2)},2026-12-04,a`,
    );
    expect(sonuc.basarili && sonuc.gecerliSatirlar).toHaveLength(1);
    expect(sonuc.hatalar.map((h) => [h.satir, h.kod])).toEqual([[2, "E06"]]);
  });

  it("E07 · başlıkta eksik sütun varsa hiçbir satırı işlemez", () => {
    const sonuc = csvDogrula(ornekSema, `katilimci_id,durum\n${ID(1)},a`);
    expect(sonuc).toEqual({
      basarili: false,
      hatalar: [
        {
          satir: 1,
          alan: "program_gunu",
          kod: "E07",
          mesaj: "Başlıkta zorunlu sütun eksik",
        },
      ],
    });
  });

  it("E07 · boş dosya", () => {
    expect(csvDogrula(ornekSema, "").hatalar.map((h) => h.kod)).toEqual([
      "E07",
    ]);
  });

  it("E08 · okunamayan dosya (kapanmamış tırnak)", () => {
    const sonuc = csvDogrula(
      ornekSema,
      `katilimci_id,program_gunu,durum\n"${ID(1)},2026-12-04,a`,
    );
    expect(sonuc.basarili).toBe(false);
    expect(sonuc.hatalar.map((h) => h.kod)).toEqual(["E08"]);
  });
});
