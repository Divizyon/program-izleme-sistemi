// Kart listelerinde arama · T-56.1 (US-56)
//
// Bir ekibin tamamlanan ya da bekleyen işleri içinde US kimliğiyle ya da
// başlıkla arama. Kart, aranan metin kimliğinin ya da başlığının bir
// parçasıysa eşleşir; büyük/küçük harf ve Türkçe harf farkı (İ/i, I/ı)
// gözetilmez, baştaki/sondaki boşluk yok sayılır.
//
// Arama yalnızca listeyi süzer; ekrandaki özet sayılar (ör. "12 bekleyen iş")
// aramadan etkilenmez. Arama sayfa adresinde (?ara=…) durur: karttan geri
// dönünce korunur, başka ekibe geçen bağlantılar ?ara taşımadığı için
// temizlenir.

/** Adresteki parametre adı: ?ara=… */
export const ARAMA_PARAMETRESI = "ara";

export interface AranabilirKart {
  id: string;
  baslik: string;
}

export interface AramaSonucu<T> {
  /** Kırpılmış arama metni; arama yoksa "". */
  arama: string;
  eslesen: T[];
  /** Aramadan önceki kart sayısı. */
  toplam: number;
}

/** Karşılaştırma biçimi: Türkçe küçük harf, kırpılmış. */
export function aramaBicimi(metin: string): string {
  return metin.trim().toLocaleLowerCase("tr");
}

/** Adresteki ?ara= değeri; yoksa ya da birden çok değer geldiyse ilki, kırpılmış. */
export function aramayiOku(deger: string | string[] | undefined): string {
  const ham = Array.isArray(deger) ? deger[0] : deger;
  return (ham ?? "").trim();
}

/** Arama boşsa bütün kartlar döner; sıra korunur. */
export function kartAra<T extends AranabilirKart>(
  kartlar: readonly T[],
  arama: string,
): AramaSonucu<T> {
  const aranan = aramaBicimi(arama);
  const eslesen =
    aranan === ""
      ? [...kartlar]
      : kartlar.filter(
          (k) =>
            aramaBicimi(k.id).includes(aranan) ||
            aramaBicimi(k.baslik).includes(aranan),
        );
  return { arama: arama.trim(), eslesen, toplam: kartlar.length };
}

/** Ekranda: "3 / 12 kart" */
export function aramaOzeti(sonuc: AramaSonucu<unknown>): string {
  return `${sonuc.eslesen.length} / ${sonuc.toplam} kart`;
}

/** Eşleşen kart yoksa gösterilecek metin. */
export function bosAramaMetni(arama: string): string {
  return `“${arama}” ile eşleşen kart yok.`;
}
