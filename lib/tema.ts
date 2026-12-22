// Temalar (DESIGN_RULES §11; tuval "Direktörlük özeti V1 · temalar", PO'nun
// 22 Aralık 2026 isteğiyle Gündüz/Gece anahtarının yerine).
//
// Seçim tarayıcıda localStorage'da saklanır ve <html data-tema="…"> ile
// uygulanır; renkler app/globals.css'tedir. data-mode temanın açık mı koyu mu
// olduğunu söyler: koyuya özel kurallar (logo, grafik tonu) ona bakar. Sayfa
// çizilmeden önce çalışan satır içi betik (TEMA_BETIGI, app/layout.tsx) kayıtlı
// temayı uygular; böylece ilk yüklemede renk yanıp sönmez.

export const TEMALAR = [
  {
    anahtar: "asagi",
    ad: "Su yeşili",
    aciklama: "Beyaz zemin, petrol vurgu",
    koyu: false,
  },
  {
    anahtar: "aotake",
    ad: "Bambu",
    aciklama: "Beyaz zemin, yeşil vurgu",
    koyu: false,
  },
  {
    anahtar: "urushi",
    ad: "Bordo",
    aciklama: "Koyu kırmızı, mercan vurgu",
    koyu: true,
  },
  {
    anahtar: "ember",
    ad: "Ember",
    aciklama: "Sıcak siyah, marka sarısı",
    koyu: true,
  },
  {
    anahtar: "grafit",
    ad: "Grafit",
    aciklama: "Nötr koyu, gümüş vurgu",
    koyu: true,
  },
  {
    anahtar: "gecemavisi",
    ad: "Gece mavisi",
    aciklama: "Lacivert, gök mavisi vurgu",
    koyu: true,
  },
  {
    anahtar: "kum",
    ad: "Kum",
    aciklama: "Sıcak kum, bakır vurgu",
    koyu: false,
  },
  {
    anahtar: "buz",
    ad: "Buz",
    aciklama: "Soğuk beyaz, marka sarısı",
    koyu: false,
  },
  {
    anahtar: "kagit",
    ad: "Kâğıt",
    aciklama: "Krem kâğıt, mürekkep mavisi",
    koyu: false,
  },
] as const;
export type Tema = (typeof TEMALAR)[number]["anahtar"];

/** Seçim yapmamış kişinin teması: bugüne kadarki açık görünüme en yakın olan. */
export const VARSAYILAN_TEMA: Tema = "buz";

/** localStorage anahtarı. */
export const TEMA_ANAHTARI = "divizyon-tema";

export function temaMi(deger: unknown): deger is Tema {
  return TEMALAR.some((t) => t.anahtar === deger);
}

/** Temanın açık ya da koyu oluşu (<html data-mode>). */
export function temaModu(tema: Tema): "gunduz" | "gece" {
  return TEMALAR.find((t) => t.anahtar === tema)?.koyu ? "gece" : "gunduz";
}

/** Temayı <html>'e uygular; saklamaz. */
export function temayiUygula(kok: HTMLElement, tema: Tema): void {
  kok.dataset.tema = tema;
  kok.dataset.mode = temaModu(tema);
}

/**
 * Kâğıt beyazdır: yazdırırken açık temaya geçer. Dönen fonksiyon kişinin
 * temasını geri koyar.
 */
export function yazdirmaTemasi(): () => void {
  const kok = document.documentElement;
  const onceki = kok.dataset.tema;
  temayiUygula(kok, VARSAYILAN_TEMA);
  return () => {
    if (temaMi(onceki)) temayiUygula(kok, onceki);
  };
}

const KOYU_TEMALAR = TEMALAR.filter((t) => t.koyu).map((t) => t.anahtar);

/**
 * <head>'de çalışan betik: kayıtlı tema geçerliyse <html>'e yazar. Tema
 * seçmemiş ama eskiden Gece modunu seçmiş kişi Ember'le açılır. localStorage
 * kapalıysa (gizli pencere vb.) varsayılan tema kalır.
 */
export const TEMA_BETIGI = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  TEMA_ANAHTARI,
)})||(localStorage.getItem("divizyon-mod")==="gece"?"ember":"");if(${JSON.stringify(
  TEMALAR.map((t) => t.anahtar),
)}.indexOf(t)<0)return;var k=document.documentElement;k.setAttribute("data-tema",t);k.setAttribute("data-mode",${JSON.stringify(
  KOYU_TEMALAR,
)}.indexOf(t)<0?"gunduz":"gece")}catch(e){}})()`;
