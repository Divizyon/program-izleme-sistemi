import "server-only";

// Uyarı hesaplamasının bağlantı noktası (E7-T04 → E7-T01).
//
// Hesaplama E7-T01'in pi tarafındadır (Niyazi Günaydın): açık türlerin
// kural fonksiyonlarını çağırır, sonucu izleme.alerts ile karşılaştırır,
// alert_runs'a satır ekler (divizyon-veri docs/izleme/uyari-bicimi.md ·
// Hesaplama). Sayfa açılışında ve "Yenile"de buradan çağrılır.
//
// E7-T01'in fonksiyonu birleşene kadar hesaplama yapılamaz: fonksiyon hata
// fırlatır, ekran kayıttaki son durumu gösterir ve "yeniden hesaplanamadı"
// der. Fonksiyonun adı ve imzası teyit edilince bu gövde onu çağıracak
// (PR açıklamasındaki soru).

export class HesaplamaBagliDegil extends Error {
  constructor() {
    super("Uyarı hesaplaması henüz bağlı değil (E7-T01).");
    this.name = "HesaplamaBagliDegil";
  }
}

/** Hesaplamayı tetikleyen Direktörlük kullanıcısı (alert_runs.ran_by). */
export async function uyarilariHesapla(kullaniciId: string): Promise<void> {
  void kullaniciId;
  throw new HesaplamaBagliDegil();
}
