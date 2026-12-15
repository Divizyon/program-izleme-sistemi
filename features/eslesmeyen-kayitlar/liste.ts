import { formatTarihSaat } from "@/lib/tarih";

// Eşleşmeyen kayıtlar listesi · T-17.2 (US-17)
//
// Durumu "eşleşmedi" olan kayıtlar yalnızca gösterilir: eşleştir, öneriyi
// onayla ya da yok say düğmesi yoktur. Hangi kaydın listede olacağına
// izleme.unmatched_records_list görünümü karar verir (divizyon-veri, T-17.1):
//   - sonradan eşleşen kayıt (status = matched) görünmez,
//   - kaynakta silinmiş ve son başarılı okumada görülmemiş kayıt görünmez.
// Bu dosya görünümden gelen satırları ekran satırına çevirir ve süzer.
//
// Kayıt özeti (summary) gösterilir: kaynaktan gelen kısa bilgi (görev adı,
// ürün adı ya da kişinin adı ve e-postası). PO kararı (Sıla Ergezen, 8 Aralık
// 2026): ad ve e-posta gösterilir, başka kişisel bilgi gösterilmez; ekranı
// yalnızca Direktörlük görür. Kişi bilgisi gösterilen her satır (alanı
// katılımcı ve özeti dolu) erişim kaydına geçer (erisim.ts). ClickUp görev adı
// kişisel veri sayılmaz. Günlük görünümü yalnızca kullanıcı kimliği verdiği
// için Günlük kayıtlarında özet boş olabilir.

/** Kaynak sistemler; anahtarlar unmatched_records.source kısıtıyla aynı. */
export const KAYNAKLAR = {
  gunluk: "Dijital Günlük",
  degerlendirme: "360° Değerlendirme",
  marketplace: "Marketplace",
  clickup: "ClickUp",
  luma: "Luma",
} as const;

/** Eşleşmeyen alan; anahtarlar unmatched_records.field kısıtıyla aynı. */
export const ALANLAR = {
  participant: "Katılımcı",
  team: "Ekip",
  sprint: "Sprint",
} as const;

/** Neden; anahtarlar unmatched_records.reason kısıtıyla aynı. */
export const NEDENLER = {
  no_match: "Karşılık yok",
  multiple_candidates: "Birden fazla aday",
} as const;

export type Kaynak = keyof typeof KAYNAKLAR;
export type Alan = keyof typeof ALANLAR;
export type Neden = keyof typeof NEDENLER;

/** Görünümden gelen satır (izleme.unmatched_records_list); kolonlar boş olabilir. */
export interface GorunumSatiri {
  id: number | null;
  source: string | null;
  source_record_id: string | null;
  field: string | null;
  reason: string | null;
  status: string | null;
  first_seen_at: string | null;
  summary: string | null;
}

export interface EslesmeyenKayit {
  id: number;
  kaynak: Kaynak;
  kaynakKaydi: string;
  alan: Alan;
  neden: Neden;
  /** ISO zaman damgası. */
  ilkGorulme: string;
  /** Kayıt özeti (ad, e-posta, görev adı …); boşsa null. */
  ozet: string | null;
}

export interface Suzme {
  kaynak: Kaynak | null;
  alan: Alan | null;
}

export interface ListeSatiri {
  id: number;
  kaynak: string;
  /** Kaynak sistemdeki kaydın kimliği. */
  kaynakKaydi: string;
  alan: string;
  neden: string;
  /** Türkiye saatiyle: "06.12.2026 11:30". */
  ilkGorulme: string;
  /** Ekranda: özet ya da "—". */
  ozet: string;
  /** Satır kişi bilgisi gösteriyor mu (alanı katılımcı, özeti dolu)? Erişim kaydı bunlar için yazılır. */
  kisiBilgisi: boolean;
}

/** Kişi bilgisi: alanı katılımcı olan ve özeti dolu kayıt (T-17.2, PO kararı 8 Aralık). */
export function kisiBilgisiVarMi(
  k: Pick<EslesmeyenKayit, "alan" | "ozet">,
): boolean {
  return k.alan === "participant" && k.ozet !== null;
}

function anahtarMi<T extends object>(
  sozluk: T,
  deger: string | null,
): deger is Extract<keyof T, string> {
  return deger !== null && Object.hasOwn(sozluk, deger);
}

/**
 * Görünüm satırını kayda çevirir. Eksik ya da tanınmayan değerli satır
 * (görünüm değişirse) gösterilmez; durumu unmatched olmayan da.
 */
export function kayitOlustur(satir: GorunumSatiri): EslesmeyenKayit | null {
  const { id, source, source_record_id, field, reason, first_seen_at } = satir;
  const ozet = satir.summary?.trim() ? satir.summary.trim() : null;
  if (satir.status !== "unmatched") return null;
  if (id === null || source_record_id === null || first_seen_at === null) {
    return null;
  }
  if (!anahtarMi(KAYNAKLAR, source)) return null;
  if (!anahtarMi(ALANLAR, field)) return null;
  if (!anahtarMi(NEDENLER, reason)) return null;
  return {
    id,
    kaynak: source,
    kaynakKaydi: source_record_id,
    alan: field,
    neden: reason,
    ilkGorulme: first_seen_at,
    ozet,
  };
}

/**
 * Adresteki ?kaynak= ve ?alan= değerlerini çözer. Boş, birden çok ya da
 * tanınmayan değer "hepsi" (null) sayılır.
 */
export function suzmeCoz(degerler: {
  kaynak?: string | string[];
  alan?: string | string[];
}): Suzme {
  const tek = (d: string | string[] | undefined) =>
    typeof d === "string" ? d : null;
  const kaynak = tek(degerler.kaynak);
  const alan = tek(degerler.alan);
  return {
    kaynak: anahtarMi(KAYNAKLAR, kaynak) ? kaynak : null,
    alan: anahtarMi(ALANLAR, alan) ? alan : null,
  };
}

/**
 * Süzülmüş ekran satırları. En son ilk görülen kayıt üstte; aynı zamanda
 * görülenler kimliğe göre.
 */
export function eslesmeyenListesi(
  kayitlar: readonly EslesmeyenKayit[],
  suzme: Suzme,
): ListeSatiri[] {
  return kayitlar
    .filter(
      (k) =>
        (suzme.kaynak === null || k.kaynak === suzme.kaynak) &&
        (suzme.alan === null || k.alan === suzme.alan),
    )
    .sort(
      (a, b) =>
        Date.parse(b.ilkGorulme) - Date.parse(a.ilkGorulme) || a.id - b.id,
    )
    .map((k) => ({
      id: k.id,
      kaynak: KAYNAKLAR[k.kaynak],
      kaynakKaydi: k.kaynakKaydi,
      alan: ALANLAR[k.alan],
      neden: NEDENLER[k.neden],
      ilkGorulme: formatTarihSaat(k.ilkGorulme),
      ozet: k.ozet ?? "—",
      kisiBilgisi: kisiBilgisiVarMi(k),
    }));
}
