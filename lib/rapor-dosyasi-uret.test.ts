import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { aylikRaporDosyasi, sprintOzetiDosyasi } from "./rapor-dosyasi";
import { raporDosyasiUret } from "./rapor-dosyasi-uret";
import { EXCEL_MIME_TURU } from "./rapor-excel";
import { PDF_MIME_TURU, satiraSar, sutunGenislikleri } from "./rapor-pdf";

const tr = (s: string) => new Date(`${s}+03:00`);

const ustBilgi = {
  programAdi: "Yazılım Gelişim Programı 2026",
  alinmaAni: tr("2026-12-16T21:05:00"),
  veriGuncellenme: tr("2026-12-16T20:15:00"),
  direktorAdi: "Örnek Direktör",
};

const aylik = (gostergeSayisi = 2) =>
  aylikRaporDosyasi({
    ustBilgi: {
      ...ustBilgi,
      donem: { tur: "ay", ay: "2026-12", ad: "Aralık 2026" },
    },
    gostergeler: Array.from({ length: gostergeSayisi }, (_, i) => ({
      ad: i === 1 ? "Talep sayısı" : `Gösterge ${i + 1} · ğüşiöç İĞÜŞÖÇ`,
      deger: i === 1 ? "Veri yok" : "%82",
      birim: i === 1 ? "adet" : "%",
      kaynak: "gunluk.pizle_gunluk_katilim_v1",
      aciklama: "",
      degisim: "",
    })),
    notlar: [
      "Ay tamamlanmadı · Verinin tarihi: 16.12.2026 20:15",
      "Şu göstergeler için veri yok: Talep sayısı.",
    ],
  });

/** Excel'in ilk sayfasındaki dolu satırlar, hücreler metin. */
async function excelSatirlari(baytlar: Uint8Array): Promise<string[][]> {
  const kitap = new ExcelJS.Workbook();
  await kitap.xlsx.load(
    baytlar.buffer.slice(
      baytlar.byteOffset,
      baytlar.byteOffset + baytlar.byteLength,
    ) as ArrayBuffer,
  );
  const satirlar: string[][] = [];
  kitap.worksheets[0]!.eachRow((satir) => {
    const hucreler = (satir.values as unknown[])
      .slice(1)
      .map((v) => String(v ?? ""));
    satirlar.push(hucreler);
  });
  return satirlar;
}

describe("Excel", () => {
  it("başlık, üst bilgi, notlar ve tablo satırları modeldeki sırayla", async () => {
    const dosya = aylik();
    const sonuc = await raporDosyasiUret(dosya, "xlsx");
    expect(sonuc.dosyaAdi).toBe("aylik-gosterge-raporu-2026-12.xlsx");
    expect(sonuc.mimeTuru).toBe(EXCEL_MIME_TURU);

    const satirlar = await excelSatirlari(sonuc.baytlar);
    expect(satirlar).toEqual([
      [dosya.baslik],
      ...dosya.ustBilgi.map(([e, d]) => [e, d]),
      ...dosya.notlar.map((n) => [n]),
      ["Göstergeler"],
      dosya.tablolar[0]!.sutunlar,
      ...dosya.tablolar[0]!.satirlar,
    ]);
  });

  it("'=' ile başlayan değer formül olmaz, metin kalır", async () => {
    const dosya = aylik();
    dosya.tablolar[0]!.satirlar[0]![0] = '=HYPERLINK("x")';
    const { baytlar } = await raporDosyasiUret(dosya, "xlsx");
    const kitap = new ExcelJS.Workbook();
    await kitap.xlsx.load(
      baytlar.buffer.slice(
        baytlar.byteOffset,
        baytlar.byteOffset + baytlar.byteLength,
      ) as ArrayBuffer,
    );
    let bulundu = false;
    kitap.worksheets[0]!.eachRow((satir) => {
      satir.eachCell((hucre) => {
        if (hucre.value === '=HYPERLINK("x")') {
          bulundu = true;
          expect(hucre.type).toBe(ExcelJS.ValueType.String);
        }
      });
    });
    expect(bulundu).toBe(true);
  });

  it("sprint özetinde bölümler ve ekip kırılımı ayrı tablolar", async () => {
    const dosya = sprintOzetiDosyasi({
      ustBilgi: {
        ...ustBilgi,
        donem: {
          tur: "sprint",
          ad: "Sprint 4",
          baslangic: "2026-12-07",
          bitis: "2026-12-20",
        },
      },
      bolumler: [{ baslik: "İşler", satirlar: [["Planlanan iş", "42"]] }],
      ekipler: [
        { ekip: "Ekip A", planlanan: "10", tamamlanan: "7", bekleyen: "3" },
      ],
      notlar: ["Sprint devam ediyor · Verinin tarihi: 16.12.2026 20:15"],
    });
    const sonuc = await raporDosyasiUret(dosya, "xlsx");
    expect(sonuc.dosyaAdi).toBe("sprint-ozeti-sprint-4.xlsx");
    const satirlar = await excelSatirlari(sonuc.baytlar);
    expect(satirlar).toContainEqual(["İşler"]);
    expect(satirlar).toContainEqual(["Planlanan iş", "42"]);
    expect(satirlar).toContainEqual(["Ekip kırılımı"]);
    expect(satirlar).toContainEqual(["Ekip A", "10", "7", "3"]);
  });
});

describe("PDF", () => {
  it("Türkçe harflerle üretilir; başlık ve tek sayfa", async () => {
    const dosya = aylik();
    const sonuc = await raporDosyasiUret(dosya, "pdf");
    expect(sonuc.dosyaAdi).toBe("aylik-gosterge-raporu-2026-12.pdf");
    expect(sonuc.mimeTuru).toBe(PDF_MIME_TURU);
    const belge = await PDFDocument.load(sonuc.baytlar);
    expect(belge.getTitle()).toBe(dosya.baslik);
    expect(belge.getPageCount()).toBe(1);
  });

  it("sığmayan tablo yeni sayfada sürer", async () => {
    const { baytlar } = await raporDosyasiUret(aylik(120), "pdf");
    const belge = await PDFDocument.load(baytlar);
    expect(belge.getPageCount()).toBeGreaterThan(1);
  });
});

describe("satiraSar", () => {
  const olc = (p: string) => p.length;

  it("sözcükleri genişliğe göre böler", () => {
    expect(satiraSar("bir iki üç dört", 7, olc)).toEqual([
      "bir iki",
      "üç dört",
    ]);
  });

  it("tek başına sığmayan sözcük harf harf bölünür", () => {
    expect(satiraSar("abcdefghij", 4, olc)).toEqual(["abcd", "efgh", "ij"]);
  });

  it("boş metin tek boş satır", () => {
    expect(satiraSar("", 10, olc)).toEqual([""]);
  });
});

describe("sutunGenislikleri", () => {
  it("toplam her zaman içerik eni", () => {
    for (const dogal of [
      [50, 60],
      [400, 400, 400],
      [10, 900],
    ]) {
      const enler = sutunGenislikleri(dogal, 500);
      expect(enler.reduce((a, b) => a + b, 0)).toBeCloseTo(500);
    }
  });

  it("daraltmada kısa sütun doğal enini korur, uzun sütun kalanı alır", () => {
    expect(sutunGenislikleri([40, 2000], 500)).toEqual([40, 460]);
  });

  it("daraltmada uzun sütunlar kalan eni eşit paylaşır", () => {
    expect(sutunGenislikleri([300, 60, 900, 50], 500)).toEqual([
      195, 60, 195, 50,
    ]);
  });
});
