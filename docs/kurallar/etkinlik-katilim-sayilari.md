# Etkinlik başına kayıt, katılım ve oran (T10.3)

- **Task:** [CU-z8r3feb69k · 122 · E10-T03 · Etkinlik başına kayıt, katılan sayısı ve katılım oranını göster; eşleşmeyen kayıt uyarısı](https://app.clickup.com/t/z8r3feb69k)
- **AC:** US-10.2.1: AC-1, 2, 3, 4, 5, 6, 7, 10, 11, 12 · US-10.2.3: AC-1–6
- **Kod:** [`lib/etkinlik-katilimi.ts`](../../lib/etkinlik-katilimi.ts) (kurallar, saf; T10.4 ile ortak) · [`features/etkinlikler/KatilimSayilari.tsx`](../../features/etkinlikler/KatilimSayilari.tsx) (detay ve liste satırı)
- **Veri:** T10.1'in tek okuması (`etkinlikVerisiniOku`). Günlük katılım satırları orada etkinlik başına sayıya çevrilir; tarayıcıya kişi bilgisi gitmez, yalnızca sayılar gider. Bu yüzden erişim kaydı gerekmez.

> **Hesap divizyon-veri'de, TS karşılığı devre dışı (21 Aralık 2026).** Etkinlik başına sayılar `izleme.gunluk_katilim_etkinlikleri(p_kisiler = program üyeleri)`'nden, ad listeleri `izleme.gunluk_etkinlik_katilimlari`'ndan gelir (divizyon-veri#319). `etkinlikKatilimlari` `@deprecated`; ekranlar çağırmaz.

## Kurallar

| Konu             | Kural                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Katılan          | Katıldı + Online. Mazeretli ve Katılmadı sayılmaz. Kişi aynı etkinlikte bir kez sayılır. Ekranda "etkinlik katılımı".                                         |
| Oran             | Katılan ÷ kayıt olan, bir ondalıkla ("%19,6"; tam sayı "%20,0"). %100'ü aşabilir; "kayıtsız katılan" yok. Kayıt yoksa (ya da Luma'da 0 kayıt) "Kayıt yok".    |
| Gerçekleşmemiş   | T10.2 durumu Planlandı ise yalnızca kayıt; katılım alanında "Etkinlik henüz gerçekleşmedi", 0 yazılmaz.                                                       |
| Kesinleşme       | Ertesi gün 23:59'a kadar (Türkiye saati) katılan mevcut kayıtlarla görünür; oran yerine "Katılım oranı etkinliğin ertesi günü 23:59'dan sonra hesaplanır".    |
| Sprint etkinliği | Teknik Atölye: yalnızca katılan. Kayıt, oran ve düşük katılım etiketi yok.                                                                                    |
| Eşleşmeyen       | Yalnızca Günlük kaydı. Katılana girmez; sayıların yanında "X kayıt eşleşmedi", detaydan `/eslesmeyen-kayitlar?kaynak=gunluk&alan=participant`. Luma için yok. |

## Ortak değerler (T10.4)

`KatilimSayilari`: `{ katilan, kayit, oran, kesinlesti }`. Değer o etkinlikte yoksa `null`.

## Luma

Luma verisi CSV olarak gelecek (Selçuk, 12 Aralık 2026). Gelene kadar kayıt alanı "Etkinlik verisi henüz alınmadı: Luma kayıtları" gösterir. Kayıt sayısı, oran ve "Kayıt yok" kriterleri Luma CSV aktarımına bağlı ayrı karta kaldı; kurallar burada hazır, kaynak gelince değişmez.
