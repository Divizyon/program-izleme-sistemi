# Üretim görünümü: ürün listesi ve olgunluk dağılımı (E4-T04)

- **Task:** [CU-z8r3feb6nb · 128 · E4-T04 · Üretim görünümünde ürün listesini ve olgunluk dağılımını göster](https://app.clickup.com/t/z8r3feb6nb)
- **AC:** AC-06.1–06.9 (US-6) · AC-07.1–07.4 (US-7)
- **Adres:** `/uretim`, yalnızca Direktörlük (`direktor`). Ekip üyelerinin adları göründüğü için ekran bireysel sayılır.
- **Kod:** [`features/uretim-urunleri/urunler.ts`](../../features/uretim-urunleri/urunler.ts) (kurallar, saf) · [`features/uretim-urunleri/veri.ts`](../../features/uretim-urunleri/veri.ts) (okuma, server-only)
- **Veri:** T-4.3/T-4.4/T-4.6 okuması (`marketplaceUrunleriniGetir`, [marketplace-eslestirme.md](marketplace-eslestirme.md)); sprint adları `ortak.sprints`, üye adları `ortak.users` (RLS). Tarayıcıya üye kimliği gitmez.

## Liste (US-6)

| Alan         | Kural                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Ürün         | Ad Marketplace sayfasını yeni sekmede açar; bağlantısı yoksa bağlantısız. Geçmiş dönem ürünü "Geçmiş dönem" etiketiyle.                   |
| Ekip üyeleri | Ortak listedeki üyenin adı; ortak listede olmayan üye "Eşleşmedi".                                                                        |
| Sprint       | Ortak listedeki sprintin adı; ortak listede yoksa (ya da Sprint case ürününde boşsa) "Eşleşmedi"; kaynağı Sprint case olmayan üründe boş. |
| Olgunluk     | Demo · Beta · Yayında · Durduruldu (`marketplace.maturity_levels`); boşsa "Belirtilmemiş".                                                |
| Kaynak       | Sprint case · Ekip projesi · Partner projesi (`marketplace.sources`).                                                                     |
| İlk yayın    | `published_at`'in Türkiye günü (GG.AA.YYYY); boşsa "Belirtilmemiş".                                                                       |
| Yayın durumu | Yayımlandı · Arşivlendi. Taslaklar görünümde hiç yok.                                                                                     |

- **Varsayılan:** yalnızca Yayımlandı; Arşivlendi "Yayın durumu" filtresiyle. Sıra: ilk yayın tarihi yeniden eskiye, tarihsizler sonda, sonra ad.
- **Filtreler:** yayın durumu (çoklu), sprint (ürünlerde geçen sprintler; ad ve tarih aralığı), olgunluk seviyesi.
- Görüntülenme bilgisi gösterilmez.

## Dağılım (US-7)

- Süzülmüş listeden, geçmiş dönem ürünleri hariç: dört seviyenin her biri için ürün sayısı ve "Sayılan ürün".
- Dört seviyenin toplamı sayılan ürün sayısına eşittir. Seviyesi boş ürün varsa ayrıca yazılır (bkz. açık soru).
- Filtre değişince dağılım da değişir. Seviyeye tıklayınca liste o seviyeye süzülür; aynı seviyeye yeniden tıklayınca süzme kalkar.

## Sprint bazında ürün çıktısı (US-8 · E4-T05)

- **Task:** [CU-z8r3feb6nc · 129 · E4-T05 · Üretim görünümünde sprint bazında ürün çıktısını göster](https://app.clickup.com/t/z8r3feb6nc) · **AC:** AC-08.1–08.4
- **Kod:** [`features/uretim-urunleri/sprint-ciktisi.ts`](../../features/uretim-urunleri/sprint-ciktisi.ts) (saf) · veri aynı okumadan (`veri.ts`), yeni okuma yok.
- Ürün listesinin altında ayrı bölüm. Listenin filtrelerinden bağımsızdır: bütün yayımlanmış ve arşivlenmiş ürünlerden hesaplanır.
- Her sprint için yayımlanmış ve arşivlenmiş ürün sayısı ayrı yazılır. Sprintler başlangıç gününe göre sıralıdır.
- Hiç ürünü olmayan sprint de listelenir; sayıları 0 görünür (Beyza, 12 Aralık).
- Sprint satırı açılınca o sprintin ürünleri ada göre listelenir (ad, Marketplace bağlantısı, yayın durumu). Ekip üyeleri gösterilmez.
- Kaynağı Sprint case olan ama sprinti ortak listede bulunmayan (ya da boş olan) ürün **"Sprint bilinmiyor"** grubuna girer; grup yalnızca içinde ürün varsa en sonda görünür.
- Kaynağı Sprint case olmayan ürün ve geçmiş dönem ürünü sprint çıktısına girmez.

## Ürünler panosu (PO, 23 Aralık)

- **Bağlantı:** Her üründe "Ürüne git" yazar ve ürünün Marketplace sayfasını açar; durdurulan üründe de. Ürünün sayfası yoksa Marketplace ana sayfası açılır. `MARKETPLACE_SITE_URL` boşsa adres `https://marketplace.divizyon.dev/`.
- **Örnek olgunluk:** Olgunluğu Marketplace'te girilmemiş ürün (ör. 2024 Güz) bu panoda ürün kimliğinden sabit üretilen örnek bir seviyeyle sayılır (`ornekOlgunluk`). Kaydedilmez, ekranda örnek olduğu yazmaz. Gerçek seviyeler girilince silinir.
- **Kutu fotoğrafları:** Program ve olgunluk kutularının arkasında soluk fotoğraf durur (`public/kutu-fotograflari/<kod>.jpg`); kutunun rengi kalır. Kategori kutuları düz renktir. Hepsi CC0:
  - `yazilim`: stocksnap.io FSPLFPQBCZ · `animasyon`: rawpixel.com 5911590 · `yeni_medya`: stocksnap.io TBGNSSQV6B · `demo`: stocksnap.io DZ1EFM9PIK
  - `live`: Wikimedia Commons, Falcon 9 kalkışı · `beta`: Wikimedia Commons, "Richtige Höhe der Befestigung am Stativ.jpg" · `discontinued`: Wikimedia Commons, "Stop sign 2.jpg"

## Kararlar

- **Seviyesi boş ürün:** Görünüm olgunluk seviyesini boş verebilir (şema izin veriyor). Böyle bir ürün listede "Belirtilmemiş" görünür, sayılan ürünlere girer, dört seviyenin hiçbirine girmez; dağılımın altında "Olgunluk seviyesi belirtilmemiş N ürün" diye ayrıca yazılır. Böylece dört seviye + belirtilmemiş = sayılan ürün.
- **Erişim kaydı (Kural 5):** Ekran ekip üyelerinin adlarını gösterdiği için bireyseldir. Veri gösterilmeden önce, ekrana adı giden her eşleşmiş üye için `izleme.participant_access_log`'a bir kayıt yazılır (`screen = 'uretim_urunleri'`, tek istek). "Eşleşmedi" olan üye için kayıt yazılmaz. Kayıt yazılamazsa ekran "Erişim kaydı yazılamadığı için ürünler gösterilemiyor." der ve ürünleri göstermez. Veritabanında `participant_access_log_screen_check` kısıtına `uretim_urunleri` eklenmesi gerekiyor (divizyon-veri; Selçuk açacak). O gelene kadar kayıt yazılamaz ve ekran ürünleri göstermez.
