import type { Ekran } from "@/lib/yetki";

// Bireysel veri erişim kaydı (T-23.2): kim, ne zaman, hangi katılımcıya baktı.
// Kişisel veriye her erişim kayda geçer (PO kararı, 5 Aralık 2026).
// Kayıtlar yalnızca eklenir; arayüzde güncelleme ve silme yoktur.

export interface ErisimKaydi {
  kullaniciId: string;
  katilimciId: string;
  ekran: Ekran;
  zaman: Date;
}

export interface ErisimKaydiDeposu {
  ekle(kayit: ErisimKaydi): Promise<void>;
}

/**
 * Kayıt tablosu divizyon-veri'de izleme şemasına eklenecek; tablo gelene
 * kadar kayıt yazılamaz. Kayıt yazılamayan erişim veriyi göstermemeli, bu
 * yüzden bu depo hata fırlatır.
 */
export const erisimKaydiDeposu: ErisimKaydiDeposu = {
  async ekle() {
    throw new Error("Erişim kaydı tablosu henüz hazır değil.");
  },
};
