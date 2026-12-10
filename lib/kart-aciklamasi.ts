// Kart açıklamasından hikâye, kabul kriterleri ve doğrulama sonucu · T-54.2
// (US-54, AC-54.3). Kural docs/kurallar/kart-aciklamasi.md'de.
//
// Açıklama izleme.tasks.description_markdown'dan gelir (ClickUp
// markdown_description'ı; dv 20261211063200). Program İzleme açıklamayı
// değiştirmez, yalnızca okur:
//   - Hikâye: "User Story (…): …" satırı.
//   - Karşıladığı AC'ler: "Karşıladığı AC'ler: …" satırı.
//   - Doğrulama sonucu: ☐ / ☑ ile başlayan satırlar (TL kararı, 10 Aralık).
//     "Tamamlanma koşulu" başlığı varsa yalnızca onun altındakiler; yoksa
//     açıklamadaki bütün kutulu satırlar. ☑ = karşılandı, ☐ = bekliyor.
// Açıklama markdown olarak işlenmez; düz metin gösterilir.

export interface KabulKosulu {
  metin: string;
  karsilandi: boolean;
}

export interface KartAciklamasi {
  /** "User Story (US-29): …" satırının metni; yoksa null. */
  hikaye: string | null;
  /** "Karşıladığı AC'ler: …" satırının değeri; yoksa null. */
  acler: string | null;
  kosullar: KabulKosulu[];
  /** Karşılanan / toplam; koşul yoksa null. */
  ozet: { karsilanan: number; toplam: number } | null;
  /** Açıklamanın tamamı, düz metin (markdown işaretleri temizlenmiş). */
  metin: string;
}

const KUTU = /^\s*(?:[-*+]\s+)?([☐☑])\s*(.*)$/u;
const KOSUL_BASLIGI = /^[\s#>*_-]*tamamlanma\s+koşulu\b/iu;
const HIKAYE = /^[\s#>*_-]*(User Story\b.*)$/iu;
const ACLER = /^[\s#>*_-]*Karşıladığı AC'?ler\s*:?\s*(.*)$/iu;

/** Markdown kaçışlarını ve kalın/eğik işaretlerini temizler. */
export function duzMetin(satir: string): string {
  return satir
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .trim();
}

/** Açıklama yoksa ya da boşsa null. */
export function kartAciklamasiniAyristir(
  aciklama: string | null | undefined,
): KartAciklamasi | null {
  const ham = (aciklama ?? "").replace(/\r\n?/g, "\n").trim();
  if (ham === "") return null;
  const satirlar = ham.split("\n");

  let hikaye: string | null = null;
  let acler: string | null = null;
  for (const s of satirlar) {
    const temiz = duzMetin(s);
    if (hikaye === null) {
      const h = HIKAYE.exec(temiz);
      if (h) hikaye = h[1].trim();
    }
    if (acler === null) {
      const a = ACLER.exec(temiz);
      if (a && a[1].trim() !== "") acler = a[1].trim();
    }
  }

  const baslik = satirlar.findIndex((s) => KOSUL_BASLIGI.test(duzMetin(s)));
  const aralik = baslik >= 0 ? satirlar.slice(baslik + 1) : satirlar;
  const kosullar: KabulKosulu[] = [];
  for (const s of aralik) {
    const k = KUTU.exec(s);
    if (k && k[2].trim() !== "") {
      kosullar.push({ metin: duzMetin(k[2]), karsilandi: k[1] === "☑" });
    }
  }

  return {
    hikaye,
    acler,
    kosullar,
    ozet:
      kosullar.length === 0
        ? null
        : {
            karsilanan: kosullar.filter((k) => k.karsilandi).length,
            toplam: kosullar.length,
          },
    metin: satirlar
      .map(duzMetin)
      .join("\n")
      .replace(/\n{3,}/g, "\n\n"),
  };
}
