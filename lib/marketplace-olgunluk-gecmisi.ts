import { z } from "zod";

import { istanbulGunu } from "@/lib/devam";
import {
  dogrula,
  kimlik,
  zorunluMetin,
  type DogrulamaHatasi,
} from "@/lib/dogrulama";

// Marketplace ürünlerinin olgunluk geçmişini okuma (T-4.5, AC-04.10).
// Geçmiş Program İzleme'de tutulmaz (K4): ekran açılınca ve "Yenile"de
// ürün görünümünün yanında marketplace.pizle_marketplace_maturity_history_v1
// okunur.
// Sözleşme: divizyon-veri 20261211045600_marketplace_olgunluk_gecmisi.sql (dv#158).
// Kural: docs/kurallar/marketplace-olgunluk-gecmisi.md.
//
// Bu dosya saf mantıktır: satır doğrulama, ürün bazında sıralama, önceki
// seviyede kalınan gün sayısı ve okuma sırası. Veritabanı işleri
// lib/supabase/marketplace-olgunluk-deposu.ts'te (server-only, service_role).
//
// Değişikliği yapan kişi (changed_by) hiçbir katmanda okunmaz: sorguda
// seçilmez, şemada yoktur, panel modelinde yoktur.

/** Görünümün şeması ve adı. */
export const OLGUNLUK_GECMISI_SEMASI = "marketplace";
export const OLGUNLUK_GECMISI_GORUNUMU =
  "pizle_marketplace_maturity_history_v1";

/**
 * Sorguda seçilen kolonlar. Görünümdeki changed_by bilerek yok (AC-04.10).
 */
export const OLGUNLUK_GECMISI_KOLONLARI = [
  "event_id",
  "product_id",
  "previous_maturity",
  "new_maturity",
  "changed_at",
  "is_baseline",
] as const;

const secimliMetin = () =>
  z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    zorunluMetin().optional(),
  );

/** Olay kimliği: bigint. PostgREST sayı ya da büyük değerde metin dönebilir. */
const olayKimligi = () =>
  z.preprocess(
    (d) => (d === null ? undefined : d),
    z.union(
      [
        z.number().int().positive(),
        z
          .string()
          .regex(/^[1-9]\d*$/)
          .transform(Number),
      ],
      { error: (s) => (s.input === undefined ? "E01" : "E02") },
    ),
  );

/** timestamptz metni; okunamayan zaman E02. */
const zaman = () =>
  z.preprocess(
    (d) => (d === null ? undefined : d),
    zorunluMetin().refine((m) => !Number.isNaN(Date.parse(m)), {
      error: "E02",
    }),
  );

const mantiksal = () =>
  z.preprocess(
    (d) => (d === null ? undefined : d),
    z.boolean({
      error: (s) => (s.input === undefined ? "E01" : "E02"),
    }),
  );

/**
 * pizle_marketplace_maturity_history_v1'in bir satırı. z.object bilinmeyen
 * alanları atar; changed_by gelse bile sonuca girmez.
 */
export const olgunlukGecmisiSatiriSemasi = z.object({
  event_id: olayKimligi(),
  product_id: z.preprocess((d) => (d === null ? undefined : d), kimlik()),
  previous_maturity: secimliMetin(),
  new_maturity: secimliMetin(),
  changed_at: zaman(),
  is_baseline: mantiksal(),
});

export type OlgunlukGecmisiSatiri = z.infer<typeof olgunlukGecmisiSatiriSemasi>;

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface OlgunlukOkumaHatasi extends DogrulamaHatasi {
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Görünümün satırlarını doğrular. Geçersiz satır sabit hata koduyla rapora
 * girer ve atlanır; diğer satırlar okunmaya devam eder.
 */
export function satirlariDogrula(ham: readonly unknown[]): {
  satirlar: OlgunlukGecmisiSatiri[];
  hatalar: OlgunlukOkumaHatasi[];
} {
  const satirlar: OlgunlukGecmisiSatiri[] = [];
  const hatalar: OlgunlukOkumaHatasi[] = [];
  ham.forEach((girdi, i) => {
    const sonuc = dogrula(olgunlukGecmisiSatiriSemasi, girdi);
    if (sonuc.basarili) satirlar.push(sonuc.veri);
    else for (const h of sonuc.hatalar) hatalar.push({ ...h, sira: i + 1 });
  });
  return { satirlar, hatalar };
}

/** Bir olgunluk değişikliği (ilk seçim dahil). */
export interface OlgunlukGecisi {
  id: number;
  /** İlk seçimde null. */
  oncekiSeviye: string | null;
  /** Seviye temizlendiyse null. */
  yeniSeviye: string | null;
  /** Değişiklik zamanı (timestamptz). */
  tarih: string;
  /**
   * Marketplace'in tahmini başlangıç noktası (is_baseline). Gerçek geçiş
   * zamanı değildir; süre hesabına katılmaz.
   */
  tahmini: boolean;
  /**
   * Önceki seviyede kalınan gün (Türkiye takvim günü farkı). Ürünün ilk
   * kaydında ya da önceki seviye tahmini bir başlangıçla geldiyse null.
   */
  oncekiSeviyedeGun: number | null;
}

/** Bir ürünün tarih sırasıyla olgunluk geçmişi. */
export interface UrunOlgunlukGecmisi {
  urunId: string;
  gecisler: OlgunlukGecisi[];
}

const GUN_MS = 86_400_000;

/** İki anın Türkiye takvimine göre gün farkı. */
function gunFarki(bas: string, son: string): number {
  const gun = (an: string) =>
    Date.parse(`${istanbulGunu(new Date(an))}T00:00:00Z`) / GUN_MS;
  return gun(son) - gun(bas);
}

/**
 * Satırları ürün bazında toplar ve her ürünün geçmişini changed_at, event_id
 * sırasıyla döndürür (görünümün sözleşmesindeki sıra).
 *
 * Süre: her geçişte önceki seviyede kalınan gün, bir önceki olaydan bu olaya
 * kadar geçen takvim günüdür. Bir önceki olay tahmini başlangıçsa (is_baseline)
 * başlangıç zamanı gerçek olmadığı için süre hesaplanmaz (null).
 * Ürünler kimlik sırasıyla döner.
 */
export function gecmisleriDonustur(
  satirlar: readonly OlgunlukGecmisiSatiri[],
): UrunOlgunlukGecmisi[] {
  const urunler = new Map<string, OlgunlukGecmisiSatiri[]>();
  for (const s of satirlar) {
    const liste = urunler.get(s.product_id);
    if (liste) liste.push(s);
    else urunler.set(s.product_id, [s]);
  }

  return [...urunler.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([urunId, olaylar]) => {
      const sirali = [...olaylar].sort(
        (a, b) =>
          Date.parse(a.changed_at) - Date.parse(b.changed_at) ||
          a.event_id - b.event_id,
      );
      const gecisler = sirali.map((s, i): OlgunlukGecisi => {
        const onceki = i > 0 ? sirali[i - 1] : null;
        return {
          id: s.event_id,
          oncekiSeviye: s.previous_maturity ?? null,
          yeniSeviye: s.new_maturity ?? null,
          tarih: s.changed_at,
          tahmini: s.is_baseline,
          oncekiSeviyedeGun:
            onceki === null || onceki.is_baseline || s.is_baseline
              ? null
              : gunFarki(onceki.changed_at, s.changed_at),
        };
      });
      return { urunId, gecisler };
    });
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface OlgunlukOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', 'marketplace', 'read'). */
  izinVar(): Promise<boolean>;
  /** Görünümün ham satırları; görünüm henüz yoksa null. */
  oku(): Promise<readonly unknown[] | null>;
}

export type OlgunlukOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm henüz yoksa ekran "veri yok" der, kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      gecmisler: UrunOlgunlukGecmisi[];
      hatalar: OlgunlukOkumaHatasi[];
    };

export const OKUMA_HATASI_MESAJI =
  "Marketplace'ten olgunluk geçmişi okunamadı. Son okunan veri gösteriliyor.";

/**
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin (getClaims oturumuyla has_permission); yoksa hiçbir şey okunmaz.
 *   2. Görünüm service_role ile okunur (changed_by seçilmez); yoksa "gorunum_yok".
 *   3. Satırlar doğrulanır, geçersizler hata raporuna girer.
 *   4. Geçmiş ürün bazında tarih sırasıyla döner.
 */
export async function olgunlukGecmisiniOku(
  b: OlgunlukOkumaBagimliliklari,
): Promise<OlgunlukOkumaSonucu> {
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
    const ham = await b.oku();
    if (ham === null) return { durum: "gorunum_yok" };
    const { satirlar, hatalar } = satirlariDogrula(ham);
    return { durum: "tamam", gecmisler: gecmisleriDonustur(satirlar), hatalar };
  } catch {
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
}
