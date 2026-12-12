// Ürün hedefi · E6-T09 (F6.4 AC-01)
//
// Direktörlük program dönemi için hedefi ürün adedi olarak girer ve günceller.
// Her değişiklik izleme.product_targets'a yeni satır olarak eklenir; eski değer
// aynı dönemin bir önceki satırıdır. Hedef–gerçekleşen (E6-T11) geçerli hedefi
// buradan alır. Kuralın yazılı hali docs/kurallar/urun-hedefi.md'de.
//
// Bu dosya saf mantıktır; veritabanı okuması lib/urun-hedefi-oku.ts'te.

import { z } from "zod";

import { guncelProgram, type Program } from "./program-secimi";
import type { Gun } from "./devam";
import type { Rol } from "./yetki";

/** Hedef girilmemiş dönemde ekranda görünen metin. */
export const HEDEF_GIRILMEDI = "Hedef girilmedi";

export const URUN_HEDEFI_EN_AZ = 1;
/** Formda en çok 6 hane (999 999); veritabanında üst sınır yok. */
export const URUN_HEDEFI_EN_COK = 999_999;

export const URUN_HEDEFI_UYARISI = `Ürün hedefi ${URUN_HEDEFI_EN_AZ} veya daha büyük bir tam sayı olmalıdır.`;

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

/** Formdaki dönem kimliği (ortak.iterations.id). */
export const donemKimligiSemasi = z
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

/** Dönemin değişiklik geçmişi, en yeni değişiklik başta. */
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

/** Dönemin geçerli hedefi: en son satır. Hedef girilmemişse null. */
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
 * Adresteki ?donem= değerinden dönemi seçer. Geçerli bir dönem kimliği
 * değilse bugünkü dönem (guncelProgram). Dönem yoksa null.
 */
export function donemSec(
  deger: string | string[] | undefined,
  donemler: readonly Program[],
  bugun: Gun,
): Program | null {
  const tek = Array.isArray(deger) ? deger[0] : deger;
  const secilen = donemler.find((d) => String(d.id) === tek);
  return secilen ?? guncelProgram(donemler, bugun);
}
