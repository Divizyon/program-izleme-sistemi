# Filtreleri Sıfırla

- **Task:** [CU-z8r3fe99jp · 078 · T-38.1 · 'Filtreleri Sıfırla' butonunu ekle](https://app.clickup.com/t/z8r3fe99jp)
- **Story:** US-38 · **Karşıladığı AC'ler:** AC-38.1, AC-38.2
- **Kod:** [`lib/filtreleri-sifirla.ts`](../../lib/filtreleri-sifirla.ts) · buton: [`components/FiltreleriSifirla.tsx`](../../components/FiltreleriSifirla.tsx) · testler: [`lib/filtreleri-sifirla.test.ts`](../../lib/filtreleri-sifirla.test.ts)
- **Dayandığı kural:** [Ortak filtre](ortak-filtre.md) (T-35.0); varsayılanlar oradan gelir.
- **Bağlı ekran:** Katılımcı devam listesi (`/katilim/katilimcilar`, T-21.1)

## Kural

- **Görünürlük:** Buton filtre çubuğunda yalnızca ekip, tarih ya da devam filtresinden biri varsayılandan farklıysa görünür. Varsayılan durumda (ilk açılış) hiç render edilmez. Adreste gelen geçersiz değerler zaten varsayılana düştüğü için butonu göstermez.
- **Sıfırlama:** Ekip = Tümü, Tarih = Tüm Program, Devam filtresi = Kapalı. Değerler `ORTAK_FILTRE_VARSAYILAN`'dan alınır.
- **Sıralama:** Filtre sayılmaz; sıfırlamada korunur ve tek başına değişmişse butonu göstermez.
- **Veri:** Buton yeni adrese giden bir bağlantıdır; adres değişince ekran veriyi sunucuda yeniden okur. JavaScript gerektirmez.

## Tamamlanma koşulları

| Koşul                                                           | Nerede                                                     | Durum |
| --------------------------------------------------------------- | ---------------------------------------------------------- | ----- |
| Varsayılan durumda buton görünmüyor; filtre değişince görünüyor | `sifirlaGorunurMu (AC-38.1)` testleri                      | ✓     |
| Tıklanınca Ekip = Tümü, Tarih = Tüm Program, Devam = Kapalı     | `filtreleriSifirla (AC-38.2)`, `sifirlamaSorgusu` testleri | ✓     |

## Açık soru

1. **Sıralama:** Kart yalnızca ekip, tarih ve devam filtresini sayıyor. Sıralamanın da sıfırlanması istenirse `filtreleriSifirla`'ya `siralama: null` eklemek yeterli.
