# "Birden fazla dönem ilerleme yok" uyarısı (E7-T03)

- **Task:** [CU-z8r3febqr4 · 156 · E7-T03 · "Birden fazla dönem ilerleme yok" uyarısını oluştur](https://app.clickup.com/t/z8r3febqr4)
- **AC:** AC-01.6
- **Kod:** [`lib/donemlik-ilerleme-uyarisi.ts`](../../lib/donemlik-ilerleme-uyarisi.ts) (`donemlikIlerlemeYokDurumlari`, saf); kayda adaptör [`lib/uyari-donemlik-ilerleme.ts`](../../lib/uyari-donemlik-ilerleme.ts) (`donemlikDurumlariniCevir`, `donemlikIlerlemeYokKurali`). Testler dosyaların yanında.
- **Bağımlılık:** E7-T01 (uyarı kaydı ve ayarları), E5-T06 ([işaretler](ilerleme-isareti.md)).
- **Durum:** Kural fonksiyonu ve kayıt adaptörü hazır. `lib/supabase/uyari-kurallari.ts` listesine, E5-T06'nın işaret okuması (`ilerlemeIsaretleriniOku`) bağlanınca eklenir; o zamana kadar tür hesaplanmaz.

## Bölüşüm

- **E7-T03 (bu):** Kural fonksiyonu. O an süren durumları (konu, kısa açıklama, değer, eşik, kaynak ekran) döndürür.
- **E7-T01:** Kural fonksiyonunu çağırır; sonucu kayıtlı uyarılarla karşılaştırır: yeni durum için uyarı açar, süreninkini günceller, dönmeyenin uyarısını kapatır. Tür kapalıysa çağırmaz. Devre dışı katılımcı ayrımı da orada.
- **E7-T06:** "Dönem sayısı" eşiğinin düzenlenmesi (en az 1) ve türün aç / kapat ayarı.

## Kurallar

| Konu         | Kural                                                                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kaynak       | E5-T06'nın dönem bazında işaretleri; "ilerleme yok" yeniden hesaplanmaz. Hem iki dönem arası hem dönem içi envanter işareti sayılır; aynı dönemde ikisi birden olsa da dönem bir kez sayılır.                                                                                            |
| Seri         | Aynı konu ve aynı yetkinlik için, güncel (son) dönemden geriye kesintisiz "ilerleme yok" ya da "geriledi" dönemleri (E5-T07'nin ardışık dönem kuralı). "Geriledi" seriye sayılır, seriyi kesmez (İlerleme yok → Geriledi → İlerleme yok = 3 dönem). Yalnız işaretsiz dönem seriyi keser. |
| Açılma       | Seri dönem sayısına (varsayılan 2) ulaşan en az bir yetkinlik varsa. 1 dönemde açılmaz.                                                                                                                                                                                                  |
| Konu         | Katılımcı ve ekip. Program düzeyi uyarı üretmez. Bir konu için tek durum; eşiği geçen yetkinlikler açıklamada.                                                                                                                                                                           |
| Değer / eşik | Değer en uzun seri, eşik dönem sayısı.                                                                                                                                                                                                                                                   |
| Açıklama     | "En az 2 dönemdir üst üste ilerleme yok ya da geriledi: İletişim (3 dönem), Takım (2 dönem)". Uzun seri önce, sonra ada göre.                                                                                                                                                            |
| Kapanma      | Seri kırılınca durum dönmez; E7-T01 uyarıyı bir sonraki hesaplamada kapatır.                                                                                                                                                                                                             |
| Tür ayarı    | İlk kurulumda kapalı (`DONEMLIK_ILERLEME_YOK_ILK_KURULUMDA_ACIK`). Kapalıyken fonksiyon boş döner (E7-T01 zaten çağırmaz).                                                                                                                                                               |
| Dönem sayısı | Tam sayı ve en az 1. Geçersiz değer gelirse varsayılan (2) kullanılır.                                                                                                                                                                                                                   |
| Kaynak ekran | `/degerlendirme` (360° panelindeki ilerlemeyen yetkinlik listeleri).                                                                                                                                                                                                                     |

## Varsayımlar ve açık sorular

- **Seri yetkinlik başına (PO kararı, 14.12):** Seri aynı yetkinlikte sayılır; farklı yetkinliklerin dönemleri birleştirilmez.
- **Geriledi (PO kararı, 14.12):** "Geriledi" de seriye sayılır ve seriyi kesmez.
- **Dönem listesi:** Sonucu olan dönemler beklenir. Sonucu henüz gelmemiş dönem listeye girerse seri kırılmış sayılır.
- **Ekip kimliği:** E5-T06 ekibi adla veriyor; kural fonksiyonunun `konuId`'si ekipte ekip adıdır. Uyarı kaydında konu ve `squad_ref` ekip kimliğidir (`String(ortak.squads.id)`, E7-T01/T02/T04 ile aynı). Adaptör adı, boşlukları kırpılarak `ortak.squads` adıyla birebir eşler (E6-T05 gibi). Eşleşmeyen ekip uyarısı açılmaz; ekibi eşleşmeyen katılımcının uyarısı `squad_ref` boş açılır; aynı adı taşıyan iki ekip varsa ad eşleşmemiş sayılır. Eşleşmeyen tekil ad sayısı loglanır.
- **Kayıt tipi:** Kural fonksiyonu kendi `UyariDurumu`'nu döndürür; adaptör onu E7-T01'in kayıt tipine (`lib/uyari.ts`) çevirir. Bağlantı kaynak ekrandır; kişi adı kayda geçmez.
