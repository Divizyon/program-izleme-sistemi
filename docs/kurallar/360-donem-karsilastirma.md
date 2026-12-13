# 360° iki dönem karşılaştırması (E5-T04)

- **Task:** [CU-z8r3feb6nk · 136 · E5-T04 · İki dönem seçimini ve program, ekip, katılımcı düzeyinde değişim görünümünü yap](https://app.clickup.com/t/z8r3feb6nk)
- **AC:** US-5.2.1, US-5.2.2, US-5.2.3, US-5.2.4 (tümü)
- **Kod:** [`features/degerlendirme-360/donem-karsilastirma.ts`](../../features/degerlendirme-360/donem-karsilastirma.ts) (kurallar, saf) · testler: `donem-karsilastirma.test.ts`
- **Durum:** Hesap katmanı. Ekrana bağlama E5-T01 (#176, "dönem" sorusu), E5-T02 ve E5-T03'ten sonra yapılacak.

## Girdi

360°'ın verdiği katılımcı × yetkinlik × dönem puanı (`PuanKaydi`): dönem (E5-T01 seçeneğinin anahtarı), katılımcı, o dönemdeki ekibi, yetkinlik, değerlendirici (genel, öz, akran, mentor, program yürütücüsü), puan ve akran eşiği bilgisi. Puanlar yeniden hesaplanmaz.

## Kurallar

| Konu             | Kural                                                                                                                                                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Açılış seçimi    | Sonucu olan son iki ardışık dönem: yeni olan karşılaştırma, eski olan başlangıç.                                                                                                                                                                                          |
| Seçim            | Ardışık olmayan iki dönem seçilebilir; aynı dönem iki kez seçilemez ("Aynı dönem iki kez seçilemez."). Hangi kutudan seçilirse seçilsin eski dönem başlangıç olur.                                                                                                        |
| Aradaki dönemler | Ardışık olmayan seçimde aradakiler eskiden yeniye listelenir; değişim yine seçilen iki dönem arasındadır.                                                                                                                                                                 |
| Tek dönem        | "Sonucu olan tek dönem var; karşılaştırma ikinci dönemin sonuçları yayımlanınca yapılabilir."                                                                                                                                                                             |
| Değişim          | Karşılaştırma − başlangıç (360'ın verdiği iki değer). Yön işaret ve yazıyla: ▲ Artış · ▼ Azalış · ● Değişim yok.                                                                                                                                                          |
| Program          | Her yetkinlikte, o dönemde gösterilebilir puanı olan katılımcıların ortalaması; iki dönemin ortalaması ve farkı.                                                                                                                                                          |
| Ekip             | Aynı hesap, ekibin katılımcılarıyla. Katılımcı her dönemde o dönemki ekibine sayılır. Yalnızca bir dönemde sonucu olan ekip: "Yalnızca <dönem> döneminde sonucu var; değişim gösterilmiyor". Ekipler seçilen yetkinlikteki değişime göre (büyükten küçüğe) sıralanabilir. |
| Katılımcı        | Ekiplerine göre gruplu, adla aranır (Türkçe büyük/küçük harf farkı gözetilmez). Değişim değerlendirici türüne göre de görülür.                                                                                                                                            |
| Puan yok         | Bir dönemde değerlendirilmemiş: "<dönem> döneminde değerlendirmesi yok". Bir dönemde akran sayısı 3'ten az (akran ve genel puan): "<dönem> döneminde akran sayısı 3'ten az; bu puan gösterilmiyor". Bu puanlar ortalamalara da girmez.                                    |
