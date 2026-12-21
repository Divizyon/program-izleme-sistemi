# İlerlemeyen yetkinlik listeleri ve özeti (E5-T07)

- **Task:** [CU-z8r3feb6np · 139 · E5-T07 · İlerlemeyen yetkinlik listelerini ve özetini göster](https://app.clickup.com/t/z8r3feb6np)
- **AC:** US-5.4.1–5.4.7 (tümü)
- **Kod:** [`ilerlemeyen-yetkinlikler.ts`](../../features/degerlendirme-360/ilerlemeyen-yetkinlikler.ts) (kurallar, saf) · [`IlerlemeyenYetkinlikler.tsx`](../../features/degerlendirme-360/IlerlemeyenYetkinlikler.tsx) (görünüm)
- **Veri:** E5-T06'nın işaretleri (Esmanur, 12 Aralık): yetkinlik, düzey, tür, karşılaştırma kaynağı, eşik (varsayılan mı), değişim; dönem bazında işaretler ve değerlendirici türüne göre değişim. Eşik burada hesaplanmaz.

## Bu task'ta hesaplananlar

| Konu                    | Kural                                                                                                                                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seçili dönem            | Dönem listesinin sonuncusu (seçili karşılaştırma).                                                                                                                                                                           |
| Ardışık dönem           | Aynı konu (düzey + ekip/katılımcı + yetkinlik) için, seçili dönemden geriye aynı türde kesintisiz işaretli dönem sayısı. İşaretsiz ya da farklı türde dönem sayımı keser. 1 ise "Yalnızca son dönem", fazlaysa "N dönemdir". |
| Program listesi         | İlerleme yok ve geriledi birlikte; "Hepsi / İlerleme yok / Geriledi" ile daraltılır. Geriledi üstte.                                                                                                                         |
| Ekip                    | Her ekibin ilerleme yok ve geriledi sayısı; ekip seçilince işaretli yetkinlikleri; yetkinlik seçilince o yetkinlikte ilerlemeyen bütün ekipler.                                                                              |
| Katılımcı               | Katılımcı seçilince işaretli yetkinlikleri; yetkinlik seçilince ilerlemeyenler ekiplerine göre gruplu; liste ada ya da işaretli yetkinlik sayısına göre sıralanır.                                                           |
| Değerlendirici kırılımı | Kendisi, akran, mentor, program yürütücüsü; sabit sırada. Değişim eşiğin altındaysa "Eşiğin altında". Puan yoksa (ör. 3'ten az akran) "Puan yok".                                                                            |
| Özet                    | İlerleme yok ve geriledi için farklı yetkinlik, ekip ve katılımcı sayısı; sayıya tıklayınca ilgili liste açılır. Düzey düğmelerinde düzey başına ayrı sayılar.                                                               |
| Boş                     | "İşaretlenen yetkinlik yok. Seçili karşılaştırmada her yetkinlik eşiğin üstünde."                                                                                                                                            |

## Panel

- `/degerlendirme` panelinin altında (`Degerlendirme360Paneli` · `ilerleme`). Seçili karşılaştırma panelin dönem seçimidir (E5-T01); dönem sırası seçili seçenek ve ondan eski seçenekler, eskiden yeniye (`karsilastirmaDonemleri`). Dönem değişince görünüm sıfırlanır.
- İşaretler hesaplanamazsa `ilerleme` null'dır ve bölümde "İlerleme işaretleri henüz alınmadı." yazar: kişi düzeyi yetkisi yoksa (karşılaştırma girdisi boş) ya da eşikler okunamadıysa.

## Erişim kaydı (#195 incelemesi, Selçuk 13 Aralık)

- Katılımcı adları görünen her açılışta, gösterilen her katılımcı (katılımcı düzeyi işaret ve kırılım) için bir erişim kaydı; ekran değeri `degerlendirme_360` (dv tarafında değişiklik yok). Kod: [`ilerleme-erisimi.ts`](../../features/degerlendirme-360/ilerleme-erisimi.ts).
- Kişisel veriyi göremeyen role (Kural 5) katılımcı düzeyi hiç gönderilmez, kayıt yazılmaz.
- Kayıt yazılamazsa katılımcı düzeyi gösterilmez; program ve ekip düzeyi görünür.
- Program yürütücüsü puanını ve programın başından bu yana envanter farkını 360 henüz vermiyor; kırılımda "Puan yok" görünmesi doğru.

## Açık

- **E5-T06 bağlantısı (Selçuk, 16 Aralık, "C yolu"):** `Degerlendirme360Ekrani` işaretleri ekranın zaten okuduğu 360 verisinden hesaplar ([`ilerleme-hesabi.ts`](../../lib/degerlendirme-360/ilerleme-hesabi.ts) · `ilerlemeyiHesapla`, hesap `lib/ilerleme-isaretleme.ts`); ikinci bir 360 okuması yapılmaz.
  - Dönemler: E5-T04'ün puanı olan seçenekleri, eskiden yeniye; puanlar E5-T04'ün katılımcı × yetkinlik kayıtları.
  - Envanter: sistem döneminin sprintinin envanter iterasyonu (E5-T05); aynı sprintteki aktarılan dönemler envanter işareti almaz.
  - Eşikler `yetkinlikEsikleriniOku` ile oturumla, 360 okumasıyla aynı anda okunur; eşiği olmayan yetkinlikte varsayılan.
  - İşaretler sayfa açılışında hesaplanır; "Yenile" 360 sonuçlarını yeniler, işaretleri yenilemez (sayfa yenilenince güncellenir).
  - Program İlerlemesi (E6-T05) ve E7-T03 uyarısı `lib/ilerleme-isareti-oku.ts`'i kullanır; 360 okumasının çekirdeği `lib`'e taşınınca (A1, #277) bağlandı ("A yolu" A2).
- **Ortak okuma (A2, Selçuk 15 ve 16 Aralık):** 360 ekranı ve `ilerlemeIsaretleriniOku` aynı okumayı kullanır: [`lib/degerlendirme-360-oku.ts`](../../lib/degerlendirme-360-oku.ts) · `degerlendirme360uOku` (React `cache`, istek başına bir kez). Veritabanı işleri [`lib/supabase/degerlendirme-360-deposu.ts`](../../lib/supabase/degerlendirme-360-deposu.ts) (`features/degerlendirme-360/depo.ts`'ten taşındı).
  - Rol ve izin okumadan önce (`degerlendirmeyiOku`); `pizle_360_*` görünümleri `service_role` ile sunucuda; her okuma `import_log`'a bir satır yazar (yanıttan sonra, `loguDene`).
  - İşaretler ve kırılım dönem sırasına göre eskiden yeniye döner (`ilerlemeyiHesapla`).
  - `ilerlemeIsaretleriniOku` hata olursa, okuma 200 dönmezse ya da eşikler okunamazsa `null` döner, fırlatmaz.
  - Erişim kaydı: 360 ekranı ("ekran") gösterilen kişiler için yazar; işaret okuması ("isaret") yazmaz, çünkü Program İlerlemesi'ne yalnız ekip düzeyi sayılar gider ([dikkat işaretleri](dikkat-isaretleri.md)).
