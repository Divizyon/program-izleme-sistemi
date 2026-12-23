// 360 yetkinliklerinin ekrandaki adları ve sırası (PO, 23 Aralık; eşleme
// Sıla Ergezen onaylı). Yalnız gösterim: hesap, süzgeç ve eşikler 360'ın
// adıyla ve kimliğiyle çalışır.

const YETKINLIK_SIRASI = [
  "İletişim",
  "Teknik derinlik",
  "Takım çalışması",
  "Sahiplik",
  "Problem çözme",
  "Geri bildirim",
];

/**
 * 360'taki ad → ekrandaki ad. Eşleme Katılımcı listesi'ndeki radarla aynıdır
 * (features/katilim-listesi/yetkinlik.ts); listede olmayan ad değişmez.
 */
const YETKINLIK_ADLARI: ReadonlyMap<string, string> = new Map([
  ["İş ve ekip", "Takım çalışması"],
  ["Kendi işin", "Sahiplik"],
  ["Ürün kararları", "Problem çözme"],
  ["Teknik kararlar", "Geri bildirim"],
]);
export const yetkinlikAdi = (ad: string) => YETKINLIK_ADLARI.get(ad) ?? ad;

/** 360 adlarını ekrandaki sıraya dizer; listede olmayan sonda, ada göre. */
export function yetkinlikSirasi(a: string, b: string): number {
  const yer = (ad: string) => {
    const i = YETKINLIK_SIRASI.indexOf(yetkinlikAdi(ad));
    return i < 0 ? YETKINLIK_SIRASI.length : i;
  };
  return yer(a) - yer(b) || a.localeCompare(b, "tr");
}
