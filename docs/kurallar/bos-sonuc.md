# Boş ve eşleşmeyen filtre sonuçları

- **Task:** [CU-z8r3fe99m5 · 100 · T-39.1 · Boş ve eşleşmeyen filtre sonuçlarını göster](https://app.clickup.com/t/z8r3fe99m5)
- **Story:** US-39 · **Karşıladığı AC'ler:** AC-39.1, AC-39.2, AC-39.3, AC-39.4
- **Kod:** [`lib/bos-sonuc.ts`](../../lib/bos-sonuc.ts) · testler: [`lib/bos-sonuc.test.ts`](../../lib/bos-sonuc.test.ts), [`features/katilim-listesi/erisim.test.ts`](../../features/katilim-listesi/erisim.test.ts)
- **Değişen bileşen:** [`components/FiltreleriSifirla.tsx`](../../components/FiltreleriSifirla.tsx) isteğe bağlı `gorunur` alıyor.
- **Dayandığı kurallar:** [Ortak filtre](ortak-filtre.md) (T-35.0), [Devam hesaplama](devam-hesaplama.md) (T-20.0), [Filtreleri Sıfırla](filtreleri-sifirla.md) (T-38.1)
- **Bağlı ekran:** Katılımcı devam listesi (`/katilim/katilimcilar`, T-21.1)

## Kural

Seçili ekip ve tarih aralığında gösterilecek veri yoksa ekran tablo yerine bir mesaj gösterir. Mesaj bir hata değil, filtreyi değiştirme çağrısıdır.

| Sıra | Ne zaman                                                                                      | Mesaj                                                      |
| :--: | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
|  1   | Tarih filtresiyle süzülen program günü yok                                                    | Bu tarih aralığında planlı program günü bulunmamaktadır    |
|  2   | Program günü var, ama seçimdeki katılımcıların aralıktaki etkinliklerde hiç katılım kaydı yok | Seçili ekip ve tarih aralığı için katılım kaydı bulunamadı |

- **Öncelik:** İkisi birden geçerliyse 1. mesaj gösterilir.
- **Program günü:** Programın takvimindeki gün; gelecekteki günler de planlı sayılır.
- **Katılım kaydı (etkinlik bazında; PO, 6 Aralık 2026, T-20.0):** Seçimde görünen (seçili ekiplerdeki aktif) bir katılımcıyla eşleşmiş ve seçili aralıktaki bir **etkinliğe** ait kayıt: Katıldı, Online, Katılmadı ya da Mazeretli. Eşleşmemiş kayıtlar ve dört değer dışındaki durumlar sayılmaz. Kaynağın senkronu olsa bile kayıt yoksa 2. mesaj çıkar (PR kararı, 7 Aralık 2026). Kontrol: `etkinlikKaydiVarMi` (`lib/bos-sonuc.ts`).
- **Tablo ve erişim kaydı:** Mesaj varken tablo gösterilmez; görünmeyen satırlar için erişim kaydı yazılmaz.
- **'Filtreleri Sıfırla':** Buton filtre çubuğunda kalır. 2. mesajda filtre varsayılanda olsa bile görünür; diğer durumlarda T-38.1 kuralı geçerlidir (yalnızca bir filtre varsayılandan farklıysa).
- **Payda 0:** Kayıt varken bile bir katılımcının bütün günleri Kayıt eksik olabilir. Oran `oranHesapla` ile hesaplanır; payda 0 ise `null` döner ve ekranda **—** yazar. Hiçbir hücrede `NaN` çıkmaz.
- **Veri okuma durumları (katılımcı listesi, `ListeVerisi`):** her biri ayrı görünür.
  - Program yok: hata değil boş durum; 1. mesaj çıkar.
  - Günlük görünümü yok: katılımcılar oranları **—** ile listelenir (ekip özetiyle aynı); "kayıt yok" mesajı çıkmaz.
  - Katılım okuma izni yok: "Katılım verisini görme izniniz yok."
  - Okuma hatası: "Katılım verisi okunamadı."; hata sunucu log'una yalnızca aşama, kod ve mesajla yazılır.
  - Görünüm okunup boş dönerse (ör. dev'de etkinlik yok) yukarıdaki boş sonuç mesajları çıkar.

## Tamamlanma koşulları

| Koşul                                                                                                                                | Nerede                                     | Durum                                        |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | -------------------------------------------- |
| Program günü olmayan aralıkta 'Bu tarih aralığında planlı program günü bulunmamaktadır' çıkıyor                                      | `AC-39.1` testleri                         | ✓                                            |
| Program günü olup kaydı olmayan seçimde 'Seçili ekip ve tarih aralığı için katılım kaydı bulunamadı' ve 'Filtreleri Sıfırla' çıkıyor | `AC-39.2`, `sifirlaGosterilsinMi` testleri | ✓                                            |
| İkisi birden geçerliyse ilk mesaj gösteriliyor                                                                                       | `AC-39.3` testleri                         | ✓                                            |
| Hiçbir tablo ya da grafikte hata veya NaN yok                                                                                        | `AC-39.4` testi · `formatOran` (T-20.0)    | ✓ Katılım ekranında şu an yalnızca tablo var |

## Açık sorular (PO / Tech Lead)

1. **Varsayılan filtrede 'Filtreleri Sıfırla':** Filtre zaten varsayılandayken buton görünüyor ama tıklanınca aynı sayfaya döner. AC-39.2'yi karşılamak için bırakıldı; istenmiyorsa `sifirlaGosterilsinMi` yerine T-38.1 kuralı kullanılır.
2. **Diğer ekranlar:** Ekip ve tarih filtresi şu an yalnızca katılımcı devam listesinde var. Filtreyi kullanan ekranlar (US-28, 29, 35–38) eklendikçe aynı fonksiyonu kullanmalı.
