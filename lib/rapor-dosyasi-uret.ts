import "server-only";

import {
  tamDosyaAdi,
  type DosyaBicimi,
  type RaporDosyasi,
} from "@/lib/rapor-dosyasi";
import { EXCEL_MIME_TURU, excelDosyasiUret } from "@/lib/rapor-excel";
import { PDF_MIME_TURU, pdfDosyasiUret } from "@/lib/rapor-pdf";

// Raporlar · dosya üretimi · E9-T05. Tek giriş: model ve biçim; Excel ve PDF
// aynı modelden yazılır. Hata fırlatırsa dosya yoktur; çağıran hata mesajı
// gösterir ve arşive kayıt eklemez (E9-T06).

export interface UretilenRaporDosyasi {
  /** Uzantılı dosya adı: "aylik-gosterge-raporu-2026-12.xlsx". */
  dosyaAdi: string;
  mimeTuru: string;
  baytlar: Uint8Array;
}

export async function raporDosyasiUret(
  dosya: RaporDosyasi,
  bicim: DosyaBicimi,
): Promise<UretilenRaporDosyasi> {
  const baytlar =
    bicim === "xlsx"
      ? await excelDosyasiUret(dosya)
      : await pdfDosyasiUret(dosya);
  if (baytlar.byteLength === 0) throw new Error("Rapor dosyası boş üretildi");
  return {
    dosyaAdi: tamDosyaAdi(dosya, bicim),
    mimeTuru: bicim === "xlsx" ? EXCEL_MIME_TURU : PDF_MIME_TURU,
    baytlar,
  };
}
