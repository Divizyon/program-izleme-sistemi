# Envanter ilerlemesi

- **Task:** [CU-z8r3feb6nm · 137 · E5-T05 · Envanter ilerlemesini katılımcı, ekip ve program düzeyinde göster](https://app.clickup.com/t/z8r3feb6nm)
- **Story:** US-5.3.1, 5.3.2, 5.3.3 (F5.3) · **Bağımlılık:** E5-T01 (dönem seçimi), divizyon-veri#215 (`deg360.pizle_360_envanter_farki_v1`)
- **Kod:** hesap [`features/degerlendirme-360/envanter-ilerlemesi.ts`](../../features/degerlendirme-360/envanter-ilerlemesi.ts) · okuma `depo.ts` / `okuma.ts` · ekran [`EnvanterIlerlemesi.tsx`](../../features/degerlendirme-360/EnvanterIlerlemesi.tsx)
- **Testler:** `envanter-ilerlemesi.test.ts`, `okuma.test.ts` ("envanter ilerlemesi")

## Kaynak

`pizle_360_envanter_farki_v1`: bir satır = katılımcı × iterasyon × yetkinlik; `baseline_score`, `end_score` ve `inventory_gap` (bitiş − başlangıç, aynı iterasyonda) 360'tan hazır gelir. Görünüm yalnız `service_role`'e açık; okumadan önce rol ve kişi düzeyi izni (`degerlendirme_kisi_sonuc`) kontrol edilir. Görünüm dev'de yoksa bölüm "Veri yok" der, 360° ekranı kırılmaz.

## Kurallar (Tech Lead, 12 Aralık)

- **Dönem içi:** 360'ın `inventory_gap`'i gösterilir; Program İzleme farkı yeniden hesaplamaz. Başlangıç ya da bitiş yoksa "—" ve beklenen sonuç ("Başlangıç envanteri bekleniyor" vb.).
- **Yalnız yayımlanmış:** sonuç durumu `published` olmayan envanter puanı gösterilmez; o zaman fark da gösterilmez.
- **Programın başından bu yana:** 360 bu farkı henüz vermiyor; bölüm "Veri yok" kalır (`pizle_360_v1.baseline_gap` okunmaz, 11 Aralık kararı).
- **Ekip ve program:** katılımcı farklarının ortalaması (kart kararı, 10 Aralık); yanında ortalamaya giren katılımcı sayısı. Farkı boş olan katılımcı sayıya ve ortalamaya girmez. Ekip ortalaması program ortalamasıyla yan yana görünür.
- **Yön (program):** ortalama iki ondalığa yuvarlanınca 0 ise "Değişim yok", büyükse "Artış", küçükse "Azalış"; ok ve metinle, renge bağlı değil.
- **Sırayla:** seçili iterasyona kadar her iterasyonun ilerlemesi; program, ekip ya da katılımcı düzeyinde.

## Varsayımlar

- **Dönem = iterasyon:** 360 envanteri sprint başına değil iterasyon ("proje") başına eşliyor. Dönem seçicide seçili sprintin iterasyonu gösterilir; sprinti olmayan (aktarılan eski) dönemde "iterasyon bilinmiyor" yazar.
- **Katılımcının ekibi:** o iterasyonun sprintlerindeki 360 sonuç satırındaki ekip.
- **Gösterilmeyen satırlar:** iterasyonu boş (eşlenmemiş eski) envanter ve ortak listede olmayan ya da pasif kişi (360 ekranındaki eşleşmeyen kişi kuralı).
- **Aynı kişi ve yetkinlikte birden fazla satır:** farkı olan satır seçilir.
