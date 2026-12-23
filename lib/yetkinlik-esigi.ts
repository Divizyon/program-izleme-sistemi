import { z } from "zod";

import type { YetkinlikEsigi } from "@/lib/ilerleme-isareti";
import type { Rol } from "@/lib/yetki";
import { yetkinlikAdi } from "@/lib/yetkinlik-adlari";

// "İlerleme yok" eşikleri · E5-T06 (US-5.4.8). Saf kurallar: formdaki değerin
// doğrulanması, kayıtlardan geçerli eşiklerin seçilmesi ve ekrandaki liste.
// Saklama: izleme.competency_thresholds (divizyon-veri#239), yalnızca ekleme;
// yetkinliğin geçerli eşiği en son satırdır (set_at, eşitse id).

/**
 * Eşiği belirlenmemiş yetkinlikte kullanılan varsayılan. Değeri kartta yok;
 * PO / TL kararı bekleniyor. Karar gelene kadar 0: yalnızca gerileme
 * işaretlenir, "ilerleme yok" için bir beklenti uydurulmaz.
 */
export const VARSAYILAN_ILERLEME_ESIGI = 0;

export const ESIK_UYARISI =
  "Eşik 0 ile 999,99 arasında bir sayı olmalıdır; en çok iki ondalık (ör. 0,25).";

/** Formdan gelen metin: "0,25", "0.25", "1", "999,99" kabul; "-1", "1000", "abc", boş red. */
export const esikFormSemasi = z
  .string({ error: ESIK_UYARISI })
  .trim()
  .regex(/^\d{1,3}([.,]\d{1,2})?$/, { error: ESIK_UYARISI })
  .transform((s) => Number(s.replace(",", ".")));

export const yetkinlikKimligiSemasi = z.uuid();

export type EsikDogrulama =
  { basarili: true; deger: number } | { basarili: false; uyari: string };

export function esikDogrula(girdi: unknown): EsikDogrulama {
  const s = esikFormSemasi.safeParse(girdi);
  return s.success
    ? { basarili: true, deger: s.data }
    : { basarili: false, uyari: ESIK_UYARISI };
}

/** Eşiği yalnızca Direktörlük (`direktor`, tek rol) değiştirir. */
export function esikleriDuzenleyebilir(rol: Rol | null): boolean {
  return rol === "direktor";
}

/** izleme.competency_thresholds satırının okunan kısmı. */
export const esikSatiriSemasi = z.object({
  id: z.number(),
  competency_id: z.string(),
  value: z.coerce.number().min(0),
  set_at: z.string(),
});
export type EsikSatiri = z.infer<typeof esikSatiriSemasi>;

/**
 * Yetkinlik başına geçerli eşik: en son satır (set_at, eşitse id). Bozuk
 * satır yok sayılır.
 */
export function gecerliEsikler(satirlar: readonly unknown[]): YetkinlikEsigi[] {
  const son = new Map<string, EsikSatiri>();
  for (const ham of satirlar) {
    const s = esikSatiriSemasi.safeParse(ham);
    if (!s.success || Number.isNaN(Date.parse(s.data.set_at))) continue;
    const r = s.data;
    const onceki = son.get(r.competency_id);
    const t = Date.parse(r.set_at);
    if (
      !onceki ||
      t > Date.parse(onceki.set_at) ||
      (t === Date.parse(onceki.set_at) && r.id > onceki.id)
    ) {
      son.set(r.competency_id, r);
    }
  }
  return [...son.values()].map((r) => ({
    yetkinlikId: r.competency_id,
    esik: r.value,
    degisti: r.set_at,
  }));
}

export interface Yetkinlik {
  id: string;
  ad: string;
}

export interface EsikSatirGorunumu {
  yetkinlikId: string;
  yetkinlikAdi: string;
  esik: number;
  /** Eşik belirlenmemiş; varsayılan gösteriliyor. */
  varsayilan: boolean;
  /** Son değişiklik zamanı; varsayılanda null. */
  degisti: string | null;
}

const tr = new Intl.Collator("tr", { sensitivity: "base" });

/**
 * Bütün yetkinliklerin güncel eşikleri tek listede, ekrandaki ada göre. Eşik
 * 360 kimliğiyle eşleşir; yalnız gösterilen ad değişir (PO, 23 Aralık).
 */
export function esikListesi(
  yetkinlikler: readonly Yetkinlik[],
  esikler: readonly YetkinlikEsigi[],
  varsayilanEsik: number = VARSAYILAN_ILERLEME_ESIGI,
): EsikSatirGorunumu[] {
  const harita = new Map(esikler.map((e) => [e.yetkinlikId, e]));
  return yetkinlikler
    .map((y) => ({ id: y.id, ad: yetkinlikAdi(y.ad) }))
    .sort((a, b) => tr.compare(a.ad, b.ad))
    .map((y) => {
      const e = harita.get(y.id);
      return e
        ? {
            yetkinlikId: y.id,
            yetkinlikAdi: y.ad,
            esik: e.esik,
            varsayilan: false,
            degisti: e.degisti,
          }
        : {
            yetkinlikId: y.id,
            yetkinlikAdi: y.ad,
            esik: varsayilanEsik,
            varsayilan: true,
            degisti: null,
          };
    });
}

/** Ekranda eşik: "0,25" (tr-TR). */
export function esikMetni(esik: number): string {
  return esik.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
}
