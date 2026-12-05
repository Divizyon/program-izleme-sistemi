# Görevin bitiş tarihi ve zaman tahmini

- **Task:** [CU-z8r3fe99gu · 029 · T-7.1 · Bitiş tarihi ve zaman tahmini alanlarını aktarıma ekle](https://app.clickup.com/t/1100340000034725/z8r3fe99gu)
- **Story:** US-07 · **Karşıladığı AC'ler:** AC-07.1, AC-07.2, AC-07.3, AC-07.4, AC-07.5
- **Bağlı olduğu task'lar:** T-5.2 (görev tablosu), T-5.3 (aktarım fonksiyonu), T-10.2 (webhook), T-18.3 (görev geçmişi)
- **Kod:** [`lib/gorev-zaman.ts`](../../lib/gorev-zaman.ts) · testler: [`lib/gorev-zaman.test.ts`](../../lib/gorev-zaman.test.ts)
- **Durum:** Dönüştürme mantığı hazır · kolonlar (divizyon-veri migration) ve aktarıma bağlama bekleniyor

ClickUp'tan gelen bitiş tarihi ve zaman tahmini bu fonksiyonlarla görev tablosuna yazılacak biçime çevrilir; aktarım bu dönüşümü kendi içinde ayrıca yapmaz.

## Kural

**Bitiş tarihi kolonu** (`bitis_tarihi`, tarih ve saat)

1. ClickUp `due_date` alanını UTC milisaniye olarak verir (sayı ya da metin).
2. Değer Türkiye saatine (Europe/Istanbul) göre tarih ve saate çevrilir: `2026-12-10T01:00:00+03:00`.
3. Yalnızca gün alınmaz, saat de saklanır. Böylece ClickUp'ta 10 Aralık 01:00 görünen tarih sistemde de 10 Aralık 01:00 olur, 9 Aralık'a düşmez.

**Zaman tahmini kolonu** (`zaman_tahmini_dk`, dakika)

4. ClickUp `time_estimate` alanını milisaniye olarak verir; değer dakikaya çevrilir: 2 saat 30 dakika → **150**.
5. Dakikanın altındaki kesir en yakın dakikaya yuvarlanır.

**Boş değerler**

6. ClickUp'ta bitiş tarihi ya da zaman tahmini girilmemişse kolon **boş (null)** kalır; **0 yazılmaz**.
7. Ortalama süre gibi hesaplarda boş değerli görevler **hesaba girmez**, sıfır sayılmaz (`ortalamaZamanTahmini`; SQL'de `AVG` de null'ları atlar).

**Değişiklik**

8. ClickUp'ta değer değişince webhook haberi işlendiğinde (T-10.2) aynı görevin satırı yeni değerle güncellenir; eski değer görev geçmişinde saklanır (T-18.3).

## Tamamlanma koşulları

| Koşul                                                    | Nerede                                   | Durum                                |
| -------------------------------------------------------- | ---------------------------------------- | ------------------------------------ |
| Görev tablosunda iki kolon var; migration dev'de hatasız | divizyon-veri migration                  | Bekliyor                             |
| Girilmiş değerler tabloda aynı görünüyor                 | `gorevZamanAlanlari` testleri            | ✓ Mantık · aktarıma bağlama bekliyor |
| 10 Aralık 01:00 önceki güne kaymıyor                     | `bitisTarihiCevir` testleri              | ✓                                    |
| 2 saat 30 dakika → 150 dakika                            | `zamanTahminiDakika` testleri            | ✓                                    |
| Girilmemiş değer boş; 0 yazılmamış                       | `bitisTarihiCevir`, `zamanTahminiDakika` | ✓ Mantık · tabloda deneme bekliyor   |
| Ortalamada boş tahmin hesaba girmiyor                    | `ortalamaZamanTahmini` testleri          | ✓                                    |
| Değişen değer webhook ile birkaç saniyede güncelleniyor  | T-10.2                                   | Bekliyor                             |
| Testi var                                                | `lib/gorev-zaman.test.ts`                | ✓                                    |

## Açık sorular (Tech Lead)

1. **Saatsiz bitiş tarihi:** ClickUp'ta bitiş tarihi yalnızca gün olarak girilebiliyor (`due_date_time: false`). Bu durumda ClickUp'ın gönderdiği saat olduğu gibi mi saklansın, yoksa günün sonu (23:59) mu kabul edilsin?
2. **Kolon adları:** `bitis_tarihi` ve `zaman_tahmini_dk` adları önerildi. divizyon-veri'deki görev tablosunun adlandırmasına uyuyor mu?
3. **Fonksiyonun yeri:** Aktarım divizyon-veri'de Edge Function olarak yazılıyor. Bu dosya oraya taşınmalı mı, yoksa iki repoda ortak mı tutulmalı (T-11.1'deki gibi)?
4. **0 dakika tahmin:** ClickUp'ta 0 girilmiş tahmin "girilmiş" sayılıp ortalamaya giriyor. Doğru mu?
