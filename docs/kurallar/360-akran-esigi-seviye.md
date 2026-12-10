# 360: akran eşiği ve rol bazlı seviye

- **Task:** [CU-z8r3fe99hj · 051 · T-3.3 · 360 okuma sorgusunu yaz](https://app.clickup.com/t/z8r3fe99hj)
- **PO kararı:** Sıla Ergezen, 10 Aralık 01:26 (öncekilerin yerine geçer)
- **Kod:** [`features/degerlendirme-360/akran-esigi.ts`](../../features/degerlendirme-360/akran-esigi.ts), [`seviye-adaptoru.ts`](../../features/degerlendirme-360/seviye-adaptoru.ts), okuma [`okuma.ts`](../../features/degerlendirme-360/okuma.ts)

## Akran eşiği

1. 360, bir dönemde 3'ten az akranı (`rater_type = teammate`) olan katılımcıda akran puanını ve genel dönem puanını boş verir.
2. Program İzleme kişi puanlarında bu durumu `akranEsigiAltinda` ile işaretler ve akran ile genel puanı boş gösterir (360 dolu gönderse bile).
3. Eşik altı şöyle bilinir: akran puanı boş **ve** dönemin ilişki satırları varsa farklı akran sayısı 3'ten az; ilişki satırı yoksa yalnızca akran puanının boş olması. Akran puanı dolu geldiyse 360 eşiği geçmiş sayar, Program İzleme bunu ezmez.
4. Kim kime görünümünde (`pizle_360_iliski_v1`) eşik uygulanmaz.
5. Görünümlerde akran açık uçlu metni yok; metin geldiğinde eşik altında o da boş gösterilecek.

## Rol bazlı seviye ve T-3.4

6. Seviyeler değerlendirici rolüne göre ayrıdır; karşılaştırma yalnızca yetkinlik, değerlendirme türü, kaynak, rol ve yetkinlik tanımı aynı olan sonuçlar arasında yapılır (T-3.4, [`seviye-puan-degisimi.md`](seviye-puan-degisimi.md)).
7. `pizle_360_v1`'in seviye satırlarında bugün değerlendirici rolü ve yetkinlik tanımı yok. Adaptör bu durumda sonuç üretmez; ekran "360 bekleniyor: değerlendirici rolü, yetkinlik tanımı" yazar.
8. Alanlar görünüme eklenince yalnızca `sonucSatirindan()` güncellenir.

## Açık

- Rol ve tanım alanlarının adı 360 squad'ıyla (Ahmet Özçelik) netleşecek.
