# Kişi düzeyi sonuçlara erişim ve görüntülenme kaydı

- **Task:** [CU-z8r3feb6nr · 141 · E5-T09 · Kişi düzeyi sonuçlara erişimi sınırla ve görüntülenmeyi kaydet](https://app.clickup.com/t/z8r3feb6nr)
- **Story:** US-5.5.1 (yalnızca Direktörlük) · US-5.5.2 (kişi adları yalnızca Gelişim görünümünde) · US-5.5.3 (görüntülenmenin izlenmesi) · F5.5
- **Bağımlılık:** T-21.0 ([Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md)), E5-T03, E5-T08 (accepted)
- **Kod:** erişim kayıtları ekranı [`features/erisim-kayitlari/`](../../features/erisim-kayitlari) · sayfa [`app/erisim-kayitlari/page.tsx`](../../app/erisim-kayitlari/page.tsx) · kayıt yazma [`lib/erisim-kaydi.ts`](../../lib/erisim-kaydi.ts) + `lib/supabase/erisim-kaydi-deposu.ts` · yetki `lib/yetki.ts` · testler `features/erisim-kayitlari/*.test.ts`, `lib/erisim-kaydi.test.ts`, `lib/oturum.test.ts`, `lib/gelisim-sutunu.test.ts`, [`e2e/kisi-duzeyi-erisim.spec.ts`](../../e2e/kisi-duzeyi-erisim.spec.ts)
- **Veri:** `izleme.participant_access_log` (divizyon-veri, [Erişim kaydı](https://github.com/Divizyon/divizyon-veri/blob/main/docs/izleme/erisim-kaydi.md)); yalnızca eklenir, güncellenmez, silinmez.

## Tamamlanma koşulları ve durumları

| #   | Koşul                                                                                                  | Durum                                                                                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Kişi düzeyi sonuçlar yalnızca giriş yapmış Direktörlüğe gösteriliyor                                   | Denetlendi: her kişi düzeyi ekran sunucuda `erisimDurumu` (tek rol `direktor`) ve `kisiselVeriyiGorebilir` ile korunuyor; rolü olmayan 403. Testler: `lib/yetki.test.ts`, `lib/oturum.test.ts`, ekranların `erisim.test.ts` dosyaları.     |
| 2   | Bağlantı paylaşılsa bile girişsiz açılmıyor                                                            | Oturumsuz istek 401; ara katman girişe yönlendirir, sayfa kendi içinde de 401 verir. e2e: oturumsuz 5 kişi düzeyi adres girişe yönleniyor (`e2e/kisi-duzeyi-erisim.spec.ts`).                                                              |
| 3   | Ürüne erişimi kaldırılan Direktörlük kullanıcısının erişimi sona eriyor                                | Rol her istekte `ortak.user_roles`'tan okunuyor (`lib/oturum.ts`); kaldırılan ya da süresi dolan rol bir sonraki istekte yok. Test: `lib/oturum.test.ts` (rol varken 200, rol silinince bütün kişi düzeyi ekranlarda 403).                 |
| 4   | Program İlerlemesi'nde gelişim durumu ekip ve program düzeyinde, kişi adı olmadan                      | Denetlendi: gelişim sütunu `pizle_360_donem_v1` ekip satırından hesaplanıyor; satır şeması kişi alanı geçirmiyor. Test: `lib/gelisim-sutunu.test.ts`.                                                                                      |
| 5   | Aylık özet, rapor ve dışa aktarımlar kişi adı içermiyor                                                | Dışa aktarımlar (E5-T08) kişi adı ve kişi düzeyi sonuç içermiyor, testi var (`features/degerlendirme-360/disa-aktarma.test.ts`). **Aylık özet ve aylık rapor ekranı henüz yok**; geldiklerinde bu kural uygulanır, burada ekran yazılmadı. |
| 6   | Kişi düzeyi sonuç her açıldığında görüntüleme kaydı (kullanıcı, katılımcı, tarih-saat)                 | Denetlendi: aşağıdaki tablo. `lib/erisim-kaydi.test.ts` her bireysel ekranın kayıt değerinin tanımlı olmasını zorunlu kılar.                                                                                                               |
| 7   | Kayıtlar tarih aralığı ve katılımcıya göre listelenebiliyor; değiştirilemiyor; tüm Direktörlük görüyor | Liste: `/erisim-kayitlari`. Değiştirme ve silme: şemada tetikleyici ve yetki yok, ekranda düğme yok. **Okuma politikası divizyon-veri'de bekliyor** (aşağıda).                                                                             |

## Ekran ekran denetim (kişi düzeyi sonuç gösterenler)

| Ekran                                        | Veri     | Sunucuda rol kontrolü | Her açılışta kayıt                                  | Kayıt yazılamazsa                        |
| -------------------------------------------- | -------- | --------------------- | --------------------------------------------------- | ---------------------------------------- |
| `/degerlendirme` (360° sonuçları)            | Bireysel | Var, ayrıca izin      | Var, gösterilen her kişi için (`degerlendirme_360`) | 503, veri gösterilmez                    |
| `/program/ilerleme/ekip/[id]` (üye puanları) | Bireysel | Var, ayrıca izin      | Var, gösterilen her üye için (`degerlendirme_360`)  | 503, veri gösterilmez                    |
| İlerlemeyen yetkinlikler (kişi düzeyi bölüm) | Bireysel | Var                   | Var, gösterilen her katılımcı için                  | Kişi düzeyi çıkarılır, ekip düzeyi kalır |
| `/katilim/katilimcilar` ve `[id]`            | Bireysel | Var                   | Var                                                 | Veri gösterilmez                         |
| `/uretim` (ekip üyesi adları)                | Bireysel | Var                   | Var (`uretim_urunleri`)                             | Ürünler gösterilmez                      |
| `/degerlendirme/esikler`                     | Toplu    | Var                   | Kişi verisi yok                                     | —                                        |
| `/program/ilerleme` gelişim sütunu           | Toplu    | Var                   | Kişi verisi yok                                     | —                                        |
| Dışa aktarımlar (CSV, PDF)                   | Toplu    | Ekranla aynı          | Kişi verisi yok                                     | —                                        |

Katılımcı detayında 360° bölümü yok. Katılımcı haftalık değişim ekranının sayfası henüz yok (yetki anahtarı ve kayıt değeri hazır).

## Erişim kayıtları ekranı

- **Adres:** `/erisim-kayitlari` · menüde "Veri" grubu · yalnızca Direktörlük (tümü görür); rolü olmayan 403, oturumsuz 401.
- **Liste:** tarih ve saat (Türkiye saati), görüntüleyen kullanıcı, görüntülenen katılımcı, ekran. En yeni üstte; sayfa başına 50 kayıt, önceki/sonraki bağlantıları.
- **Süzgeç:** başlangıç ve bitiş günü (Türkiye günü, uçlar dahil); katılımcı (ad ya da soyadda geçen metin, en çok 50 eşleşen katılımcı). Süzgeç adreste tutulur. Başlangıç bitişten sonraysa tarih süzgeci uygulanmaz ve uyarı çıkar. Mevcut tarih aralığı seçicisi program sınırlarına bağlı ("Tüm Program") olduğu için bu ekranda kullanılmadı; kayıtlar programdan eski de olabilir.
- **Değiştirme yok:** ekranda tek düğme süzgeç gönderir; okuma dosyasında `insert`, `update`, `delete`, `upsert`, `rpc` yok (test). Kayıt tablosu şemada yalnızca eklemeye açıktır.
- **Okuma:** kullanıcının oturumuyla, RLS altında (`service_role` yok). Adlar `ortak.users`'tan.

### Bağımlılık: okuma politikası (divizyon-veri)

`izleme.participant_access_log` bugün istemci rollerine kapalıdır (RLS açık, politika yok; migration `20261209180400` açık soru olarak bırakmıştı). Okuma politikası ve izin [divizyon-veri#270](https://github.com/Divizyon/divizyon-veri/pull/270) (`20261215180000`) ile gelir: `authenticated` için yalnız SELECT, `ortak.has_permission('izleme', 'participant_access_log', 'read')`; izin `direktor` rolünde. Yazma yine yalnız `service_role`; güncelleme ve silme kimseye açık değil. Migration'ı TL'nin (Selçuk, 15 Aralık) çerçevesiyle bu iş açtı. dv#270 merge edilip dev'e uygulanana kadar liste yetki hatası ya da boş döner ve ekran "Erişim kayıtları okunamadı." der.

### Bu ekranın kendi erişim kaydı (Kural 5)

Ekran görüntülenen katılımcıların adlarını gösterdiği için bireyseldir; kişisel veriye her erişim kayda geçer (Kural 5, [rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md); ürün listesi ekip üyesi adları için aynı kuralı uygular, [uretim-urun-listesi.md](uretim-urun-listesi.md)). Liste gösterilmeden önce açılış başına tek satır yazılır (`screen = 'erisim_kayitlari'`, kişi kolonları boş; [`kayit-yazimi.ts`](../../features/erisim-kayitlari/kayit-yazimi.ts)). Kişi başına yazılsaydı her görüntüleme aynı listeye 50'ye kadar satır ekler, kayıt kendi kendini büyütürdü; TL kararıyla (Selçuk, 15 Aralık) etkinlik detayı ve Uyarılar'daki kural uygulanır. Boş listenin açılışı da kayda geçer. Kayıt yazılamazsa ekran "Erişim kaydı yazılamadığı için erişim kayıtları gösterilemiyor." der ve listeyi göstermez. Listede bu satırlar kişi kolonu boş kayıtlar gibi açıklayıcı metinle görünür.

**Veritabanı:** `participant_access_log_screen_check` kısıtına `erisim_kayitlari`, `participant_access_log_hedef_check`'e kişi kolonları boş kuralı dv#270 ile eklenir (aynı migration).

## Varsayımlar

1. Görüntüleyen ve görüntülenen kişi adları ekranda görünür (ekran bireysel): kart "katılımcıya göre listelenebiliyor" diyor; kartın "kişi adları yalnızca Gelişim görünümünde" kuralı aylık özet, rapor ve dışa aktarımlar için yazılmış.
2. Listede bütün erişim kayıtları var (yalnız 360° değil); ekran sütunuyla ayrışıyor. Ekrana göre süzgeç eklenmedi.
3. Kişi kolonu boş kayıtlar (eşleşmeyen kayıt, etkinlik ad listesi, Uyarılar ve erişim kayıtları listesi açılışları) açıklayıcı metinle görünür.
4. Tarih süzgeci Türkiye gününe göredir (UTC+3).

## Bu işte olmayanlar

- Aylık özet ve aylık rapor ekranları (repoda yok).

## Açık sorular

Yok. Okuma politikası ve kısıt: dv#270 (TL çerçevesi, Selçuk 15 Aralık).
