# Envanter ilerlemesi

- **Task:** [CU-z8r3feb6nm · 137 · E5-T05 · Envanter ilerlemesini katılımcı, ekip ve program düzeyinde göster](https://app.clickup.com/t/z8r3feb6nm)
- **Story:** US-5.3.1, 5.3.2, 5.3.3 (F5.3) · **Bağımlılık:** E5-T01 (dönem seçimi), divizyon-veri#280 (`deg360.pizle_360_envanter_bolum_farki_v1`, `deg360.pizle_360_envanter_cevap_degisimi_v1`); E5-T11
- **Kod:** hesap [`lib/envanter-ilerlemesi.ts`](../../lib/envanter-ilerlemesi.ts) · okuma `depo.ts` / `okuma.ts` · ekran [`EnvanterIlerlemesi.tsx`](../../features/degerlendirme-360/EnvanterIlerlemesi.tsx)
- **Testler:** `envanter-ilerlemesi.test.ts`, `okuma.test.ts` ("envanter ilerlemesi")

## Kaynak

`pizle_360_envanter_bolum_farki_v1` (E5-T11, PO 17 Aralık; eski yetkinlik bazlı `pizle_360_envanter_farki_v1` yeni soru setinde satır üretmediği için bırakıldı): bir satır = katılımcı × iterasyon × ekip × form bölümü; `baseline_score`, `end_score` ve `inventory_gap` (bitiş − başlangıç, aynı iterasyonda) 360'tan hazır gelir. Görünüm yalnız `service_role`'e açık; okumadan önce rol ve kişi düzeyi izni (`degerlendirme_kisi_sonuc`) kontrol edilir. Görünüm dev'de yoksa bölüm "Veri yok" der, 360° ekranı kırılmaz.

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

## Açık uçlu ve puanlanmayan sorular (E5-T11)

- Kaynak `pizle_360_envanter_cevap_degisimi_v1`: katılımcının başlangıç ve bitiş envanterindeki cevapları yan yana (açık uçlu metin, çok seçimli seçenekler).
- Yalnız katılımcı düzeyinde, "Açık uçlu soruları göster" düğmesinin arkasında. Cevaplar sayfayla gelmez; düğmeye her basışta sunucudan okunur (`features/degerlendirme-360/acik-uclu.ts`).
- **23 Aralık (PO, Sıla Aktaş):** Değerlendirme sonuçları ekranında "Envanter cevapları" ve "Envanter ilerlemesi · bölüm bazında" bölümleri gösterilmez. Hesap ve okuma kodu duruyor.
- Kişisel veri: her basış önce erişim kaydına (`degerlendirme_360`, katılımcı kimliğiyle) yazılır; kayıt yazılamazsa cevap gösterilmez. Rol ve kişi düzeyi izni (`degerlendirme_kisi_sonuc`) yeniden kontrol edilir.
- Yalnız yayımlanmış envanterin cevabı gösterilir; iki envanterde de cevabı olmayan soru listelenmez. Ekip ve program düzeyinde cevap metni yoktur.
- "İlerleme yok" işaretleri (E5-T06) dönem içi envanter farkını artık bölüm adıyla kullanır; bölümün yetkinlik eşiği olmadığı için varsayılan eşik geçerlidir.
