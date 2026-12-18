// Ortak profil resmi parçaları (196). Resim ürünler arasında ortaktır: yol
// ortak.users.avatar_url'de, dosya `avatars` bucket'ında (divizyon-veri
// 20261215100000). Profil ve Katılımcılar ekranı aynı kuralı kullanır; bir
// özellik başka özelliği içe aktarmadığı için ortak parça burada durur.

/** Bucket adı (divizyon-veri 20261215100000_ortak_profil_resmi.sql). */
export const AVATAR_BUCKET = "avatars";

/** İmzalı adresin ömrü: bir saat (oturum jetonuyla aynı). */
export const AVATAR_IMZA_SURESI_SN = 60 * 60;

/** Fotoğrafı olmayan kullanıcı için baş harfler: "Ayşe Yılmaz" → "AY". */
export function basHarfler(ad: string, soyad: string): string {
  const harf = (s: string) => {
    const ilk = s.trim().split(/\s+/)[0] ?? "";
    // Birleşik karakteri bölmemek için ilk "harf" Array.from ile alınır.
    return (Array.from(ilk)[0] ?? "").toLocaleUpperCase("tr-TR");
  };
  const sonuc = harf(ad) + harf(soyad);
  return sonuc || "?";
}
