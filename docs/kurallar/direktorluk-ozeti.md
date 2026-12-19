# Direktörlük özeti

- **Task:** [CU-z8r3fec3g5 · 161 · E8-T01 · Direktörlük özeti ekranını ve sayfa düzenini kur](https://app.clickup.com/t/z8r3fec3g5)
- **Story:** Özet ekranına erişim ve sayfa düzeni (IZL-US8.1.1) · **AC:** AC-1…AC-5
- **Bağımlılık:** T-21.2 (rol kataloğu), Closed.
- **Bu ekranı dolduracak işler:** E8-T02 katılım ve üretim kartları · E8-T03 gelişim 360° · E8-T04 destek talebi · E8-T05 ürün hedefi · E8-T06 kartlara veri güncelliği ve hata durumları
- **Kod:** [`features/direktorluk-ozeti/`](../../features/direktorluk-ozeti) (`ozet.ts` kural, `veri.ts` okuma, `DirektorlukOzetiEkrani.tsx`, `OzetKarti.tsx`, `erisim.ts`) · sayfa: [`app/ozet/page.tsx`](../../app/ozet/page.tsx) · yetki: `lib/yetki.ts` · `EKRANLAR.ozet` · menü: `lib/panel-menusu.ts` · testler: `features/direktorluk-ozeti/*.test.ts`, [`e2e/direktorluk-ozeti.spec.ts`](../../e2e/direktorluk-ozeti.spec.ts)

## Ekran

- **Adres:** `/ozet` · menüde en üstteki "Özet" grubu, öğe "Direktörlük özeti".
- **Yetki anahtarı:** `ozet` (story IZL-US8.1.1, veri: toplu). US-23'ün "Program geneli" ekranının anahtarı `direktorluk_ozeti` ayrıdır (`/katilim/toplu`) ve değişmedi.
- **Yetki:** [Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md). Tek rol Direktörlük (`direktor`): rolüyle giriş yapan ekranı görür; rolü olmayan hesap "403 Yetkisiz Erişim", oturumu olmayan "Bu ekranı görmek için giriş yapın." alır ve girişe yönlenir. Kontrol sunucuda yapılır; yetkisi olmayan role ekran ve veri render edilmez. Veritabanı ya da izin değişikliği yok.

## Üst bilgi (AC-4)

| Alan             | Kural                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Dönem            | Aktif programın adı: `programKapsami(...).guncel.ad`. Ad boşsa "Adsız program dönemi".                                                         |
| Tarih aralığı    | `kapsam.baslangic – kapsam.bitis`, GG.AA.YYYY. Programın bitişik iterasyon zincirinin ilk ve son günü; E6-T10'daki program dönemi ile aynıdır. |
| ~~En eski veri~~ | Ekranda gösterilmez (197). Hesap (`ozet.ts` · `enEskiVeri`) modelde kalır.                                                                     |

- **Aktif program yoksa:** Dönem "Aktif program yok", tarih aralığı "—". En eski veri ve kart alanları yine görünür.
- **Program okunamazsa:** Dönem "Program bilgisi okunamadı", tarih aralığı "—". Kart alanları yine görünür.
- Program, kullanıcının oturumuyla (RLS) `ortak.iterations`'tan okunur; `service_role` kullanılmaz.

### En eski veri

> Tüm ekranlar düzeltmesi (197 · [CU-z8r3fedprw](https://app.clickup.com/t/z8r3fedprw), 19 Aralık 2026, PO Sıla Aktaş ve Sıla Ergezen): ekranlarda son güncelleme / son okuma zamanı gösterilmez ve normal **Yenile** düğmesi yoktur; sayfa yenilenince veri yeniden okunur. Hata durumundaki **Tekrar dene** kalır. Kaynak durumu ekranı (Ayarlar › Veri) ve Raporlar bu karardan etkilenmez. "En eski veri" bu yüzden ekrandan kalktı; aşağıdaki kural yalnızca hesabı anlatır.

PO kararı (Ayşegül, 14 Aralık): üstte, kartlardaki kaynakların **en eski** son güncellemesi "En eski veri" etiketiyle görünür. Sayfanın açılma zamanı gösterilmez: veri canlı okunduğu için hep "şimdi" çıkar, bir şey anlatmaz.

| Kart        | Kaynak (`import_log.source`)         |
| ----------- | ------------------------------------ |
| Katılım     | Dijital Günlük (`gunluk`)            |
| Üretim      | ClickUp (`clickup`)                  |
| Gelişim     | 360° Değerlendirme (`degerlendirme`) |
| Destek      | Dijital Günlük (`gunluk`)            |
| Ürün hedefi | Marketplace (`marketplace`)          |

- Kaynağın son güncellemesi, `izleme.import_log`'daki son çalışmasıdır (kaynak durumu ekranıyla aynı okuma, `kaynakOkumalariniOku`; ClickUp'ta yalnızca saatlik ve gece tam senkronu). Başarılı ve kısmi başarılı çalışma güncellemedir; zaman bitiş, yoksa başlangıç anıdır.
- **Ulaşılamayan kaynak hesaba girmez.** Ulaşılamayan: durumu okunamayan ya da son çalışması başarısız (`failed`) olan kaynak.
- Hiçbir kaynağa ulaşılamazsa **"Veri alınamadı"**.
- Ulaşılan kaynakların hiçbirinin güncelleme kaydı yoksa "Henüz güncelleme kaydı yok" (ortak yenileme metni). Kaydı olmayan kaynak, diğerlerinin en eskisini değiştirmez.
- Program ve kaynak okumaları aynı anda yapılır (`Promise.all`).
- Kart başına güncellik aşağıda ("Kart durumları", E8-T06). Üstteki en eski veri şimdilik kaynakların import_log zamanından hesaplanır; bir kart kendi zamanını verince (360°'ta sonucun içeriğinin en son değiştiği an) en eski veriye de o girmeli. Hesap `enEskiVeri` girdiyi nereden aldığına bağlı değildir; bağlama o kartın işinde yapılır.

## Kart alanları ve sırası

Sıra soldan sağa, yukarıdan aşağıya (`OZET_KARTLARI`):

1. Katılım
2. Üretim
3. Gelişim
4. Destek
5. Ürün hedefi

Katılım ve Üretim ayrı iki karttır (E8-T02). E8-T01'de kartların içeriği ve verisi **yoktur** (hata durumları ve kart başına güncellik E8-T06'da eklendi, yukarıda); her alan başlığıyla ve "İçerik sonraki adımda bağlanacak." yer tutucusuyla durur. Sonraki işler tek bir yere dokunur: `DirektorlukOzetiEkrani.tsx` içindeki `KART_ICERIKLERI`'ne kendi kartının içeriğini ekler; alan, başlık ve sıra `ozet.ts`'tedir. Kart bileşeni (`OzetKarti`) başlık ve tek bir içerik yuvası (`children`) verir.

## Kart durumları (E8-T06)

- **Task:** [CU-z8r3fec3ga · 166 · E8-T06 · Kartlara veri güncelliği ve hata durumlarını ekle](https://app.clickup.com/t/z8r3fec3ga) · **Story:** IZL-US8.1.6 · **AC:** AC-1…AC-5
- **Kod:** `kart-durumu.ts` (kural), `OzetKarti.tsx` (görünüm; E4'ün `components/OrtakYenileme` bileşeni), `veri.ts` (son başarılı okumalar) · testler `kart-durumu.test.ts`, `OzetKarti.test.tsx`

Her kart kendi kaynağına (yukarıdaki tablo) göre üç durumdan birindedir. Bir kartın durumu yalnızca kendi kaynağından ve kendi okumasından gelir; bir kaynak kapandığında yalnızca o kaynağın kartları hata gösterir, diğerleri çalışır (AC-1).

| Durum  | Ne zaman                                                                                                                                   | Kartta                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Hata   | Kaynağa ulaşılamadı (import_log okunamadı ya da son çalışma `failed`; "En eski veri" ile aynı kural) ya da kartın kendi okuması hata verdi | Veri yok: 0 da, önceden alınmış veri de gösterilmez (AC-2). E4'ün ortak hata satırı ve "Tekrar dene". |
| Boş    | Kaynakta henüz veri yok: import_log'da kaydı yok, ya da kartın kendi okuması boş döndü                                                     | E4'ün ortak "Veri yok" metni (`lib/kaynak-uyarisi.ts` · `VERI_YOK`; hata değil, AC-3).                |
| İçerik | Diğer her durum                                                                                                                            | Kartın içeriği (E8-T02…T05); bağlanmamışsa yer tutucu.                                                |

Selçuk'un kararları (16 Aralık):

- **Hata metni ve düğme:** E8 kendi metnini ya da düğmesini yazmaz. Kart, E4'ün `OrtakYenileme` bileşenini kullanır: hatadan sonra "Tekrar dene" (normal "Yenile" 197'de kalktı). Metinler E4-T07'nin ortak uyarı alanındandır: "Dijital Günlük'e / Marketplace'e / 360° Değerlendirme'ye şu an ulaşılamıyor. Veri yok." ClickUp kartı (Üretim) için genel metin: "Veri alınamadı. Sayılar gösterilemiyor." Kartta `oncekiVeriyiTut={false}` verilir: başarısız bir yenilemeden sonra da önceki veri görünmez.
- ~~**Son başarılı güncelleme:**~~ 197'de ekrandan kalktı. Okuma import_log'daki son `success`/`partial` satırından gelir (`sonBasariliGuncellemeyiOku`). Hiç başarılı okuma yoksa "—".
- **Boş durum:** "Veri yok", mevcut ekranlarla aynı ortak sabit. E4'te değişirse kartlar da değişir.

Kartların kendi okumaları (`kart-durumu.ts` · `kartOkumalari`):

- Katılım, Üretim, Gelişim, Destek ve Ürün hedefi okuması hata verirse o kart hata durumuna geçer; öteki kartlar etkilenmez.
- Başarılı okuma "içerik" sayılır; boş verinin metnini (ör. "Bu dönem için talep yok") kartın kendi modeli yazar.
- Ürün hedefinde program yoksa kartın durumu kaynağın import_log'undan çıkar.
- Kart tıklanabilir (E8-T10); "Tekrar dene" düğmesi bağlantı katmanının üstündedir (`OrtakYenileme` · `relative z-10`).
- Gelişim kartının kendi zamanı (360° sonucunun içeriğinin son değiştiği an) henüz verilmiyor; zaman import_log'dan gelir.
- **Kısmi başarılı çalışma:** kartta içerik gösterilir; yanında "Bazı kayıtlar alınamadı." çıkar (T-52.2 kararı; sayı verilmez).
- **Kaynak o an güncelleniyor** (son çalışmanın sonucu henüz yok): kart boş sayılmaz, içerik gösterilir; zaman bu okumadan bilinmediği için "—".
- ~~**Son güncelleme zamanı (AC-5):**~~ 197'de ekrandan kalktı; AC-5 bu karara göre güncellenmeli. Türkiye saatiyle GG.AA.YYYY SS:DD. Kart kendi okumasında zaman verirse o geçer: 360°'ta sonucun içeriğinin en son değiştiği an (kart tanımı) E8-T03'ün okumasından gelir.
- **Tekrar dene (AC-4):** Yenile 197'de kalktı; Tekrar dene sayfayı sunucudan yeniden ister (`router.refresh`); bağlantı geldiyse veri ek işlem gerekmeden görünür.
- **Kartların bağlanması:** bir kart kendi verisini okuyunca sonucunu `DirektorlukOzetiEkrani.tsx` · `KART_OKUMALARI`'na verir (`hata`, `bos` ya da `var`, isteğe bağlı `zaman`). Verilmeyen kartın durumu kaynağının import_log'undan çıkar.

## Katılım ve Üretim kartları (E8-T02 · IZL-US8.1.2)

- **Task:** [CU-z8r3fec3g6 · 162 · E8-T02](https://app.clickup.com/t/z8r3fec3g6) · **Bağımlılık:** E8-T01 (Closed), IZL-E2 devam hesabı, IZL-E3 üretim hesabı.
- **Kod:** kart modeli `features/direktorluk-ozeti/katilim-uretim.ts` (saf) · bileşenler `KatilimKarti.tsx`, `UretimKarti.tsx` · okuma `veri.ts` (`katilimiOku`, `uretimiOku`; program, kaynak ve talep okumalarıyla `Promise.all` içinde, `ortak.iterations` bir kez okunur) · testler `katilim-uretim.test.ts`.
- **Değerler yeniden hesaplanmaz:** kartlar ekranların kullandığı ortak hesapları çağırır.

| Değer                      | Nereden                                                                                                                                                                                                                                                | Gösterim                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Program geneli devam oranı | Katılım ekranının (`/katilim`, T-20.1) ekip hesabı: `ekipKatilimcilari` + `ekipEtkinlikDevami` (etkinlik bazında, programın tamamı). Program = bütün ekiplerin Katıldı toplamı / payda toplamı ([toplu görünüm kuralı](direktorluk-toplu-gorunum.md)). | `%66,7` (`formatOran`); payda 0 ise `—`. Etiket "program geneli devam oranı"        |
| Aktif ekip sayısı          | Bugün en az bir aktif katılımcısı olan ekipler (T-35.1 tanımı, `docs/kurallar/ekip-secimi.md`; PO kararı 17 Aralık). Katılımcı `ekipKatilimcilari` ile: bugün ekipte olan, mentor olmayan üye. Yalnız mentoru ya da ayrılmış üyesi olan ekip sayılmaz. | `3 aktif ekip`                                                                      |
| Üretim oranı               | Plan / gerçekleşme özeti (`/program/ozet`, T-40.1): güncel programın bugünü kapsayan sprintleri; epic etiketli kartlar (`planiEpicKartlarinaSuz`), `planGerceklesmesi`. Oran = Σ Tamamlanan / Σ Bugüne kadar planlanan, bütün aktif sprintler.         | `%75 (3/4)` (plan karşılama biçimi). Etiket "aktif sprintte planlanana göre üretim" |

- **Katıldı sayılan:** Katıldı ve Online katıldı; Mazeretli ve Katılmadı katılmadı sayılır (ortak devam kuralı, `lib/devam.ts`). Mentor ve ekipten ayrılmış üye sayılmaz (`ekipKatilimcilari`).
- **Program geneli ekip oranlarının ortalaması değildir:** ekipler %50 ve %100 ise ve paydalar 4 ile 2 ise program 4/6 = %66,7 (ortalama %75 olurdu). Testte adıyla yazılıdır.
- **Üretim mesajları:** program yoksa "Bugün süren bir program yok.", aktif sprint yoksa "Bugünü kapsayan sprint yok.", bugüne kadar planlanan iş yoksa "Teslim hedefi yok". Bir sprintin planı okunamazsa (okuma hatası, tablo yok, bozuk kayıt) toplam eksik kalacağı için oran gösterilmez: "Başlangıç planı okunamadı." Kaydı olmayan sprint toplamı değiştirmez.
- **Okuma hatası:** Katılım "Katılım verisi okunamadı.", Üretim "Üretim verisi okunamadı." Ayrıntılı hata ve güncellik E8-T06'nın işidir.
- **Kişi verisi yok (AC-5):** modele yalnız oran metni ve sayılar girer; kişi kimliği, adı ya da kart adı girmez. Katılımın kişi düzeyi kayıtları sunucuda ekip toplamına iner (toplu veri; erişim kaydı gerekmez, Katılım ekranıyla aynı).

### Açık sorular (PR açıklamasında da var)

1. ~~**Aktif ekip**~~ cevaplandı (17 Aralık): T-35.1'deki tanım, aktif katılımcısı olan ekip.
2. **Üretim oranının ekranı:** IZL-E3'te tek bir "üretim oranı" gösteren ekran yok; en yakın hesap plan / gerçekleşme özetinin aktif sprint satırları. Oran bu satırların toplamından, plan karşılama biçimiyle verildi.

## Gelişim kartı (E8-T03 · IZL-US8.1.3)

- **Task:** [CU-z8r3fec3g7 · 163 · E8-T03](https://app.clickup.com/t/z8r3fec3g7) · **Bağımlılık:** E8-T01, T-3.5.
- **Kod:** hesap [`lib/program-gelisim-ortalamasi.ts`](../../lib/program-gelisim-ortalamasi.ts) (tek yerde; PO Ayşegül, 16 Aralık: ana sayfa da bunu çağırır) · kart modeli `features/direktorluk-ozeti/gelisim-karti.ts` · içerik `GelisimKarti.tsx`.
- **Kaynak:** `deg360.pizle_360_donem_v1` (dönem × ekip; yalnız `published`). Gelişim sütununun okumasıyla (`gelisimDonemleriniOku`; izin `degerlendirme_sonuc`, service_role ve import_log orada). Kişi kolonu yok.
- **Dönem:** E5-T01 gibi sprint başına. Son yayımlanan: ekip dönemlerinden birinin yayım zamanı en geç olan sprint. Sprinti olmayan aktarılmış dönem seçilmez. Dönem adı sprint adı (`ortak.sprints`).
- **Program ortalaması (AC-1):** geçerli genel dönem puanlarının toplamı ÷ geçerli puanı olan katılımcı sayısı = Σ `sprint_total_score` ÷ Σ `scored_count`, dönemin bütün ekipleri üzerinden. Eksik puan paydaya girmez (360 `scored_count`'a saymaz). Ekip ortalamalarının ağırlıksız ortalaması alınmaz. Puanlar ve ağırlıklar 360'tan hazır gelir, yeniden hesaplanmaz.
- **Gösterim:** "3,4 / 5" (en çok bir ondalık, 360° ekranıyla aynı), etiket "program ortalaması · 1–5 ölçeği", altında dönem adı ve geçerli puanlı katılımcı sayısı.
- **Durumlar:** yayımlanmış dönem yok → "Henüz yayımlanmış 360° dönemi yok." (hata değil, AC-3) · dönemde geçerli puan yok → "—" ve "Bu dönemde geçerli genel puan yok." · görünüm yok → "360° verisi henüz bağlı değil." · okuma hatası → "360° sonuçları okunamadı." · izin yok → "Bu kartı görme yetkiniz yok."
- **E5 ile aynı değer (AC-4):** 360° Değerlendirme ekranının program "Genel dönem puanı" katılımcıların `overall_score` ortalamasıdır; `period_results` aynı geçerli puanlardan toplanır. divizyon-veri `docs/izleme/pizle_360_donem_v1.md` risk 2: eşik altı (akran < 3) katılımcının puanı `period_results`'a girebilir; girerse iki değer ayrışır. PR'da soruldu.

## Destek kartı (E8-T04 · IZL-US8.1.4)

- **Task:** [CU-z8r3fec3g8 · 164 · E8-T04](https://app.clickup.com/t/z8r3fec3g8) · **Bağımlılık:** E8-T01, T-18.7 (Closed).
- **Gösterilen:** ortalama ilk yanıt süresi (büyük değer, `yanitSuresiMetni`) ve etiketi "ortalama ilk yanıt süresi". Yanıtlanan talep yoksa değer "—" ve "Yanıtlanan talep yok."; hiç talep yoksa "Henüz talep yok". Okuma hatasında "Destek talepleri okunamadı.", izin yoksa "Bu kartı görme yetkiniz yok.", görünüm yoksa "Talep verisi henüz bağlı değil." Hata ve güncellik E8-T06 ile bağlandı (aşağıda).
- **Kod:** hesap [`lib/talep-yanit-ortalamasi.ts`](../../lib/talep-yanit-ortalamasi.ts) (`talepYanitOzeti`, saf; kapsam `OZET_TALEP_KAPSAMI` tek sabit) · kart modeli `features/direktorluk-ozeti/destek-karti.ts` · bileşen `DestekKarti.tsx` · okuma `veri.ts` (`gunlukTalepVerisiniGetir`, program ve kaynak okumalarıyla `Promise.all` içinde).
- **Kural (yeni değil, T-18.7'nin ortak hesabı):** yanıt durumu ve süresi okumadaki `yanitDurumu` ve `yanitSuresiMs` alanlarıdır, yeniden hesaplanmaz.
  - `cancelled` talep hiçbir sayıya girmez.
  - Yanıtlandı = ilk yanıt dolu; durum bu ayrımda kullanılmaz. Bekleyen = ilk yanıt boş.
  - `open` ya da `claimed` talebin ilk yanıtı **yoksa** bekleyen sayılır ve süreye girmez (tamamlanma koşulu 3).
  - `open` ya da `claimed` talebin ilk yanıtı **varsa** (üstlenip yazışılmış ya da yeniden açılmış) yanıtlanmıştır. Kartın "open ve claimed bekleyen sayılır" cümlesi bu durumu ayrıca anmaz; E6-T08 (kart 149) aynı cümleyi T-18.7 kuralıyla uyguladı ve TL QA'dan geçti ([Ekip talep özeti](ekip-talep-ozeti.md)); burada da aynısı yapıldı. Testte adıyla yazılıdır.
  - `answered` ve `closed`: ilk yanıtı varsa yanıtlanmış. Yeniden açılan talepte ilk yanıt esastır.
  - Ortalama = yanıtlananların süresinin ortalaması; süresi null olan girmez.
- **Kapsam:** Öneri ve Destek birlikte (tür grubu olan bütün talepler; `other` ve tanımsız tür okumada düşer), programın başından bugüne. Gerekçe: kart 149 "tüm talep türleri tek toplamda" ve "Epic 8 özeti aynı değeri kullanır" diyor; 127'nin varsayılanı da ikisi birlikte.
- **Dashboard farkı:** Dashboard'daki "Destek yanıt süresi" kartı (deneme/ui-ux) yalnız Destek türünü sayıyor; bu kart Öneri ve Destek'i birlikte sayar. İki yerdeki değer bu yüzden farklı çıkabilir. Dashboard'a dokunulmadı.
- **Tek hesap (PO ve TL Selçuk, 16 Aralık):** sayım ve ortalama `lib/talep-yanit-ortalamasi.ts` · `talepSayilariniHesapla`'dadır. 127 (`talep-sayilari.ts`, Dashboard kartı dahil), 149 (`talep-ozeti.ts`) ve bu kart aynı fonksiyonu çağırır; üçüncü bir kopya yoktur. Davranış değişmedi, yalnız hesap tek yere toplandı; 127 ve 149'un mevcut testleri değişmeden geçer. Tür kapsamı (`OZET_TALEP_KAPSAMI`) fonksiyonun dışında, çağıranda kalır. Eski not: ortak metrikler aynı hesaptan okunmalı. 127 (`features/gunluk-aktiflik/talep-sayilari.ts`) ve 149 (`features/program-ilerlemesi/talep-ozeti.ts`) ortalamayı kendi içinde, aynı kuralla hesaplıyor; yeni `talepYanitOzeti`ye geçirmek bu işin kapsamı dışında bırakıldı (karar bekliyor). Üçü de T-18.7 alanlarından aynı sonucu verir; birim test elle hesapla eşitliği doğrular.
- **Talep içeriği yok:** karta yalnız süre metni gider. Talep başlığı, açıklaması, mesajı, talep sahibi ve tür kodu modele girmez; `destek-karti.test.ts` model anahtarlarını ve değerini denetler. Talep okuması zaten bu alanları seçmez (`TALEP_OKUMA_SUTUNLARI`).
- **Kart durumu (E8-T06):** Destek okuması hata verirse kart ortak hata görünümünü gösterir (Günlük'e ulaşılamıyor, "Tekrar dene"); okuma başarılıysa içerik ve yukarıdaki metinler kalır. Yetki ya da görünüm yoksa durum import_log'dan çıkar (`destek-karti.ts` · `destekKartOkumasi`).

## Ayrıntıya geçiş (E8-T10 · IZL-US8.3.1)

- **Task:** [CU-z8r3fec3ge · E8-T10](https://app.clickup.com/t/z8r3fec3ge) · **Bağımlılık:** E8-T01, E6-T01 (Closed).
- **PO kararı (Ayşegül, 16 Aralık):** karta tıklanınca ayrıntı ekranı "tüm ekipler" ve özetin dönem aralığıyla açılır. Özete ekip satırı **eklenmez**; ekip bazında bakmak isteyen ayrıntı ekranındaki ekip filtresini kullanır.
- **TL kararları (Selçuk, 17 Aralık):**
  1. Üretim, Gelişim ve Ürün hedefi ekranlarına adresten ekip ve tarih okuma eklemek ürün kararı; PO'ya soruldu. Cevap gelene kadar bağlantılar ekranların **bugün** okuduğu parametrelerle kurulur (bu ekranlara filtre okuma eklenmedi).
  2. Ortak `?geri=` parametresi uygundur; yalnız uygulama içi adresler kabul edilir. Bağlantı metni "Özete dön".
  3. Üretim kartı `/program/ozet`'e gider; karttaki sayı ekrandakiyle birebir aynı olur.
- **Kod:** eşleştirme ve adres tek yerde, [`features/direktorluk-ozeti/ayrinti-baglantilari.ts`](../../features/direktorluk-ozeti/ayrinti-baglantilari.ts) (`AYRINTI_BAGLANTILARI`, `ayrintiAdresi`); kart `OzetKarti.tsx`; geri adresi [`lib/geri-adresi.ts`](../../lib/geri-adresi.ts); bağlantı [`components/OzeteDon.tsx`](../../components/OzeteDon.tsx).

| Kart        | Ayrıntı ekranı         | Bağlantı adı          | Filtre (adres)                 |
| ----------- | ---------------------- | --------------------- | ------------------------------ |
| Katılım     | `/katilim`             | Katılım ayrıntısı     | `?baslangic=…&bitis=…` (dönem) |
| Destek      | `/katilim/gunluk`      | Destek ayrıntısı      | `?baslangic=…&bitis=…` (dönem) |
| Üretim      | `/program/ozet`        | Üretim ayrıntısı      | yok                            |
| Gelişim     | `/degerlendirme`       | Gelişim ayrıntısı     | yok                            |
| Ürün hedefi | `/program/urun-hedefi` | Ürün hedefi ayrıntısı | yok                            |

Beşinin adresine de `geri=/ozet` eklenir. Yollar `lib/yetki.ts` `EKRANLAR` adresleriyle karşılaştırılır (`ayrinti-baglantilari.test.ts`); bir adres değişirse test kırılır. Destek, Katılım ekranının Günlük talepler bölümüne gider.

- **Üretim eşleştirmesi:** Üretim kartı bugünü kapsayan sprintleri sayar; `/program/ozet` de varsayılan olarak bugünü gösterir, bu yüzden `tarih` ve `liste` verilmez ve sayı aynıdır. **Bu ileride değişebilir:** üretim oranının tanımı (E8-T02, #255) PO'dadır. Tanım değişirse yalnız `AYRINTI_BAGLANTILARI` değişir.
- **Filtre kuralı:** "tüm ekipler" = adreste ekip parametresi yok. Dönem aralığı = özetin üst bilgisindeki program kapsamı (`kapsam.baslangic`, `kapsam.bitis`). Sorgu `lib/ortak-filtre.ts` · `ortakFiltreSorgusu` ile kurulur; parametre adları elle yazılmaz. Aktif program yoksa ya da okunamadıysa tarih eklenmez; ekran kendi varsayılanıyla (Tüm Program) açılır.
- **Yetki:** tek rol Direktörlük bütün ekranları görür ([Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md)); bağlantılar 403'e düşmez.
- **Kart bağlantısı:** bağlantı başlıkta durur ve `after:` katmanıyla bütün kartı kaplar (stretched link); tek `<a>` vardır. Bütün kartı `<a>` yapmak, karta sonradan bağlantı ya da düğme konunca iç içe etkileşimli öğe üretirdi. Adı "Katılım ayrıntısı" gibi `aria-label`'dır (görünen başlığı içerir). Klavyeyle odaklanır; odak halkası genel kuraldır (`outline`, DESIGN_RULES §10). Üzerine gelince kartların ortak davranışı geçerlidir (`KUTU` · `.kart`: gölge değişir, renk ve yer değişmez). Kart boyutu değişmediği için 1366×768 kaydırmasız yerleşim korunur.
- **Koşul 2 (katılımcı ayrıntısı):** özette kişi verisi yoktur (AC-5), kişiye özetten gidilmez. Katılımcı ayrıntısı, Katılım ayrıntısından açılan listeden (`/katilim/katilimcilar` → `/katilim/katilimcilar/[id]`, birleşik katılımcı detay ekranı US-22/US-23) açılır; bağlantı zaten var, bu işte değişiklik yok (E8-T11'e göre).

### Özete dön (`?geri=`) · koşul 3

- **Kural (`lib/geri-adresi.ts` · `guvenliGeriAdresi`):** adres kullanıcıdan geldiği için doğrulanmadan bağlantıya konursa açık yönlendirme olur (`?geri=https://kotu.example`). Kabul: tek değer, `/` ile başlayan yol. Ret: dizi, boş, `//` ya da `/\` ile başlayan, herhangi bir ters eğik çizgi, boşluk ya da kontrol karakteri, `://` içeren yol, şema (`http:`, `javascript:` …) ve 2000 karakterden uzun değer. Parametre adı `GERI_PARAMETRESI = "geri"` (Geride ekibin gecikmiş kartlarındaki aynı adlı sabit o özelliğe aittir, paylaşılmaz).
- **Görünüm:** ortak `components/OzeteDon.tsx`; ekranlardaki "Ekip listesine dön" gibi geri bağlantılarıyla aynı desen. Adres geçersizse ya da yoksa (menüden açılmış) hiçbir şey çizilmez.
- **Görünür olduğu ekranlar:** `/katilim`, `/katilim/gunluk`, `/program/ozet`, `/degerlendirme`, `/program/urun-hedefi`; her birinde başlığın üstünde tek bileşen. Ekranların verisi, hesabı ve metinleri değişmedi.
- **Özet önceki haliyle:** özetin adreste durumu yoktur (süzgeç ya da seçim yok); `/ozet` her zaman aynı haliyle açılır, dönemi ve kartları o anki veriden alır.
- **Korunma davranışı (ölçüldü):** `geri`, ayrıntı ekranına gelindiği anda vardır. Ekranda filtre formu gönderilince (`GizliFiltreAlanlari`), kritik filtre düğmesine, "Filtreleri sıfırla"ya, dönem kısayoluna basılınca ya da `?liste=`/`?tarih=` bağlantılarıyla adres yeniden kurulunca düşer; çünkü bu bağlantılar adresi `ortakFiltreSorgusu` ile baştan kurar ve `geri`'yi bilmez. Bu yüzden filtre değiştirdikten sonra "Özete dön" kaybolur (tarayıcının geri düğmesi çalışır). Düzeltme beş ortak bileşene ve `lib/`'e dokunmayı gerektirir; kart dışı ve çok ekranı etkileyen bir değişiklik olduğu için bu işte yapılmadı (aşağıda).
- **Bekleyen (karar bekleyen):**
  - Üç ekrana (Üretim, Gelişim, Ürün hedefi) adresten ekip ve tarih okuma: PO cevabına bağlı, eklenmedi.
  - `geri`'yi filtre değişikliklerinde korumak: ortak filtre bileşenlerine küçük bir ek (ör. `ortakFiltreSorgusu`'na isteğe bağlı `geri`) TL onayıyla yapılabilir.

## Sayfa düzeni (AC-3)

- Kartlar ızgarada durur: 1366 px gibi geniş ekranda 3 sütun (2 satır), orta genişlikte 2 sütun, dar ekranda 1 sütun. Kart `rounded-2xl border border-border bg-card p-5 shadow-card` (DESIGN.md), en az `min-h-40`.
- 1366×768 pencerede üst bilgi ve beş kart alanı dikey kaydırma olmadan görünür. e2e testi bunu `document.documentElement.scrollHeight <= window.innerHeight` ile ve her kartın alt kenarının pencere içinde olmasıyla doğrular. Kart içerikleri bağlanınca bu sınırı aşmamak E8-T02…T05'in sorumluluğudur.

## Kişi verisi yok (AC-5)

Özette kişi adı, e-posta, bireysel puan ya da kişi bazlı kayıt yer almaz. Ekrana giden model yalnızca `ustBilgi` (dönem adı, tarih aralığı, son güncelleme) ve `kartlar` (kod, başlık) taşır; başka veri okunmaz. Birim test modelin anahtarlarını ve değerlerini denetler (kişi adı, e-posta, kullanıcı kimliği, UUID yok); e2e testi sayfanın tamamında (menü ve üst çubuk dahil) e-posta biçimi ve giriş yapan hesabın e-postası olmadığını denetler. Sonraki kartlar da bu kurala uyar: kişi düzeyi veri bu ekrana taşınmaz.

## Varsayımlar

1. **Dönem adı ve tarih aralığı:** ad aktif programdan, aralık program zincirinden (E6-T10'daki program dönemi).
2. **Dönem adı boşsa** "Adsız program dönemi" gösterilir (kartta bu duruma dair bir karar yok).
3. **Ulaşılamayan kaynak:** durumu okunamayan ya da import_log'daki son çalışması başarısız olan kaynak. Kart verileri bağlanınca (E8-T06) kartın kendi okuma hatası da buraya girebilir.
4. **Ulaşılan kaynakların hiç kaydı yoksa** "Henüz güncelleme kaydı yok" (hata değil boş durum; E8-T06'daki ayrımla uyumlu).

## Bu işte olmayanlar

- Kartların içeriği ve verisi (E8-T02…T05).
- Veritabanı, izin ya da rol değişikliği.

## Kararlar

- 197 (19 Aralık 2026, PO Sıla Aktaş ve Sıla Ergezen): üstteki zaman ekrandan kalktı. Önceki karar: "En eski veri" etiketiyle; ulaşılamayan kaynak hesaba girmez, hiçbirine ulaşılamazsa "Veri alınamadı". PO, Ayşegül, 14 Aralık 2026 (Slack).
