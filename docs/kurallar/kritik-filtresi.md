# "Yalnızca Kritik Durumdakileri Göster" filtresi

- **Task:** [CU-z8r3fe99jj · 074 · T-28.1 · 'Yalnızca Kritik Durumdakileri Göster' filtresini ekle](https://app.clickup.com/t/z8r3fe99jj)
- **Story:** US-28 · **Karşıladığı AC'ler:** AC-28.1–28.6
- **Bağlı olduğu task'lar:** T-26.0 (durum sınıflandırma), T-26.1 (ekip etiketleri), T-27.1 (kritik katılımcılar), T-35.0 (ortak filtre davranışı)
- **Kod:** [`lib/kritik-filtresi.ts`](../../lib/kritik-filtresi.ts) · testler: [`lib/kritik-filtresi.test.ts`](../../lib/kritik-filtresi.test.ts)
- **Ekran:** katılımcı devam listesi (`/katilim/katilimcilar`); ekip özetinden 22 Aralık'ta kalktı (Ekip özeti V1 tuvali); düğme [`components/KritikFiltresiDugmesi.tsx`](../../components/KritikFiltresiDugmesi.tsx)

## Kural

| Filtre | Listede kalan                                     |
| ------ | ------------------------------------------------- |
| Kapalı | Bütün satırlar (varsayılan, T-35.0)               |
| Açık   | Kritik ve Sınırda satırlar; Normal satırlar çıkar |

- Ekip listesi ve katılımcı listesi aynı filtreyi kullanır.
- Satırların sırası ve etiketleri değişmez; Kritik ve Sınırda satırlar T-26.0'daki etiketleriyle görünür.
- Filtre kapatılınca liste ilk hâline döner; filtre veriyi değiştirmez, yalnızca gösterimi daraltır.
- Oranı hesaplanamayan satır ("—", durumu yok) filtre açıkken çıkar: Kritik ya da Sınırda olduğu bilinmiyor.
- Filtre açıkken hiç satır kalmazsa: **"Kritik eşiğin altında ekip veya katılımcı bulunmuyor."**
- Filtrenin açık/kapalı bilgisi T-35.0'daki ortak filtre durumunda tutulur; sayfadaki bütün kart, tablo ve grafikler aynı anda güncellenir.

## Tamamlanma koşulları

| Koşul                                                                                  | Nerede                                                     | Durum |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----- |
| Filtre açıkken Normal satır yok; Kritik ve Sınırda T-26.0 etiketleriyle ayrı görünüyor | `kritikFiltresiUygula` testleri; iki ekranda Durum sütunu  | ✓     |
| Kapatınca satır sayısı ilk hâline dönüyor                                              | "kapatınca liste ilk hâline döner"                         | ✓     |
| Kayıt yoksa 'Kritik eşiğin altında ekip veya katılımcı bulunmuyor.' yazıyor            | "boş metni döner" testleri; iki ekranda tablo yerine metin | ✓     |

- Düğme bir bağlantıdır: `?devam=kritik` ekler ya da kaldırır, diğer filtreler (ekip, tarih, sıralama) korunur.
- Katılımcı listesinde erişim kaydı yalnızca filtreden sonra görünen satırlar için yazılır.
- Kritik devamsızlar ayrı bir ekran değildir; `/katilim/kritik` girdisi yetki listesinden kaldırıldı.

## Açık sorular (PO / Tech Lead)

1. **"Eşiğin altında" ve Sınırda:** Boş liste metni "kritik eşiğin altında" diyor, ama Sınırda (oran = eşik) satırlar da filtrede kalıyor. Metin "Kritik ya da Sınırda durumda ekip veya katılımcı bulunmuyor." olarak mı düzeltilmeli?
2. **AC-28.4:** Görevdeki nota göre 'US-07' referansı 'US-26' olarak düzeltilmeli.
3. ~~Durum tipi~~: T-26.0 geldi; `Durum` artık `lib/durum.ts`'ten.
4. **Kayıt eksik katılımcı:** T-27.1'e göre kayıt eksikliği olan katılımcı Kritik'e düşmüyor, "Kayıt eksik" etiketi alıyor. Bu katılımcılar filtre açıkken görünmeli mi?
