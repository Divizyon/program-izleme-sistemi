// Ekip çoklu seçimi · T-35.1 (US-35)
//
// Ekip filtresinin seçicisi: ada göre arama ve "Tümünü Seç". Seçimin kendisi
// ortak filtrede tutulur (lib/ortak-filtre.ts, ?ekip=A&ekip=B); burada yalnızca
// seçicinin kuralları var. Kuralın yazılı hali docs/kurallar/ekip-secimi.md'de.

/** Aramada büyük/küçük harf ve Türkçe harfler (İ/i, I/ı) ayırt edilmez. */
function normalize(metin: string): string {
  return metin.trim().toLocaleLowerCase("tr");
}

/**
 * Adında arama metni geçen ekipler, gelen sırada. Boş arama hepsini verir.
 */
export function ekipleriAra(
  secenekler: readonly string[],
  arama: string,
): string[] {
  const aranan = normalize(arama);
  if (aranan === "") return [...secenekler];
  return secenekler.filter((e) => normalize(e).includes(aranan));
}

/**
 * Ekranda işaretli görünecek ekipler. Ortak filtrede boş liste "Tümü"
 * demektir; seçicide Tümü, bütün ekipler işaretli olarak gösterilir.
 */
export function isaretliEkipler(
  secenekler: readonly string[],
  secili: readonly string[],
): string[] {
  if (secili.length === 0) return [...secenekler];
  const kume = new Set(secili);
  return secenekler.filter((e) => kume.has(e));
}

/** Bütün ekipler işaretli mi? ("Tümünü Seç" kutusunun durumu) */
export function tumuIsaretliMi(
  secenekler: readonly string[],
  isaretli: readonly string[],
): boolean {
  const kume = new Set(isaretli);
  return secenekler.length > 0 && secenekler.every((e) => kume.has(e));
}

/**
 * "Tümünü Seç" tıklanınca: hepsi işaretliyse hepsini kaldırır, değilse
 * hepsini işaretler. Arama açıkken de bütün ekiplere uygulanır.
 */
export function tumunuSecDegistir(
  secenekler: readonly string[],
  isaretli: readonly string[],
): string[] {
  return tumuIsaretliMi(secenekler, isaretli) ? [] : [...secenekler];
}

/** Tek bir ekibin işaretini değiştirir; sonuç seçeneklerin sırasındadır. */
export function ekibiDegistir(
  secenekler: readonly string[],
  isaretli: readonly string[],
  ekip: string,
): string[] {
  const kume = new Set(isaretli);
  if (kume.has(ekip)) kume.delete(ekip);
  else kume.add(ekip);
  return secenekler.filter((e) => kume.has(e));
}
