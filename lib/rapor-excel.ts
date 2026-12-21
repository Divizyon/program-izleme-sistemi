import "server-only";

import ExcelJS from "exceljs";

import type { RaporDosyasi } from "@/lib/rapor-dosyasi";

// Raporlar · Excel dosyası · E9-T05 (US-9.1.3, US-9.2.3)
//
// RaporDosyasi modelinden gerçek .xlsx (exceljs; Selçuk, 17 Aralık). PDF
// (lib/rapor-pdf.ts) aynı modelden yazılır; ikisi aynı üst bilgiyi, notları,
// satırları ve değerleri taşır. Tek sayfa ("Rapor"), sırasıyla: başlık, üst
// bilgi, notlar, tablolar. Hücreler metindir: exceljs düz metni formül
// saymaz, "=" ile başlayan değer formül olarak çalışmaz.

export const EXCEL_MIME_TURU =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const SAYFA_ADI = "Rapor";

/** Dosyanın Excel baytları. */
export async function excelDosyasiUret(
  dosya: RaporDosyasi,
): Promise<Uint8Array> {
  const kitap = new ExcelJS.Workbook();
  kitap.creator = "Program İzleme Sistemi";
  const sayfa = kitap.addWorksheet(SAYFA_ADI);

  const baslik = sayfa.addRow([dosya.baslik]);
  baslik.font = { bold: true, size: 14 };
  sayfa.addRow([]);

  for (const [etiket, deger] of dosya.ustBilgi) {
    const satir = sayfa.addRow([etiket, deger]);
    satir.getCell(1).font = { bold: true };
  }

  if (dosya.notlar.length > 0) {
    sayfa.addRow([]);
    for (const not of dosya.notlar) sayfa.addRow([not]);
  }

  for (const tablo of dosya.tablolar) {
    sayfa.addRow([]);
    sayfa.addRow([tablo.baslik]).font = { bold: true, size: 12 };
    sayfa.addRow(tablo.sutunlar).font = { bold: true };
    for (const satir of tablo.satirlar) sayfa.addRow(satir);
  }

  // Sütun genişliği en uzun hücreye göre (başlık satırı hariç); çok uzun
  // metin sınırlanır.
  sayfa.columns.forEach((sutun) => {
    let enUzun = 10;
    sutun.eachCell?.({ includeEmpty: false }, (hucre, satirNo) => {
      if (satirNo === 1) return;
      enUzun = Math.max(enUzun, String(hucre.value ?? "").length + 2);
    });
    sutun.width = Math.min(enUzun, 60);
  });

  const baytlar = await kitap.xlsx.writeBuffer();
  return new Uint8Array(baytlar as ArrayBuffer);
}

/**
 * Excel'in ilk sayfasının hücreleri, metin olarak, satır satır (E9-T07:
 * arşivdeki raporun o günkü hali). Boş satırlar boş dizi olarak kalır;
 * düzen excelDosyasiUret'in yazdığı gibidir.
 */
export async function excelHucreleriniOku(
  baytlar: Uint8Array,
): Promise<string[][]> {
  const kitap = new ExcelJS.Workbook();
  await kitap.xlsx.load(
    baytlar.buffer.slice(
      baytlar.byteOffset,
      baytlar.byteOffset + baytlar.byteLength,
    ) as ArrayBuffer,
  );
  const sayfa = kitap.worksheets[0];
  if (!sayfa) return [];
  const satirlar: string[][] = [];
  for (let r = 1; r <= sayfa.rowCount; r++) {
    const satir = sayfa.getRow(r);
    const hucreler: string[] = [];
    for (let c = 1; c <= satir.cellCount; c++) {
      hucreler.push(satir.getCell(c).text ?? "");
    }
    satirlar.push(hucreler);
  }
  return satirlar;
}
