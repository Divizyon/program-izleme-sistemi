// "Yalnızca Kritik Durumdakileri Göster" filtresi · T-28.1
//
// Ekip ve katılımcı listelerinde tek tıklık filtre: açıkken Kritik ve Sınırda
// satırlar kalır, Normal satırlar çıkar. Kapatınca liste ilk hâline döner.
// Kuralın yazılı hali docs/kurallar/kritik-filtresi.md'de.

/**
 * T-26.0'daki durum etiketleri: oran < eşik → Kritik, = eşik → Sınırda,
 * > eşik → Normal. Oran hesaplanamıyorsa (payda 0, "—") durum yoktur: null.
 *
 * GEÇİCİ: T-26.0 (ortak durum sınıflandırma kuralı) henüz repoda yok. O kural
 * gelince bu tip oradan içe aktarılır, buradaki tanım silinir.
 */
export type Durum = "kritik" | "sinirda" | "normal";

/** Filtrede kalan durumlar. */
const FILTREDE_KALAN: ReadonlySet<Durum> = new Set(["kritik", "sinirda"]);

/** T-35.0: devam filtresinin varsayılanı Kapalı. */
export const KRITIK_FILTRESI_VARSAYILAN = false;

export const KRITIK_KAYIT_YOK =
  "Kritik eşiğin altında ekip veya katılımcı bulunmuyor.";

export interface FiltreSonucu<T> {
  satirlar: readonly T[];
  /** Filtre açıkken hiç satır kalmadıysa gösterilecek metin; yoksa null. */
  bosMetni: string | null;
}

/**
 * Filtreyi uygular. Satırların sırası korunur ve satırlar değiştirilmez;
 * filtre kapalıyken liste olduğu gibi döner (satır sayısı ilk hâline döner).
 *
 * Durumu olmayan satır (oran "—") filtre açıkken çıkar: Kritik ya da Sınırda
 * olduğu bilinmiyor.
 */
export function kritikFiltresiUygula<T extends { durum: Durum | null }>(
  satirlar: readonly T[],
  acik: boolean,
): FiltreSonucu<T> {
  if (!acik) return { satirlar, bosMetni: null };
  const kalan = satirlar.filter(
    (s) => s.durum !== null && FILTREDE_KALAN.has(s.durum),
  );
  return {
    satirlar: kalan,
    bosMetni: kalan.length === 0 ? KRITIK_KAYIT_YOK : null,
  };
}
