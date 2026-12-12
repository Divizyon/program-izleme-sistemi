import { YENILEME_METINLERI } from "@/lib/yenileme";

// ClickUp verisi güncellenemediğinde uyarı · E4-T08 (AC-17.1–17.5)
//
// ClickUp verisini gösteren ekranlarda, aktarım log'undaki son bitmiş ClickUp
// satırına (T-12.2) göre uyarı gösterilir. Yalnızca saatlik ve gece tam
// senkronu sayılır; webhook satırları karışmaz (lib/kaynak-durumu.ts ·
// SAYILAN_MODLAR). Hâlâ süren senkron (result boş) sayılmaz.
//   - Son satır başarısız → "ClickUp verisi güncellenemedi." Veri ekranda
//     kalır; son başarılı güncellemenin zamanı OrtakYenileme'de yazar.
//   - Kısmi başarılı → "x görev alınamadı." x, import_log.rejected'tır;
//     eşleşmeyen görevler reddedilmez, bu sayıya girmez (divizyon-veri
//     clickup/depo.ts · gorevIsle).
//   - Sonraki başarılı güncellemede uyarı kendiliğinden kalkar; elle yeniden
//     deneme yoktur.
// Katılım, Üretim ve Gelişim ekranları ClickUp verisi göstermez; bu uyarıyı
// kullanmaz. Veritabanı okuması lib/clickup-guncelleme-uyarisi-oku.ts'te.

export const CLICKUP_GUNCELLENEMEDI = "ClickUp verisi güncellenemedi.";

/** import_log satırından kullanılan alanlar. */
export interface ClickUpLogOzeti {
  result: string | null;
  rejected: number | null;
}

export type ClickUpUyarisi =
  | { tur: "yok" }
  | { tur: "basarisiz"; metin: string }
  | { tur: "kismi"; alinamayan: number; metin: string };

/** Kısmi güncellemenin metni; sayı bilinmiyorsa genel kısmi metni. */
export function alinamayanMetni(alinamayan: number): string {
  return alinamayan > 0
    ? `${alinamayan} görev alınamadı.`
    : YENILEME_METINLERI.kismi;
}

/** Son bitmiş ClickUp senkronunun log satırına göre uyarı. */
export function clickupUyarisi(
  son: ClickUpLogOzeti | null | undefined,
): ClickUpUyarisi {
  if (!son) return { tur: "yok" };
  if (son.result === "failed") {
    return { tur: "basarisiz", metin: CLICKUP_GUNCELLENEMEDI };
  }
  if (son.result === "partial") {
    const alinamayan = Math.max(0, son.rejected ?? 0);
    return { tur: "kismi", alinamayan, metin: alinamayanMetni(alinamayan) };
  }
  return { tur: "yok" };
}
