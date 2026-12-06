import { z } from "zod";

import { izinliDeger, kimlik, tamSayiKimlik } from "@/lib/dogrulama";

// CSV ile toplu katılım yüklemenin satır şeması (T-1.4). Sütunlar katılımcı,
// etkinlik ve durum: katılım etkinlik bazında tutulur (PO, Sıla Ergezen,
// 6 Aralık 12:45). Program günü etkinlikten alınır. Doğrulama kuralları ve hata kodları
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

/**
 * Kaydedilen satırlara yazılacak şema sürümü (AC-01.3). 1: katılımcı + gün,
 * 2: katılımcı + etkinlik.
 */
export const KATILIM_CSV_SEMA_SURUMU = "2";

/**
 * Katılım girilebilen etkinlik türleri (ortak.events.kind). Hangi türlerin
 * sayılacağı PO'da açık; karar gelene kadar hepsi kabul edilir. Kural yalnız
 * burada durur.
 */
export const KATILIM_ETKINLIK_TURLERI: ReadonlySet<string> = new Set([
  "program_gunu",
  "ders",
  "demo",
  "toplanti",
  "diger",
]);

/**
 * Bir CSV satırı. Durum ekrandaki haliyle yazılır (büyük/küçük harf dahil);
 * listede yoksa E04. Doğrulanan satırda durum veritabanı koduna çevrilir.
 */
export const katilimCsvSemasi = z.object({
  katilimci_id: kimlik(),
  etkinlik_id: tamSayiKimlik(),
  durum: izinliDeger(DURUM_ETIKETLERI).transform((e) => KATILIM_DURUMLARI[e]),
});

export type KatilimCsvSatiri = z.infer<typeof katilimCsvSemasi>;
