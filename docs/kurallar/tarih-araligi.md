# Tarih aralığı seçici

- **Task:** [CU-z8r3fe99jm · 076 · T-36.1 · Tarih aralığı seçiciyi ekle](https://app.clickup.com/t/z8r3fe99jm)
- **Story:** US-36 · **Karşıladığı AC'ler:** AC-36.1, AC-36.2, AC-36.3
- **Kod:** [`lib/tarih-araligi.ts`](../../lib/tarih-araligi.ts) · gün gösterimi: `formatGun` ([`lib/tarih.ts`](../../lib/tarih.ts)) · seçici: [`components/TarihAraligiSecici.tsx`](../../components/TarihAraligiSecici.tsx) · testler: [`lib/tarih-araligi.test.ts`](../../lib/tarih-araligi.test.ts), [`features/katilim-listesi/erisim.test.ts`](../../features/katilim-listesi/erisim.test.ts)
- **Dayandığı kurallar:** [Ortak filtre](ortak-filtre.md) (T-35.0; seçim `?baslangic=…&bitis=…` olarak orada tutulur), [Devam hesaplama](devam-hesaplama.md) (T-20.0)
- **Bağlı ekran:** Katılımcı devam listesi (`/katilim/katilimcilar`, T-21.1)

## Kural

- **Gösterim:** Tarihler yalnızca sayıyla, GG.AA.YYYY (`formatGun`). Ay adı kullanılmaz.
- **Seçilebilir günler:** Başlangıç, program başlangıcı ile (seçiliyse) bitiş arasında; bitiş, (seçiliyse) başlangıç ile program bitişi arasında. Program sınırı, programın ilk ve son günüdür.
- **Adresten gelen aralık:** Başlangıç bitişten sonraysa ortak filtre zaten Tüm Program verir. Program dışına taşan aralık da Tüm Program'a düşer (geçersiz değer varsayılana düşer kuralı). Program sınırı bilinmiyorsa (veri yok) aralık olduğu gibi kalır.
- **Boş alan:** İki alan da seçilmezse (ya da yalnızca biri seçilirse) Tüm Program.
- **Hesap:** Oranlar yalnızca seçili aralığın program günleriyle hesaplanır: program günleri `programGunleriniSuz` ile süzülüp devam hesabına (`lib/devam.ts`) verilir. Bugünden sonraki günler devam kuralı gereği zaten sayılmaz.
- **Uygulama:** Seçici, ekip seçicisiyle aynı GET formundadır; "Göster" ile adres değişir ve veri sunucuda yeniden okunur.

## Tamamlanma koşulları

| Koşul                                                                                                | Nerede                                                                                          | Durum |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----- |
| Ay adı değil sayı görünüyor                                                                          | `formatGun`, `aralikMetni (AC-36.1)` testleri · seçicinin altındaki "Seçili / Program" satırı   | ✓     |
| Program başlangıcından önce ve bitişinden sonra gün seçilemiyor; bitiş başlangıçtan önce seçilemiyor | `seciciSinirlari`, `tarihiProgramaSinirla (AC-36.2)` testleri · alanların `min`/`max` değerleri | ✓     |
| Bir haftalık aralıkta oranlar yalnızca o haftanın program günleriyle hesaplanıyor                    | `bir haftalık aralıkta oran (AC-36.3)` ve erişim testleri                                       | ✓     |

## Açık sorular

1. **Takvim:** Seçici tarayıcının kendi tarih alanını (`<input type="date">`) kullanıyor. Alanın içindeki tarih sayıyla görünür, ancak biçimi tarayıcının diline bağlıdır (Türkçe tarayıcıda GG.AA.YYYY) ve açılan takvimin başlığında ay adı yazar. Bu yüzden seçili aralık ayrıca GG.AA.YYYY olarak yazılıyor. Takvimin kendisinin de ay adı göstermemesi isteniyorsa özel bir takvim bileşeni gerekir.
2. **Program dışı aralık:** Adreste program dışına taşan aralık Tüm Program'a düşüyor. Aralığı program sınırına kırpmak istenirse `tarihiProgramaSinirla` değişir.
3. **Veri:** Katılım listesinin verisi henüz bağlı değil (`listeVerisiniOku`); bağlanana kadar program sınırı bilinmez ve seçici yalnızca iki alanı birbirine göre sınırlar.
