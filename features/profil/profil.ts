// Profil alanı ve ayarlar modalı · 181 (ClickUp z8r3fedbyt)
//
// Saf kurallar: baş harfler, ad soyad doğrulaması, fotoğraf dosyasının
// kontrolü ve Storage yolu. Veritabanına ve tarayıcıya dokunmaz.
//
//   - Profil resmi ürünler arasında ortaktır: yol ortak.users.avatar_url'de,
//     dosya `avatars` bucket'ında (divizyon-veri 20261215100000). Yol
//     <kullanıcı id>/<uuid>.jpg; yalnız JPEG, en çok 2 MiB. Bu kurallar
//     veritabanında da denetlenir; burada kullanıcıya anlaşılır hata vermek
//     için önceden bakılır.
//   - Ad boş bırakılamaz (AC-7). Soyad boş olabilir: ortak.users.surname
//     boş metin kabul eder ve davetle açılan hesaplarda boş gelebilir.

import { z } from "zod";

import { EKRANLAR, ekraniGorebilir, type Ekran, type Rol } from "@/lib/yetki";

/**
 * Ayarlar modalının Veri bölümündeki ekranlar · 195 (Sıla, 18 Aralık:
 * "Veriyi Ayarlar'a geçir"). Menüden çıktılar; sayfalar duruyor.
 */
const VERI_EKRANLARI = [
  "kaynak_durumu",
  "eslesmeyen_kayitlar",
  "erisim_kayitlari",
] as const satisfies readonly Ekran[];

export interface VeriBaglantisi {
  ad: string;
  adres: string;
}

/**
 * Veri bölümünde görünecek bağlantılar: yalnız rolün görebildiği ekranlar
 * (lib/yetki.ts · ekraniGorebilir). Boşsa bölüm çizilmez. Sayfaların kendi
 * yetki kontrolü yine geçerlidir; bu yalnız görünürlük.
 */
export function veriBaglantilari(rol: Rol | null): VeriBaglantisi[] {
  return VERI_EKRANLARI.filter((e) => ekraniGorebilir(rol, e)).map((e) => ({
    ad: EKRANLAR[e].ad,
    adres: EKRANLAR[e].adres,
  }));
}

/** Bucket adı (divizyon-veri 20261215100000_ortak_profil_resmi.sql). */
export const AVATAR_BUCKET = "avatars";

/** Bucket'ın dosya sınırı: 2 MiB. */
export const FOTOGRAF_EN_BUYUK_BAYT = 2 * 1024 * 1024;

/** Ad ve soyad için üst sınır; tablo sınır koymaz, ekran taşmasın. */
export const AD_EN_UZUN = 80;

export const AD_BOS = "Ad boş bırakılamaz.";
export const AD_UZUN = `Ad en çok ${AD_EN_UZUN} karakter olabilir.`;
export const SOYAD_UZUN = `Soyad en çok ${AD_EN_UZUN} karakter olabilir.`;
export const FOTOGRAF_GECERSIZ = "Fotoğraf JPEG biçiminde olmalı.";
export const FOTOGRAF_BUYUK = "Fotoğraf en çok 2 MB olabilir.";

/** Rolün ekranda görünen adı. Uygulamada tek rol var (lib/yetki.ts). */
export const ROL_ETIKETI = { direktor: "Direktörlük" } as const;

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

/** Ekranda gösterilen tam ad: boş soyad sona boşluk bırakmaz. */
export function tamAd(ad: string, soyad: string): string {
  return [ad.trim(), soyad.trim()].filter(Boolean).join(" ");
}

export const adSoyadSemasi = z.object({
  ad: z.string().trim().min(1, AD_BOS).max(AD_EN_UZUN, AD_UZUN),
  soyad: z.string().trim().max(AD_EN_UZUN, SOYAD_UZUN),
});

export type AdSoyad = z.infer<typeof adSoyadSemasi>;

/**
 * Yüklenen dosya JPEG mi ve sınırın altında mı. Content-Type'a güvenilmez;
 * dosyanın ilk üç baytı (FF D8 FF) da bakılır.
 */
export function fotografHatasi(
  tur: string,
  boyut: number,
  ilkBaytlar: Uint8Array,
): string | null {
  if (boyut <= 0 || boyut > FOTOGRAF_EN_BUYUK_BAYT) return FOTOGRAF_BUYUK;
  const jpeg =
    ilkBaytlar.length >= 3 &&
    ilkBaytlar[0] === 0xff &&
    ilkBaytlar[1] === 0xd8 &&
    ilkBaytlar[2] === 0xff;
  if (tur !== "image/jpeg" || !jpeg) return FOTOGRAF_GECERSIZ;
  return null;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** Yeni fotoğrafın Storage yolu: "<kullanıcı id>/<uuid>.jpg". */
export function fotografYolu(kullaniciId: string, uuid: string): string {
  return `${kullaniciId}/${uuid}.jpg`;
}

/**
 * Yol bu kullanıcının klasöründe geçerli bir profil resmi mi. Eski resim
 * silinmeden önce bakılır; başka bir yol (ör. elle yazılmış) silinmez.
 */
export function kendiFotografYoluMu(kullaniciId: string, yol: string): boolean {
  return new RegExp(`^${kullaniciId}/${UUID}\\.jpg$`).test(yol);
}
