// Yazı tipi seçimi (DESIGN_RULES §6). Ayarlar › Görünüm'den seçilir, tema gibi
// tarayıcıda saklanır ve <html data-yazi="…"> ile uygulanır; hangi yazı tipinin
// nerede kullanıldığı app/globals.css'tedir, dosyalar app/layout.tsx'te yüklenir.
// Sayfa çizilmeden önce çalışan betik (YAZI_BETIGI) kayıtlı seçimi uygular.

export const YAZI_TIPLERI = [
  {
    anahtar: "jakarta",
    ad: "Plus Jakarta Sans",
    aciklama: "En yüksek rakamlar",
  },
  { anahtar: "inter", ad: "Inter", aciklama: "Geniş, tok rakamlar" },
  { anahtar: "geist", ad: "Geist", aciklama: "Sıkı ve belirgin rakamlar" },
  {
    anahtar: "plex",
    ad: "IBM Plex Sans",
    aciklama: "1, l ve I karışmaz",
  },
  {
    anahtar: "divizyon",
    ad: "Montserrat + Open Sans",
    aciklama: "Önceki görünüm",
  },
] as const;
export type YaziTipi = (typeof YAZI_TIPLERI)[number]["anahtar"];

export const VARSAYILAN_YAZI: YaziTipi = "jakarta";

/** localStorage anahtarı. */
export const YAZI_ANAHTARI = "divizyon-yazi";

export function yaziTipiMi(deger: unknown): deger is YaziTipi {
  return YAZI_TIPLERI.some((y) => y.anahtar === deger);
}

/**
 * <head>'de çalışan betik: kayıtlı yazı tipi geçerliyse <html>'e yazar.
 * localStorage kapalıysa varsayılan kalır.
 */
export const YAZI_BETIGI = `(function(){try{var y=localStorage.getItem(${JSON.stringify(
  YAZI_ANAHTARI,
)});if(${JSON.stringify(
  YAZI_TIPLERI.map((y) => y.anahtar),
)}.indexOf(y)<0)return;document.documentElement.setAttribute("data-yazi",y)}catch(e){}})()`;
