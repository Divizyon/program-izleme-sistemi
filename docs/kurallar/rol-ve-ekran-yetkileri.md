# Ortak rol ve ekran yetkileri

- **Task:** [CU-z8r3fe99f7 · 005 · T-21.0 · Ortak rol ve ekran yetkilerini yaz](https://app.clickup.com/t/z8r3fe99f7)
- **Kullanan story'ler:** US-21, 22, 23, 27, 30, 31 (US-20 ekranı da matriste); US-46 ekip listesi (T-46.1)
- **Karşıladığı AC'ler:** AC-21.3, AC-23.2, AC-23.3, AC-27.3, AC-30.3
- **Dayanak:** Ortak Kararlar, Kural 2 ve 5 · PO kararı (5 Aralık 2026, tek rol) · [ADR-0007](../../ADR.md) (davetli giriş, rol `users.kullanici_rol`'den) · [ADR-0016](../../ADR.md) (RLS + sunucuda rol kontrolü)
- **Kod:** [`lib/yetki.ts`](../../lib/yetki.ts) · testler: [`lib/yetki.test.ts`](../../lib/yetki.test.ts)
- **Durum:** PO kararına göre tek role indirildi (5 Aralık 2026); Tech Lead onayı bekliyor

Bir ekran "kim görebilir?" sorusunu kendi içinde cevaplamaz; bu matrisi kullanır.

## Kurallar

| Kural   | Metin                                                                       |
| ------- | --------------------------------------------------------------------------- |
| Kural 2 | Program İzleme'ye yalnızca Direktörlük girer.                               |
| Kural 5 | Kişiye ait veri Direktörlüğe açılır; kişisel veriye her erişim kayda geçer. |
| Kural 6 | **Kaldırıldı** (PO, 5 Aralık 2026). Direktörlük bireysel veriyi de görür.   |

Yetkisiz erişim **403** döner.

**PO kararı (5 Aralık 2026):** Uygulamada tek rol var: Direktörlük. Programı yürüten ekip Direktörlük sayılır. Program ekibi rolü, mentor ve katılımcı erişimi yoktur. Kişisel veriye her erişim kullanıcı, tarih-saat ve katılımcıyla kayda geçer.

## Roller

Rol, `getClaims()` ile bulunan kullanıcının `ortak.user_roles` atamalarından (izleme uygulaması) kullanıcının oturumuyla okunur: [`lib/oturum.ts`](../../lib/oturum.ts). Süresi dolmuş atama sayılmaz. Rol anahtarı divizyon-veri'deki izleme rol kataloğuyla aynıdır (T-21.2). Kod yalnızca bu değeri tanır:

| Değer           | Kim                                       | Program İzleme'ye girer mi? |
| --------------- | ----------------------------------------- | --------------------------- |
| `direktor`      | Direktörlük (programı yürüten ekip dahil) | Evet, bütün ekranlar        |
| başka her değer | Katılımcı, mentor, rolü olmayan hesap     | Hayır                       |

Bilinmeyen, boş ya da farklı yazılmış değer (`direktorluk`, `program_ekibi` dahil) rol sayılmaz: şüphede yetki kapalı kalır.

## Veri türü

- **Toplu:** ekip, squad ya da program düzeyinde sonuç. Kişi adı, kişi bazlı sayı ve kişi bazlı uyarı **içermez**.
- **Bireysel:** bir katılımcıya ait herhangi bir değer içerir (ad, oran, gün listesi, uyarı, değişim).

Bir ekranda tek bir bireysel alan varsa ekran bireyseldir.

## Matris

✓ açılır · ✗ 403

| Ekran                                    | Story       | Veri     | Direktörlük | Rolü yok |
| ---------------------------------------- | ----------- | -------- | :---------: | :------: |
| Direktörlük özeti                        | IZL-US8.1.1 | Toplu    |      ✓      |    ✗     |
| Raporlar                                 | US-9.1.1    | Toplu    |      ✓      |    ✗     |
| Ekip özet tablosu                        | US-20       | Toplu    |      ✓      |    ✗     |
| Katılımcı devam listesi                  | US-21       | Bireysel |      ✓      |    ✗     |
| Katılımcı listesi (şimdilik boş)         | —           | Toplu    |      ✓      |    ✗     |
| Katılımcının etkinlik detayı             | US-22       | Bireysel |      ✓      |    ✗     |
| Program geneli ve squad bazlı toplu oran | US-23       | Toplu    |      ✓      |    ✗     |
| Günlük aktifliği                         | US-1        | Toplu    |      ✓      |    ✗     |
| Kritik eşik                              | US-25       | Toplu    |      ✓      |    ✗     |
| Haftalık ortalama devam grafiği          | US-30       | Toplu    |      ✓      |    ✗     |
| Ekiplerin haftalık devam karşılaştırması | US-32       | Toplu    |      ✓      |    ✗     |
| Ekiplerin haftalık değişimi              | US-31       | Toplu    |      ✓      |    ✗     |
| Etkinlikler                              | US-10.1     | Toplu    |      ✓      |    ✗     |
| Ürün listesi ve olgunluk dağılımı        | US-6        | Bireysel |      ✓      |    ✗     |
| Ürün detayı ve olgunluk geçmişi          | US-9        | Toplu    |      ✓      |    ✗     |
| Katılımcıların haftalık değişimi         | US-31       | Bireysel |      ✓      |    ✗     |
| Ekip listesi ve aktif sprintleri         | US-46       | Toplu    |      ✓      |    ✗     |
| Program İlerlemesi                       | F6.1        | Toplu    |      ✓      |    ✗     |
| Ekip detayı: üyelerin 360° puanları      | F6.1        | Bireysel |      ✓      |    ✗     |
| Sprint başlangıç planı ve teslimler      | US-41       | Toplu    |      ✓      |    ✗     |
| İlk ve güncel plan                       | US-44       | Toplu    |      ✓      |    ✗     |
| Kapanmış sprint sonucu                   | US-45       | Toplu    |      ✓      |    ✗     |
| Program Raporu                           | US-9.2.1    | Toplu    |      ✓      |    ✗     |
| Ürün hedefi                              | F6.4        | Toplu    |      ✓      |    ✗     |
| Eşleşmeyen kayıtlar                      | US-17       | Toplu    |      ✓      |    ✗     |
| Erişim kayıtları                         | US-5.5.3    | Bireysel |      ✓      |    ✗     |
| Kaynak durumu                            | US-12       | Toplu    |      ✓      |    ✗     |
| 360° değerlendirme sonuçları             | US-3        | Bireysel |      ✓      |    ✗     |
| İlerleme yok eşikleri                    | US-5.4.8    | Toplu    |      ✓      |    ✗     |

Veri türü yetkiyi artık değiştirmiyor, ama bireysel ekranlarda her erişim kayda geçer (Kural 5). Kişisel veri ekrandan bağımsız olarak `kisiselVeriyiGorebilir` ile sorulur: Direktörlük bütün katılımcıları görür, rolü olmayan kimseyi göremez.

US-22 ve US-23'ün katılımcı detayı aynı ekrandır (`/katilim/katilimcilar/[id]`).

## Erişim sonucu

| Durum                                      | Sonuç                                              |
| ------------------------------------------ | -------------------------------------------------- |
| Oturum yok                                 | 401 · giriş ekranına yönlendirilir                 |
| Oturum var, rol Program İzleme'ye girmiyor | 403 · "403 Yetkisiz Erişim", adres ne olursa olsun |
| Rol giriyor, adres bilinen bir ekran değil | 404                                                |
| İzin var                                   | 200                                                |

Kontrol iki katmanda yapılır ve biri diğerinin yerine geçmez:

1. **Sunucuda:** sayfa ve servis, `getClaims()` ile bulunan kullanıcının rolünü `erisimDurumu()`'na verir; 403'te ekran hiç render edilmez, servis 403 döner. `proxy.ts`'te (Next 16'da middleware'in adı) yetki kontrolü yapılmaz; orada yalnızca oturum tazelenir ve oturumu olmayan sayfa isteği girişe yönlenir.
2. **Veritabanında:** RLS ve `has_permission`, satırları yalnızca `direktor` rolüne döndürür (divizyon-veri, T-21.2).

## Ekran adresleri (öneri)

Ekran rotaları henüz yazılmadı. `lib/yetki.ts`'teki adresler öneridir; rotalar açılırken farklı bir adres seçilirse yalnızca `EKRANLAR` güncellenir.

| Ekran                            | Adres                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| Raporlar                         | `/raporlar`                                                                         |
| Ekip özet tablosu                | `/katilim`                                                                          |
| Katılımcı devam listesi (kalktı) | listeye yönlenir (22 Aralık)                                                        |
| Katılımcı listesi (boş sayfa)    | `/katilim/liste`                                                                    |
| Katılımcı detayı                 | `/katilim/katilimcilar/[id]`                                                        |
| Direktörlük toplu görünümü       | `/katilim/toplu`                                                                    |
| Günlük aktifliği                 | `/katilim/gunluk`                                                                   |
| Talepler (Günlük aktifliği altı) | `/katilim/gunluk/talepler`                                                          |
| Haftalık grafik                  | `/katilim/haftalik`                                                                 |
| Ekip haftalık karşılaştırması    | `/katilim/haftalik/ekipler`                                                         |
| Ekip haftalık değişimi           | `/katilim/degisim`                                                                  |
| Etkinlikler                      | `/etkinlikler`                                                                      |
| Ürün listesi                     | `/uretim`                                                                           |
| Ürün detayı                      | `/uretim/[id]`                                                                      |
| Katılımcı haftalık değişimi      | `/katilim/degisim/katilimcilar`                                                     |
| Ekip listesi                     | `/program`                                                                          |
| Bekleyen işler (Ekipler altı)    | `/program/bekleyen`                                                                 |
| Program İlerlemesi               | `/program/ilerleme`                                                                 |
| Sprint plan / gerçekleşme özeti  | `/program/ozet`                                                                     |
| İlk ve güncel plan               | `/program/ozet/plan-degisimi`                                                       |
| Başlangıç planı ve teslimler     | `/program/plan`                                                                     |
| Kapanmış sprint sonucu           | `/program/kapanis`                                                                  |
| Program Raporu                   | `/program/rapor`                                                                    |
| Eşleşmeyen kayıtlar              | `/eslesmeyen-kayitlar`                                                              |
| Erişim kayıtları                 | `/erisim-kayitlari`                                                                 |
| Kaynak durumu                    | `/kaynak-durumu`                                                                    |
| 360° değerlendirme sonuçları     | `/degerlendirme`                                                                    |
| 360° sonuçlarının dört sayfası   | `/degerlendirme/[program]/[sayfa]` (23 Aralık; [kural](degerlendirme-sayfalari.md)) |
| İlerleme yok eşikleri            | `/degerlendirme/esikler`                                                            |

## Tamamlanma koşulları ve testler

| Koşul                                           | Test (`lib/yetki.test.ts`)                                         |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| Direktörlük bireysel katılımcı adreslerini açar | `erisimDurumu` · "Direktörlük bireysel katılımcı adreslerini açar" |
| Yetkisiz roller Program İzleme'yi açamıyor      | `erisimDurumu` · "yetkisiz roller Program İzleme'yi açamıyor"      |
| Her rol için testi var                          | `ekraniGorebilir` · rol × ekran matrisinin her hücresi             |
| Eski rol değerleri rol sayılmıyor               | `rolCoz` · `direktorluk`, `program_ekibi`, `mentor`                |
| Matris yazılı; PO ve Tech Lead onayladı         | Bu belge · PO kararı 5 Aralık 2026, Tech Lead onayı bekliyor       |

Sayfa ve servise bağlama ile erişim kaydı T-23.2'nin işi (`features/katilimci-detayi/`).

## Açık sorular (PO / Tech Lead)

1. ~~**Katılımı kim girer?**~~ Çözüldü (PO, 6 Aralık; Selçuk, 7 Aralık): katılım Dijital Günlük'ten okunur, Program İzleme girmez. T-1.3 ve T-1.4 silindi. CSV yükleme ekranının kodu T-1.1 ile kaldırıldı.
2. **Toplu ekranlar da kayda geçsin mi?** Kural 5 yalnızca kişisel veriyi kayda geçiriyor. Toplu ekranlar (US-20, 23, 30, 31 ekip) kaydedilmiyor.
3. **Story metinleri:** US-21, 22 ve 27 "Direktör olarak" yazılmıştı; karar bunlarla artık uyumlu. Önceki AC düzeltme önerileri (AC-21.3, AC-23.2, AC-27.3) geçersiz.
4. ~~**Eşleşmeyen kayıtlar kayda geçsin mi?**~~ Çözüldü (Selçuk, 6 Aralık): kayıt özeti kişi adı içerebildiği için PO onayı olmadan gösterilmiyor; ekranda kişisel veri kalmadığından erişim kaydı uygulanmıyor ve ekran toplu sayılıyor (T-17.2).
