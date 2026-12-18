// Ortak profil resmi parçaları (196). Resim ürünler arasında ortaktır: yol
// ortak.users.avatar_url'de, dosya `avatars` bucket'ında (divizyon-veri
// 20261215100000). Profil ve Katılımcılar ekranı aynı kuralı kullanır; bir
// özellik başka özelliği içe aktarmadığı için ortak parça burada durur.

/** Bucket adı (divizyon-veri 20261215100000_ortak_profil_resmi.sql). */
export const AVATAR_BUCKET = "avatars";

/** İmzalı adresin ömrü: bir saat (oturum jetonuyla aynı). */
export const AVATAR_IMZA_SURESI_SN = 60 * 60;

/**
 * Fotoğrafı olmayan kullanıcı için baş harfler: "Ayşe Yılmaz" → "AY",
 * "Ömer Faruk Demiral" → "ÖFD" (195: iki adın ikisi de görünür). Adın en
 * çok iki kelimesi ve soyadın ilk kelimesi alınır; en çok üç harf.
 */
export function basHarfler(ad: string, soyad: string): string {
  // Birleşik karakteri bölmemek için ilk "harf" Array.from ile alınır.
  const harf = (kelime: string) =>
    (Array.from(kelime)[0] ?? "").toLocaleUpperCase("tr-TR");
  const kelimeler = (s: string) => s.trim().split(/\s+/).filter(Boolean);
  const sonuc = [...kelimeler(ad).slice(0, 2), ...kelimeler(soyad).slice(0, 1)]
    .map(harf)
    .join("");
  return sonuc || "?";
}
