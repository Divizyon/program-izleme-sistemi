# Dijital Günlük aktiflik okuma kuralı

- **Task:** [CU-z8r3fe99h4 · 039 · T-2.2 · Günlük aktiflik okuma sorgusunu yaz](https://app.clickup.com/t/z8r3fe99h4) · girdi sayısı ve silinen girdi: [CU-z8r3febanm · 153 · T-2.4](https://app.clickup.com/t/z8r3febanm) (AC-02.1, 02.7, 02.10)
- **Story:** US-2-DG (Günlük etkileşim verisinin alınması) · **AC:** 02.2, 02.3, 02.4, 02.5, 02.6, 02.7, 02.8, 02.9
- **Kod:** [`lib/gunluk-aktiflik.ts`](../../lib/gunluk-aktiflik.ts) (saf mantık) · [`lib/supabase/gunluk-aktiflik-deposu.ts`](../../lib/supabase/gunluk-aktiflik-deposu.ts) (server-only veritabanı işleri) · testler: [`lib/gunluk-aktiflik.test.ts`](../../lib/gunluk-aktiflik.test.ts)
- **Sözleşme:** divizyon-veri `docs/izleme/pizle_gunluk_v1-sozlesme.md` (dv#41) · görünüm: divizyon-veri#161 (dev'de `20261211050900`)
- **Durum:** Tech Lead onayı bekliyor

> **Hesap divizyon-veri'de, TS karşılığı devre dışı (21 Aralık 2026).** Aktiflik `izleme.gunluk_aktiflik_ozeti`'nden, tek kişinin girdi sayıları `izleme.gunluk_kisi_girdileri`'nden okunur (divizyon-veri#319). İzin, kişi düzeyi süzgeç, eşleşmeyen kayıt ve import_log uygulamada kalır (`aktiflikOzetiniOku`). `satirlariDogrula`, `aktifligiHesapla`, `girdiSayilariniHesapla`, `gunlukAktifliginiOku` `@deprecated`; ekranlar çağırmaz. Fark: import_log hata listesi satır başına değil, kod × gün başına bir kayıttır.

Günlük verisi Program İzleme'ye kopyalanmaz (K4, AC-00.6); Günlük için tablo kurulmaz. Ekran açılınca ve "Yenile"de `gunluk.pizle_gunluk_v1` okunur, aktiflik o anda hesaplanır. Okumanın ne zaman yapılacağı T-13.1'dedir; bu kural yalnızca okuma ve hesabı tanımlar. Ekran `gunlukAktifliginiGetir()` ile okur, görünümü kendisi okumaz.

## Görünüm

Bir satır = bir günlük girdisi. Dört alan: `user_id` (ortak katılımcı kimliği), `entry_day` (kaydın günü, Türkiye günü), `created_at`, `deleted_at` (silinme zamanı; divizyon-veri#213). Kayıt metni, görsel ve T.C. kimlik no yoktur; satırdaki başka alan varsa taşınmaz.

- **Kaydın günü** `entry_day`'dir. Günlük'te kayıt yalnızca bugünün tarihiyle yazılır (PO, 6 Aralık), yani `entry_day` girdinin yazıldığı Türkiye günüdür; gece 23:30'da yazılan girdi o güne sayılır.
- **Silme mantıksaldır:** silinen girdi görünümden çıkmaz, `deleted_at` dolu gelir. Silme özelliği gelene kadar kolon hep boştur; boş ya da hiç olmaması hata değildir.

## Okuma sırası

1. **İzin:** kullanıcının oturumuyla `getClaims()` ve `ortak.has_permission('izleme', 'attendance', 'read')`. İzin yoksa görünüme gidilmez (`yetkisiz`).
2. **Okuma:** görünüm `service_role` ile, 1000'erlik sayfalarla okunur. Görünüm dev'de yoksa `gorunum_yok` döner, ekran kırılmaz.
3. **Doğrulama:** her satır T-1.2'nin kurallarıyla kontrol edilir (aşağıda).
4. **Hesap:** aktiflik hesaplanır; ortak listede olmayan kişiler `izleme.record_unmatched` ile yazılır. Daha önce eşleşmeyen yazılıp artık ortak listede bulunan kişinin açık kaydı `izleme.mark_unmatched_matched` ile kapatılır (T-17.1); kayıt eşleşmeyenler listesinden çıkar.
5. **Süzme:** kişi düzeyi veri rol matrisine göre sunucuda süzülür.
6. **Log:** her okuma `izleme.import_log`'a bir satır yazar (`source = gunluk`, `mode = screen`).

Okuma başarısız olursa `hata` döner; ekran hata mesajını gösterir ve son okunan veriyi göstermeye devam eder (çağıranın işi). Hata sunucu log'una yalnızca aşama, hata kodu ve mesajla yazılır.

## Doğrulama ve hata kodları

Hatalı satır atlanır, diğer satırlar hesaplanmaya devam eder. Bir satırın bütün hataları birlikte raporlanır; rapor satırı görünümdeki sırayı (`sira`) taşır.

| Durum                                                                     | Kod |
| ------------------------------------------------------------------------- | --- |
| Zorunlu alan (`user_id`, `entry_day`, `created_at`) eksik, boş ya da null | E01 |
| `user_id` UUID değil, `deleted_at` metin değil ya da alanın biçimi hatalı | E02 |
| `entry_day` takvimde olmayan tarih (ör. `2026-02-30`)                     | E03 |
| `entry_day` bugünkü programın günlerinden biri değil (aşağıda)            | E12 |
| `entry_day` bugünden (Türkiye saatiyle) sonra                             | E13 |

- E01–E03 ve E13 alan satır hiçbir hesaba girmez (log'da **reddedilen**).
- E12 alan satır (program dışı gün) hata raporunda görünür ama girdi sayısına "program dışı" olarak girer; aktifliğe girmez (T-2.4). Log'da **işlenen** sayılır.
- Silinme zamanı dolu satır hiçbir hesaba girmez; hata değildir, log'da ne işlenen ne reddedilen sayılır.

## Program günü

Program günü, bugünkü programın etkinliklerinin Türkiye günüdür (`programGunleriniSec`). Program, katılım ekranlarıyla aynı kuralla seçilir (Selçuk, 10 Aralık; T-1.1): bugünkü iterasyon ve ona bitişik iterasyonların zinciri (`lib/program-secimi.ts` · `programKapsami`), etkinlikleri `programEtkinlikleri`. `ortak.iterations` ve `ortak.events` kullanıcının oturumuyla okunur.

- Seed iterasyonlarının (zincire bitişik değil) etkinlik günleri program günü değildir.
- İterasyonu olmayan etkinliğin (ör. showcase) günü program günü değildir.
- Program yoksa program günü yoktur; bütün kayıtlar E12 alır.
- Günlük'ün kendi "program dışı" işareti (`is_off_program`) kullanılmaz (T-2.4).

## Aktiflik hesabı

- Kişinin o gün en az bir kaydı varsa o gün **aktif**tir; aynı gün birden çok kayıt bir kez sayılır. O gün kaydı olmayan kişi aktif sayılmaz.
- Gizli kayıtlar da sayılır (kayıt içeriği zaten okunmaz ve gösterilmez).
- Bir günün **aktif kişi sayısı**, o gün aktif sayılan kişi sayısıdır.
- Kayıttaki kimlik ortak katılımcı listesinde (`ortak.users`) aranır. Bulunmazsa kayıt atılmaz: aktiflik hesabına girer ve kişi başına bir kez eşleşmeyen kayıt olarak yazılır (`field = participant`, `reason = no_match`; US-17).
- Yalnızca program günlerindeki, silinmemiş girdiler sayılır.
- Silinen girdi (`deleted_at` dolu) sayılmaz; bir sonraki okumada hesaptan düşer. Kişinin aynı gün silinmemiş başka girdisi varsa o gün aktiftir. Hiçbir şey saklanmaz; pasife çekme yoktur.
- Program dışı güne yazan kişi de ortak listeyle eşleştirilir; bulunmazsa eşleşmeyen yazılır.

## Girdi sayısı (T-2.4)

- Kişinin her gündeki **silinmemiş** girdi sayısı okuma sırasında hesaplanır (`girdiSayilariniHesapla`). Günlük'ten ek alan istenmez; sayı görünümün satırlarından çıkar.
- Program günü olsun olmasın her girdi sayılır; her gün için program günü olup olmadığı (`programGunu`) da döner. Program günü ortak program takviminden gelir (yukarıda).
- Gelecek tarihli girdi sayılmaz.
- Girdi sayısı aktifliği etkilemez: aynı gündeki üç girdi girdi sayısında 3, aktiflikte 1 kişidir; program dışı gündeki girdi aktifliğe girmez.
- Gösterimi Epic 4'tedir (E4-T02, ClickUp 126).

## Çıktı

- `gunler`: gün ve aktif kişi sayısı, eskiden yeniye. Kişi bilgisi içermez; her rolde gider.
- `programGunleri`, `bugun`: okumada kullanılan program takvimi ve Türkiye günü. Etkileşim sayısı (T-2.3, [kural](gunluk-etkilesim.md)) bunlarla program günlerine yerleştirilir.
- `kisiler`: kişi ve aktif olduğu günler, ortak listeyle eşleşip eşleşmediği. Yalnızca `kisiselVeriyiGorebilir(rol)` olan rolde gider; yetkisiz role boş döner.
- `girdiler`: kişi, gün, silinmemiş girdi sayısı ve `programGunu`; kişi, sonra gün sırasıyla. Kişi düzeyidir; `kisiler` gibi yalnızca yetkili role gider.

## Açık sorular

1. **İzin kaynağı:** katalogda aktiflik için ayrı bir kaynak yok; `attendance` (direktor'e verili) kullanıldı. Ayrı kaynak (`journal_activity` gibi) istenirse divizyon-veri'de eklenmeli.
2. **Hata kodları:** kartta "hata kodu" geçiyor ama program takvimi dışı gün ve gelecek tarih için kod yoktu; E12 ve E13 eklendi. Adlar ya da ayrım değişecekse söylenmeli.
3. **Program günü kaynağı:** bugünkü programın (`programKapsami`) etkinliklerinin Türkiye günü (`ortak.program_days` main'de tablo olarak yok; T-2.3 incelemesinde, Selçuk 10 Aralık). `program_day_id` ile bağlama (dv#27, dv#31) gelirse kaynak değişir.
4. **Kaydın günü:** v1'de `entries.entry_date` (kullanıcının seçtiği gün, bugün ile 7 gün öncesi arası). Etkinliğe bağlama v2'ye kalırsa sayılar değişmez.
5. **Program dışı girdi ve E12:** T-2.4'ten sonra program dışı güne yazılan girdi geçerli sayılıyor (girdi sayısına giriyor). T-2.2'nin "takvim dışı gün hata raporunda görünür" kuralı kaldırılmadığı için E12 raporda kalıyor. Program dışı girdi hata raporundan çıkarılsın mı?
