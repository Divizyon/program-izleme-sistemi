# Sprintler arası seviye ve puan değişimi

- **Task:** [CU-z8r3fe9jjx · T-3.4 · Sprintler arası seviye ve puan değişimini veren sorguyu yaz](https://app.clickup.com/t/z8r3fe9jjx)
- **Story:** US-3 · **AC:** AC-03.5, 03.15
- **Karar:** PO Sıla Ergezen, 10 Aralık 01:26 (8 Aralık 22:05 kararının yerine geçer)
- **Kod:** [`lib/seviye-degisimi.ts`](../../lib/seviye-degisimi.ts) (TypeScript saf fonksiyon; veri T-3.3'ün okumasından)

## Kural

1. Direktör **herhangi iki sprint** seçer; varsayılan, başlamış son iki sprinttir (`varsayilanSprintler`). Hangisinin önce geldiği **sprintin başlangıç tarihine** göre belirlenir; sprintler ters verilse de önce başlayan "ilk" sayılır.
2. Yalnızca **yetkinlik, değerlendirme türü, kaynak, değerlendirici rolü ve yetkinlik tanımı aynı** olan sonuçlar karşılaştırılır. Seviyeler değerlendirici rolüne göre ayrıdır.
3. **Seviye geçişi** `A → B` olarak döner; yönü (gelişim / aynı / gerileme) 360'ın seviye sırasından (`pizle_360_seviye_v1.level_rank`) gelir.
4. **Seviye listesi değiştiyse** (iki sprintin listesi aynı etiketleri aynı sıralarla içermiyorsa) geçiş dönmez: "Seviye listesi değiştiği için karşılaştırılamaz" bilgisi ve yalnızca puan değişimi döner. Kontrol tek fonksiyondadır: `seviyeListesiAyniMi`. Sprintlerden birinin seviye listesi hiç gelmemişse seviye karşılaştırması yoktur ("karşılaştırılamaz" denmez).
5. **Puanlar yeniden hesaplanmaz:** iki sprintin değeri yan yana ve farkı (`3,5 → 4,2 (+0,7)`). Başlangıç Envanteri–sprint farkı burada hesaplanmaz, 360'tan hazır gelir. Puan yoksa yalnızca seviye değişimi döner.
6. **Boş değerler:** seçilen sprintte sonucu olmayan ya da değeri boş gelen (ör. akran eşiğinin altında kalan) sonuçta o sprintin değeri boş döner; o zaman geçiş ve fark da yoktur.

## Açık konu (360 bekleniyor)

`pizle_360_v1`'in bugünkü seviye satırlarında değerlendirme türü, değerlendirici rolü ve yetkinlik tanımı alanları yok; 10 Aralık kararına göre rol bazlı seviyeler 360'tan gelecek. Fonksiyon bu alanları girdi olarak alır. Epic 4'teki ekran T-3.3 okumasını bu girdiye çevirirken, 360 vermeyen alanlar "360 bekleniyor" olarak gösterilmelidir.
