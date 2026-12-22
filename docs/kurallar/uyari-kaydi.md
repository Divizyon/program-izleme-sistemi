# Uyarı kaydı ve uyarı ayarları (E7-T01)

- **Task:** [CU-z8r3febqq8 · 154 · E7-T01 · Uyarı kaydını ve uyarı ayarlarını kur](https://app.clickup.com/t/z8r3febqq8)
- **AC:** AC-01.1, 01.2, 01.3–01.5, 01.8, 01.9, 04.1, 04.3, 04.4
- **Kod:** [`lib/uyari.ts`](../../lib/uyari.ts) (saf çekirdek) · [`lib/uyari-kayit.ts`](../../lib/uyari-kayit.ts) (yenileme ve okuma akışı, test edilir) · [`lib/supabase/uyari-deposu.ts`](../../lib/supabase/uyari-deposu.ts) (veritabanı, server-only) · [`lib/supabase/uyari-kurallari.ts`](../../lib/supabase/uyari-kurallari.ts) (kural listesi)
- **Veritabanı:** divizyon-veri#259 (`izleme.alerts`, `alert_types`, `alert_type_changes`, `alert_runs`); biçim `docs/izleme/uyari-bicimi.md` (divizyon-veri). Alanlar bu çekirdekle aynı tutulur.
- **İlgili kartlar:** Uyarılar ekranı 157 · E7-T04; ayarlar ve eşik düzenleme 159 · E7-T06; detaylardaki uyarılar 158 · E7-T05; "Talep yanıt bekliyor" 155 · E7-T02.

## Hesaplama

Uyarılar sayfası açılınca (Yenile düğmesi ve "Son hesaplama" zamanı 197'de kalktı; sayfa yenilenince hesaplama yeniden yapılır):

1. `uyarilariHesapla(kurallar, acikTurler)`: açık türlerin kural fonksiyonları aynı anda çağrılır. Kapalı türün kuralı çağrılmaz. Hata veren kural ötekileri durdurmaz; o tür "hesaplanmadı" sayılır (`alert_runs.failed_types`).
2. `uyarilariUzlastir(kayitli, durumlar, …)`: sonuç kayıtlı uyarılarla karşılaştırılır.

| Durum                  | Sonuç                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Yeni durum             | Uyarı açılır; ilk ve son görülme = hesaplama zamanı                                                                           |
| Süren durum            | Değer, eşik, açıklama, bağlantı, ekip ve son görülme güncellenir (değer aynı olsa da son görülme yazılır)                     |
| Artık dönmeyen durum   | Uyarı kapanır; kapanma = hesaplama zamanı, neden `resolved`. Kapanan uyarı silinmez                                           |
| Aynı tür + konu        | Tek açık uyarı; ikinci açılmaz (veritabanında da tekil indeks)                                                                |
| Kapanıp yeniden oluşan | Yeni uyarı açılır                                                                                                             |
| Devre dışı katılımcı   | Yeni uyarı açılmaz; açık uyarısı bir sonraki hesaplamada `participant_inactive` ile kapanır                                   |
| Kuralı hata veren tür  | Açık uyarılarına dokunulmaz (PO, 14 Aralık); ekran son başarılı hesaplamayı `alert_runs`'tan gösterir                         |
| Kapatılan tür          | Açık uyarıları kapatıldığı an `type_disabled` ile kapanır; bunu veritabanı tetikleyicisi yapar, sunucu yazmaz (PO, 14 Aralık) |

Arka planda zamanlanmış iş yoktur. Elle kapatma yoktur. Uyarıya konu olan veri (devam oranı, puan, kart durumu) burada tutulmaz; açıklama metni kuralı tanımlayan epicten gelir.

## Uyarı kuralı biçimi

Her epic kendi türü için `UyariKurali` yazar: `hesapla()` o an dikkat gerektiren durumları döndürür (`UyariDurumu`: tür, konu {ekip / katılımcı / etkinlik, kimlik}, konunun ekibi, açıklama, değer, eşik, kaynak ekrana bağlantı). Konunun adı tutulmaz; ekranda kaynaktan okunur. Konu türü veritabanında `team` / `participant` / `event` (`KONU_TURU_DB`).

## Türler (AC-06.1, Sıla Ergezen 14 Aralık)

Açık gelen: Ekip kritik, Kritik devamsızlık, Sürekli düşüş, Ekip geride, İlerleme yok, Geriledi, Talep yanıt bekliyor, Düşük katılımlı etkinlik.
Kapalı gelen: Üretim verisi eksik, Birden fazla dönem ilerleme yok (`donemlik_ilerleme_yok`), Ekip dikkat, Ürün hedefinin gerisinde.

## "Kaynağa git" (CU-z8r3feekud)

Bağlantı kayıttaki yoldan değil, türden bulunur (`uyariHedefi`, [`lib/uyari.ts`](../../lib/uyari.ts)); kayıttaki yol yalnız bilinmeyen türde kullanılır.

| Tür                                                     | Açılan sayfa                                                                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Ekip kritik, Sürekli düşüş                              | Ekip özeti (`/katilim`)                                                                                      |
| Kritik devamsızlık                                      | Katılımcı listesi (`/katilim/liste`)                                                                         |
| Ekip geride                                             | Program ilerlemesi (`/program/ilerleme`)                                                                     |
| İlerleme yok, Geriledi, Birden fazla dönem ilerleme yok | Değerlendirme sonuçları (`/degerlendirme`)                                                                   |
| Talep yanıt bekliyor                                    | Talep ve Destek (`/talep-destek`)                                                                            |
| Düşük katılımlı etkinlik                                | Etkinlikler (`/etkinlikler`)                                                                                 |
| Üretim verisi eksik                                     | Ürünler (`/uretim`)                                                                                          |
| Ürün hedefinin gerisinde                                | Ürün hedefi (`/program/urun-hedefi`)                                                                         |
| Ekip dikkat                                             | Açıklamadaki ilk neden: Katılım → Ekip özeti, Üretim → Program ilerlemesi, Gelişim → Değerlendirme sonuçları |

## Eşikler (Sıla Ergezen 14 Aralık)

- Devam eşiği (`izleme.critical_thresholds`) ve yetkinlik başına "İlerleme yok" eşiği (`competency_thresholds`) yerinde kalır; Uyarılar sayfası onları kendi tablolarından okur ve oraya yazar.
- Epic 7'nin kendi eşikleri ve türlerin aç/kapat durumu `alert_types`'ta. İlk kurulum değerleri (AC-07.2): ürün hedefi %50 (programın yarısı geçtiği halde gerçekleşen ürün hedefin %50'sinin altındaysa), dönem sayısı 2, talep süresi 10 gün. Direktörlük Uyarılar sayfasından değiştirir; "Varsayılana dön" bu değerlere döndürür (E7-T06).

## Ekranların kullandığı uç (E7-T04, E7-T05)

- `uyarilariYenile({ kullaniciId })`: sayfa açılışı ve "Yenile". İzni kontrol eder (`izleme · alerts · read`), açık türlerin kurallarını çağırır, `alert_runs`'a çalışmayı (`ran_by` = kullanıcı) ve uyarıları yazar. Hata fırlatmaz: `{ durum: "tamam", hesaplamaZamani, hataliTurler }` · `{ durum: "yetkisiz" }` · `{ durum: "hata" }`.
- `uyarilariOku(filtre?)`: açık ve geçmiş uyarılar (karar durumuyla), tür listesi (kod, ad, açık mı), son hesaplama ve son hesaplamada hata veren türlerin son başarılı hesaplaması. E7-T05 için konu ya da ekip (`squad_ref`) süzmesi. Konu adı tutulmaz; ekran kaynaktan okur.
- `uyariIzniVar()` ve `acikUyariSayisiniOku()` (panel menüsündeki sayı): Esmanur'un E7-T04'ünden (#233) buraya taşındı; tek depo dosyası.
- `squad_ref` ve ekip konusunun kimliği **ekip kimliğidir** (`ortak.squads.id`, metin), ad değil.
- Yazma: düz insert / update. Aynı tür + konu için açık satır yarışta açılmışsa (`23505`) ekleme güncellemeye döner.
- Kurallar `UYARI_KURALLARI`'na eklenir; kuralı eklenmemiş tür hesaplanmaz.

## Açık

- `database.types.ts`: tablolar dev'e uygulanınca yeniden üretilecek; o zamana kadar satır tipleri `lib/uyari-kayit.ts`'te.
- Merge sırası: divizyon-veri#259 dev'e uygulanmadan bu PR merge edilmez (Selçuk, 15 Aralık).
