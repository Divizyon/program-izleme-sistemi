# Etkinlik verisi: Dijital Günlük ve Luma (T10.1)

- **Task:** [CU-z8r3feb69h · 120 · T10.1 · Dijital Günlük ve Luma etkinlik verisini oku, etkinliklere bağla, güncellik durumunu tut](https://app.clickup.com/t/z8r3feb69h)
- **AC:** US-10.1.4: AC-1, 2, 3, 4 · US-10.2.1: AC-11 (veri kısmı), AC-13
- **Kod:** [`lib/luma.ts`](../../lib/luma.ts) (Luma kuralı, saf) · [`lib/etkinlik-verisi.ts`](../../lib/etkinlik-verisi.ts) (ekran modeli, saf) · [`lib/etkinlik-verisi-oku.ts`](../../lib/etkinlik-verisi-oku.ts) (tek giriş noktası, server-only)
- **Kullanan ekranlar:** T10.2 – T10.5 `etkinlikVerisiniOku()` ile okur; kaynakları kendileri okumaz.

Etkinlik ve kayıt verisi Program İzleme'ye kopyalanmaz (K4). Ekran açılınca ve "Yenile"de iki kaynak da okunur.

## Kaynaklar

| Kaynak         | Ne verir                                                                                                      | Nasıl okunur                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Dijital Günlük | Etkinlik listesinin tek kaynağı: ad, tür, gün, başlangıç ve bitiş saati; kişi, durum, etkinlik günündeki ekip | `gunluk.pizle_gunluk_katilim_v1`, `service_role` (T-1.1 okuması, `squad_id` eklendi) |
| Luma           | Yalnızca onaylı (Going) kayıtların sayısı ve kayıt olanların adı                                              | Henüz belli değil (aşağıda açık konu); o gelene kadar okunmaz                        |

Luma'da sayılmayanlar: bekleme listesi (`waitlist`), onay bekleyen (`pending_approval`), davetli (`invited`), reddedilen ve iptal eden (`declined`), `session`. Luma'da check-in kullanılmaz; katılan sayısı Günlük işaretlerinden gelir. Kayıt ile katılım kişi düzeyinde eşleştirilmez.

## Bağlama

1. Luma etkinliği Günlük etkinliğine **aynı adla** bağlanır. Ad karşılaştırmasında baştaki ve sondaki boşluk atılır, iç boşluklar teke iner, büyük/küçük harf (Türkçe) gözetilmez.
2. Aynı adı taşıyan birden çok etkinlik varsa (Günlük'te ya da Luma'da) **tarih de** eşleşir: Luma başlangıcının Türkiye günü = Günlük günü.
3. Ad ve tarih birlikte tek bir Luma etkinliğine inmiyorsa bağlanmaz.
4. Karşılığı olmayan Günlük etkinliğinde kayıt alanı **"Kayıt yok"**. Günlük'te karşılığı olmayan Luma etkinliği listeye girmez.

## Güncellik

Her kaynağın her okuması `izleme.import_log`'a yazılır (`source` `gunluk` ya da `luma`, `mode` `screen`). Ekranda her kaynağın son güncellenme zamanı ayrı görünür.

| Durum                                      | Ekranda                                                                                                              |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Kaynak bu yenilemede okunamadı             | "Etkinlik verisi güncellenemedi: <kaynak>. Son başarılı güncelleme: <zaman>." Ekran son başarılı veriyle devam eder. |
| Kaynaktan hiç veri alınmadı                | "Etkinlik verisi henüz alınmadı"; boş liste ya da 0 gösterilmez                                                      |
| Etkinliğin bir bilgisi eksik (ör. tür yok) | Etkinlik listede kalır, eksik alanda "Belirtilmemiş"                                                                 |

Son başarılı güncelleme, sonucu `success` ya da `partial` olan son satırdır (`lib/yenileme.ts` ile aynı). Veri kopyalanmadığı için son başarılı veriyi ekranda tutmak ekranın işidir (`korunanIcerik`).

## Açık konular

- `import_log.source` kısıtı `luma`'yı henüz kabul etmiyor; divizyon-veri'de kısıta `luma` eklenmeli. O gelene kadar Luma log'u yazılamaz (okuma bozulmaz, sunucu log'una düşer) ve Luma'nın son güncellemesi "Henüz güncellenmedi" görünür.
- **Luma verisinin yolu:** API anahtarı verilmeyecek; veri başka bir yolla (MCP) çekilecek. Verinin Supabase'te hangi tabloya ya da görünüme, hangi alanlarla geleceği belli değil. O gelene kadar `etkinlikVerisiniOku()` Luma için `LUMA_KAYNAGI_YOK` kullanır: Luma okunmaz, ekranda "Etkinlik verisi henüz alınmadı: Luma kayıtları" görünür, kayıt alanı bilinmiyor olur. Kaynak gelince yalnızca `LumaOkumaBagimliliklari`'nı gerçekleyen server-only bir depo yazılır; sayma, bağlama ve güncellik kuralı değişmez.
- `gunluk` log satırlarını hem katılım hem aktiflik okuması yazar; Günlük'ün son güncellemesi ikisinin sonuncusudur.
