// Akran eşiği · T-3.3 (PO kararı: Sıla Ergezen, 10 Aralık 01:26)
//
// 360, bir dönemde 3'ten az akranı (rater_type = teammate) olan katılımcıda
// akran puanını ve buna bağlı genel dönem puanını boş verir. Program İzleme
// bu durumda, kim kime görünümü dışındaki ekranlarda, akranla ilgili ve akran
// puanını açığa çıkarabilecek değerleri de boş gösterir. Kim kime görünümünde
// eşik uygulanmaz.
//
// Eşiğin altında olmak şöyle bilinir: 360 akran puanını boş vermiş ve
//   - dönemin ilişki satırları varsa (pizle_360_iliski_v1) katılımcıyı
//     değerlendiren farklı akran sayısı 3'ten az,
//   - dönemin ilişki satırı yoksa yalnızca akran puanının boş olması.
// Akran puanı dolu geldiyse 360 eşiği geçmiş sayar; Program İzleme ilişki
// görünümüne bakıp bunu ezmez. Program İzleme puan hesaplamaz; eşik altında
// genel dönem puanını da boş gösterir (360 zaten boş veriyor).

export const AKRAN_ESIGI = 3;
export const AKRAN_TURU = "teammate";

export interface IliskiOzeti {
  period_id: string;
  rater_id: string;
  ratee_id: string;
  rater_type: string;
}

export interface AkranSayimi {
  /** "dönem:katılımcı" → farklı akran sayısı. */
  sayilar: ReadonlyMap<string, number>;
  /** İlişki satırı olan dönemler. */
  iliskiliDonemler: ReadonlySet<string>;
}

const anahtar = (donemId: string, katilimciId: string) =>
  `${donemId}:${katilimciId}`;

export function akranlariSay(iliskiler: readonly IliskiOzeti[]): AkranSayimi {
  const akranlar = new Map<string, Set<string>>();
  const iliskiliDonemler = new Set<string>();
  for (const i of iliskiler) {
    iliskiliDonemler.add(i.period_id);
    if (i.rater_type !== AKRAN_TURU) continue;
    const k = anahtar(i.period_id, i.ratee_id);
    const kume = akranlar.get(k) ?? new Set<string>();
    kume.add(i.rater_id);
    akranlar.set(k, kume);
  }
  return {
    sayilar: new Map([...akranlar].map(([k, s]) => [k, s.size])),
    iliskiliDonemler,
  };
}

export function akranEsigiAltinda(
  donemId: string,
  katilimciId: string,
  sayim: AkranSayimi,
  akranPuani: number | null,
): boolean {
  if (akranPuani !== null) return false;
  if (!sayim.iliskiliDonemler.has(donemId)) return true;
  return (sayim.sayilar.get(anahtar(donemId, katilimciId)) ?? 0) < AKRAN_ESIGI;
}

/**
 * Puanı olmayan veri (akran metni) için: dönemin ilişki satırları varsa ve
 * katılımcıyı değerlendiren farklı akran sayısı 3'ten azsa true. İlişki satırı
 * yoksa 360'ın işaretine (peer_hidden) güvenilir; burada false.
 */
export function akranSayisiEsikAltinda(
  donemId: string,
  katilimciId: string,
  sayim: AkranSayimi,
): boolean {
  if (!sayim.iliskiliDonemler.has(donemId)) return false;
  return (sayim.sayilar.get(anahtar(donemId, katilimciId)) ?? 0) < AKRAN_ESIGI;
}

/** Eşiğin altında boş gösterilen puan alanları (akran ve genel dönem puanı). */
export const ESIKTE_BOS_ALANLAR = ["teammate_score", "overall_score"] as const;

export function esigiUygula<T extends Record<string, number | null>>(
  puanlar: T,
  altinda: boolean,
): T {
  if (!altinda) return puanlar;
  const kopya: Record<string, number | null> = { ...puanlar };
  for (const alan of ESIKTE_BOS_ALANLAR) {
    if (alan in kopya) kopya[alan] = null;
  }
  return kopya as T;
}
