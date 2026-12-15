// Ürün hedefi · E6-T09 (F6.4 AC-01)
//
// Direktörlük program dönemi için hedefi ürün adedi olarak bir kez girer ve
// gerektiğinde günceller (PO, 14 Aralık: hedef program dönemi başına; iterasyon
// başına hedef kararı geçersiz). Program dönemi son iterasyonun bitişinde
// biter; Showcase günü sayılmaz. Program dönemi bitişik iterasyon zinciridir
// (lib/program-secimi.ts · programDonemleri); hedef zincirin ilk iterasyonunun
// kimliğiyle (izleme.product_targets.iteration_id) saklanır. Her değişiklik
// yeni satırdır; eski değer aynı program döneminin bir önceki satırıdır.
// Hedef–gerçekleşen (E6-T11) geçerli hedefi buradan alır. Kuralın yazılı hali
// docs/kurallar/urun-hedefi.md'de.
//
// Bu dosya saf mantıktır; veritabanı okuması lib/urun-hedefi-oku.ts'te.

import { z } from "zod";

import type { ProgramDonemi } from "./program-secimi";
import type { Rol } from "./yetki";

/** Hedef girilmemiş dönemde ekranda görünen metin. */
export const HEDEF_GIRILMEDI = "Hedef girilmedi";

export const URUN_HEDEFI_EN_AZ = 1;
/** Formda en çok 6 hane (999.999); veritabanında üst sınır yok. */
export const URUN_HEDEFI_EN_COK = 999_999;

/** Kabul edilen aralık, tr-TR biçiminde: "1 ile 999.999 arasında". */
export const URUN_HEDEFI_ARALIGI = `${URUN_HEDEFI_EN_AZ.toLocaleString("tr-TR")} ile ${URUN_HEDEFI_EN_COK.toLocaleString("tr-TR")} arasında`;

export const URUN_HEDEFI_UYARISI = `Ürün hedefi ${URUN_HEDEFI_ARALIGI} bir tam sayı olmalıdır.`;

/** Veritabanında ya da kodda tutulan hedef. */
export const urunHedefiSemasi = z
  .number({ error: URUN_HEDEFI_UYARISI })
  .int({ error: URUN_HEDEFI_UYARISI })
  .min(URUN_HEDEFI_EN_AZ, { error: URUN_HEDEFI_UYARISI })
  .max(URUN_HEDEFI_EN_COK, { error: URUN_HEDEFI_UYARISI });

export type UrunHedefi = z.infer<typeof urunHedefiSemasi>;

/**
 * Formdan gelen metin. Yalnızca rakamlardan oluşan değer kabul edilir:
 * boş, "-3", "0", "2,5", "2.5", "1e2" ve harf reddedilir. Baştaki ve sondaki
 * boşluklar yok sayılır.
 */
export const urunHedefiFormSemasi = z
  .string({ error: URUN_HEDEFI_UYARISI })
  .trim()
  .regex(/^\d{1,6}$/, { error: URUN_HEDEFI_UYARISI })
  .transform(Number)
  .pipe(urunHedefiSemasi);

/** Formdaki program dönemi anahtarı (ilk iterasyonun ortak.iterations.id'si). */
export const programAnahtariSemasi = z
  .string()
  .trim()
  .regex(/^\d{1,18}$/)
  .transform(Number)
  .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

export type HedefDogrulama =
  { basarili: true; deger: UrunHedefi } | { basarili: false; uyari: string };

/** Formdaki hedefi doğrular; hatada ekranda gösterilecek uyarıyı döner. */
export function urunHedefiDogrula(girdi: unknown): HedefDogrulama {
  const sonuc = urunHedefiFormSemasi.safeParse(girdi);
  return sonuc.success
    ? { basarili: true, deger: sonuc.data }
    : { basarili: false, uyari: URUN_HEDEFI_UYARISI };
}

/** Hedefi yalnızca Direktörlük (`direktor`, tek rol) girer ve günceller. */
export function urunHedefiniDuzenleyebilir(rol: Rol | null): boolean {
  return rol === "direktor";
}

/** izleme.product_targets satırı (okunan kolonlar). */
export interface HedefSatiri {
  id: number;
  value: number;
  set_by: string;
  set_at: string;
}

/** Değişiklik geçmişinin bir satırı: kim, ne zaman, eski ve yeni değer. */
export interface HedefDegisikligi {
  id: number;
  kisiId: string;
  zaman: string;
  /** İlk girişte null. */
  eski: UrunHedefi | null;
  yeni: UrunHedefi;
}

/**
 * Satırları giriş sırasına dizer: set_at, eşitse id (critical_thresholds ile
 * aynı kural). Değeri bozuk satır (kısıt dışı) atlanır.
 */
function siraliGecerliSatirlar(satirlar: readonly HedefSatiri[]) {
  return satirlar
    .filter((s) => urunHedefiSemasi.safeParse(s.value).success)
    .toSorted(
      (a, b) =>
        new Date(a.set_at).getTime() - new Date(b.set_at).getTime() ||
        a.id - b.id,
    );
}

/** Program döneminin değişiklik geçmişi, en yeni değişiklik başta. */
export function hedefGecmisi(
  satirlar: readonly HedefSatiri[],
): HedefDegisikligi[] {
  const sirali = siraliGecerliSatirlar(satirlar);
  return sirali
    .map((s, i) => ({
      id: s.id,
      kisiId: s.set_by,
      zaman: s.set_at,
      eski: i === 0 ? null : sirali[i - 1].value,
      yeni: s.value,
    }))
    .reverse();
}

/** Program döneminin geçerli hedefi: en son satır. Hedef girilmemişse null. */
export function gecerliUrunHedefi(
  satirlar: readonly HedefSatiri[],
): UrunHedefi | null {
  const sirali = siraliGecerliSatirlar(satirlar);
  return sirali.at(-1)?.value ?? null;
}

/** Hedefin ekrandaki metni: "12 ürün" ya da "Hedef girilmedi". */
export function hedefMetni(hedef: UrunHedefi | null): string {
  return hedef === null ? HEDEF_GIRILMEDI : `${hedef} ürün`;
}

/**
 * Adresteki ?program= değerinden program dönemini seçer (anahtar: ilk
 * iterasyonun kimliği). Bilinmeyen ya da boşsa bugünkü program dönemi
 * (guncelProgramDonemi), o da yoksa listedeki ilk (en yeni) dönem. Hiç dönem
 * yoksa null.
 */
export function programSec(
  deger: string | string[] | undefined,
  programlar: readonly ProgramDonemi[],
  guncel: ProgramDonemi | null,
): ProgramDonemi | null {
  const tek = Array.isArray(deger) ? deger[0] : deger;
  return (
    programlar.find((p) => String(p.anahtar) === tek) ??
    (guncel && programlar.find((p) => p.anahtar === guncel.anahtar)) ??
    programlar[0] ??
    null
  );
}

/** Program döneminin adı: "İterasyon 1 – İterasyon 4"; tek dönemse onun adı. */
export function programDonemiAdi(program: ProgramDonemi): string {
  const ilk = program.donemler[0].ad;
  const son = program.donemler[program.donemler.length - 1].ad;
  return program.donemler.length === 1 ? ilk : `${ilk} – ${son}`;
}
