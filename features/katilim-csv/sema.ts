import { z } from "zod";

import { csvTarihi, izinliDeger, kimlik } from "@/lib/dogrulama";

// CSV ile toplu katılım yüklemenin satır şeması (T-1.4). Sütunlar task'taki
// gibi katılımcı, program günü ve durum. Doğrulama kuralları ve hata kodları
// lib/dogrulama.ts'ten gelir; şablon da bu şemanın sütunlarından üretilir.

/**
 * Katılım durumları: CSV'de ve ekranda yazıldığı hali → veritabanındaki kod.
 * Dört değer, 5 Aralık'ta PO kararıyla (Sıla Ergezen; AC-01.6 güncellenecek).
 * Kodlar izleme.attendance.status kısıtındaki değerlerle aynı.
 */
export const KATILIM_DURUMLARI = {
  Katıldı: "attended",
  Katılmadı: "absent",
  Mazeretli: "excused",
  Online: "online",
} as const;

export type KatilimDurumKodu =
  (typeof KATILIM_DURUMLARI)[keyof typeof KATILIM_DURUMLARI];

const DURUM_ETIKETLERI = Object.keys(KATILIM_DURUMLARI) as [
  keyof typeof KATILIM_DURUMLARI,
  ...(keyof typeof KATILIM_DURUMLARI)[],
];

/** Kaydedilen satırlara yazılacak şema sürümü (AC-01.3). */
export const KATILIM_CSV_SEMA_SURUMU = "1";

/**
 * Bir CSV satırı. Durum ekrandaki haliyle yazılır (büyük/küçük harf dahil);
 * listede yoksa E04. Doğrulanan satırda durum veritabanı koduna çevrilir.
 */
export const katilimCsvSemasi = z.object({
  katilimci_id: kimlik(),
  program_gunu: csvTarihi(),
  durum: izinliDeger(DURUM_ETIKETLERI).transform((e) => KATILIM_DURUMLARI[e]),
});

export type KatilimCsvSatiri = z.infer<typeof katilimCsvSemasi>;
