/**
 * Kişi verisi içermeyen veritabanı özetlerinin ortak önbelleği: 5 dakika
 * (22 Aralık kesintisi). Rol ve izin, önbellekli fonksiyondan önce her
 * istekte kontrol edilir. Kişi kimliği alan ya da döndüren okuma buraya
 * girmez (AGENTS.md). Hata önbelleğe yazılmaz.
 */
export const OZET_ONBELLEGI = { stale: 30, revalidate: 300, expire: 600 };

export const LUMA_ETIKETI = "luma-sayilari";
