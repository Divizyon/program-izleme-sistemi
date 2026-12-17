// Profil fotoğrafını yüklemeden önce tarayıcıda hazırlar · 181.
//
// Bucket yalnız JPEG ve en çok 2 MiB kabul eder; Günlük de aynı yolu izler
// (yüklemeden önce küçült, JPEG'e çevir). Fotoğraf tuvale çizilip yeniden
// kodlandığı için konum gibi EXIF bilgileri dosyaya geçmez. Yön bilgisi
// çizimden önce uygulanır; telefondan çekilen fotoğraf yan dönmez.

/** Uzun kenar en çok bu kadar piksel; profil resmi için yeterli. */
export const EN_UZUN_KENAR = 512;
const JPEG_KALITESI = 0.85;

/** Kabul edilen kaynak türleri; hepsi JPEG'e çevrilir. */
export const KABUL_EDILEN_TURLER = "image/jpeg,image/png,image/webp";

/** Uzun kenarı en çok `sinir` olacak biçimde ölçeklenmiş boyut. */
export function olcekliBoyut(
  genislik: number,
  yukseklik: number,
  sinir = EN_UZUN_KENAR,
): { genislik: number; yukseklik: number } {
  const oran = Math.min(1, sinir / Math.max(genislik, yukseklik));
  return {
    genislik: Math.max(1, Math.round(genislik * oran)),
    yukseklik: Math.max(1, Math.round(yukseklik * oran)),
  };
}

/** Dosyayı küçültülmüş JPEG'e çevirir; okunamazsa null. */
export async function fotografiHazirla(dosya: File): Promise<Blob | null> {
  let resim: ImageBitmap;
  try {
    resim = await createImageBitmap(dosya, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const { genislik, yukseklik } = olcekliBoyut(resim.width, resim.height);
  const tuval = document.createElement("canvas");
  tuval.width = genislik;
  tuval.height = yukseklik;
  const ciz = tuval.getContext("2d");
  if (!ciz) {
    resim.close();
    return null;
  }
  ciz.drawImage(resim, 0, 0, genislik, yukseklik);
  resim.close();
  return new Promise((coz) =>
    tuval.toBlob((blob) => coz(blob), "image/jpeg", JPEG_KALITESI),
  );
}
