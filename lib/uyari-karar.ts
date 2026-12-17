import { z } from "zod";

import { istanbulGunu, type Gun } from "@/lib/devam";

// Uyarının karar notu ve karar durumu · E7-T07 (AC-08.1–08.5, 09.1–09.5)
//
// Kayıt divizyon-veri#259'da (izleme.alerts): decision_note (yalnız son hali),
// decision_note_by (en son ekleyen ya da düzenleyen), decision_note_at,
// decision_status (pending / decided, nottan türetilir). Boş not tabloda da
// reddedilir (btrim(decision_note) <> ''). Kapanan uyarıya da not yazılır;
// tetikleyici kapanan uyarıda yalnız karar notunun değişmesine izin verir.
//
// Burada saf kurallar durur: notun doğrulanması, karar alınmamış açık uyarı
// sayısı ve başka epiclere verilen sayılar:
//   - Epic 6 kontrol listesi: kararAlindiMi (uyarılar uyarilariOku'dan,
//     kararDurumu alanıyla gelir).
//   - Epic 9 sprint özeti: sprintUyariSayilari, yalnız iki sayı; not metni ve
//     kişi adı verilmez.

/** Notun en uzun hali (karakter). Kartta sınır yok; ekranda okunur kalsın diye. */
export const KARAR_NOTU_EN_UZUN = 2000;

export const KARAR_NOTU_METINLERI = {
  bos: "Boş not kaydedilmez.",
  uzun: `Not en çok ${KARAR_NOTU_EN_UZUN} karakter olabilir.`,
} as const;

/** Formdan gelen not: baştaki ve sondaki boşluk atılır; boşsa reddedilir. */
export const kararNotuSemasi = z
  .string({ error: KARAR_NOTU_METINLERI.bos })
  .trim()
  .min(1, { error: KARAR_NOTU_METINLERI.bos })
  .max(KARAR_NOTU_EN_UZUN, { error: KARAR_NOTU_METINLERI.uzun });

/** Formdan gelen uyarı kimliği (izleme.alerts.id). */
export const uyariKimligiSemasi = z.coerce.number().int().positive();

export type KararDurumu = "pending" | "decided";

/** Karar alındı mı? Notu olan uyarı "Karar alındı" (Epic 6 kontrol listesi). */
export function kararAlindiMi(u: { kararDurumu: KararDurumu }): boolean {
  return u.kararDurumu === "decided";
}

/** Uyarılar ekranındaki sayı: karar alınmamış açık uyarılar. */
export function kararBekleyenAcikSayisi(
  uyarilar: readonly { kapanma: unknown; kararDurumu: KararDurumu }[],
): number {
  return uyarilar.filter((u) => u.kapanma === null && !kararAlindiMi(u)).length;
}

/**
 * Epic 9 sprint özeti: sprintte oluşan uyarı sayısı ve bunlardan karar
 * alınanların sayısı. Oluşan = ilk görülme günü (Türkiye) sprintin
 * başlangıcı ile bitişi arasında (ikisi dahil); açık ya da kapanmış fark
 * etmez. Not metni ve kişi adı verilmez.
 */
export function sprintUyariSayilari(
  uyarilar: readonly { ilkGorulme: string; kararDurumu: KararDurumu }[],
  sprint: { baslangic: Gun; bitis: Gun },
): { olusan: number; kararAlinan: number } {
  let olusan = 0;
  let kararAlinan = 0;
  for (const u of uyarilar) {
    const an = new Date(u.ilkGorulme);
    if (Number.isNaN(an.getTime())) continue;
    const gun = istanbulGunu(an);
    if (gun < sprint.baslangic || gun > sprint.bitis) continue;
    olusan++;
    if (kararAlindiMi(u)) kararAlinan++;
  }
  return { olusan, kararAlinan };
}
