// Tek değerin hedefe göre ilerleme çubuğu (182 · Sayfalara eksik grafikleri
// ekle). Tek serili: temanın grafik rengi (DESIGN_RULES §3.2). Kesin değer çubuğun
// altında metin olarak hep yazar; renk tek başına bilgi taşımaz. Sayılar
// kartın kendi modelinden gelir, burada hesaplanmaz.

export function IlerlemeCubugu({
  deger,
  toplam,
  ad,
}: {
  deger: number;
  toplam: number;
  /** Ekran okuyucu metni, ör. "Ürün hedefi: 8 / 20 ürün". */
  ad: string;
}) {
  if (!(toplam > 0) || !(deger >= 0)) return null;
  const genislik = Math.min(100, (deger / toplam) * 100);
  return (
    <div role="img" aria-label={ad} className="h-2.5 w-full bg-muted">
      {genislik > 0 && (
        <div className="h-full bg-grafik" style={{ width: `${genislik}%` }} />
      )}
    </div>
  );
}
