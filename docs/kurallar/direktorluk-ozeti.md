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

| Alan          | Kural                                                                                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dönem         | Aktif programın adı: `programKapsami(...).guncel.ad`. Ad boşsa "Adsız program dönemi".                                                                     |
| Tarih aralığı | `kapsam.baslangic – kapsam.bitis`, GG.AA.YYYY. Programın bitişik iterasyon zincirinin ilk ve son günü; E6-T10'daki program dönemi ile aynıdır.             |
| En eski veri  | Kartların kaynaklarının son güncellemelerinin **en eskisi**, `lib/tarih.ts` ile GG.AA.YYYY SS:DD, Europe/Istanbul; etiket "En eski veri". Ayrıntı aşağıda. |

- **Aktif program yoksa:** Dönem "Aktif program yok", tarih aralığı "—". En eski veri ve kart alanları yine görünür.
- **Program okunamazsa:** Dönem "Program bilgisi okunamadı", tarih aralığı "—". Kart alanları yine görünür.
- Program, kullanıcının oturumuyla (RLS) `ortak.iterations`'tan okunur; `service_role` kullanılmaz.

### En eski veri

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
- Kart başına güncellik ve 360°'ta "sonucun içeriğinin en son değiştiği an" E8-T06'nın işidir. Kartlar kendi okumalarıyla bağlanınca kaynak zamanı oradan verilebilir: hesap `enEskiVeri` (kaynak başına ulaşıldı/ulaşılamadı ve zaman) girdiyi nereden aldığına bağlı değildir.

## Kart alanları ve sırası

Sıra soldan sağa, yukarıdan aşağıya (`OZET_KARTLARI`):

1. Katılım
2. Üretim
3. Gelişim
4. Destek
5. Ürün hedefi

Katılım ve Üretim ayrı iki karttır (E8-T02). Bu işte (E8-T01) kartların içeriği, verisi, hata durumları ve kart başına güncellik **yoktur**; her alan başlığıyla ve "İçerik sonraki adımda bağlanacak." yer tutucusuyla durur. Sonraki işler tek bir yere dokunur: `DirektorlukOzetiEkrani.tsx` içindeki `KART_ICERIKLERI`'ne kendi kartının içeriğini ekler; alan, başlık ve sıra `ozet.ts`'tedir. Kart bileşeni (`OzetKarti`) başlık ve tek bir içerik yuvası (`children`) verir.

## Katılım ve Üretim kartları (E8-T02 · IZL-US8.1.2)

- **Task:** [CU-z8r3fec3g6 · 162 · E8-T02](https://app.clickup.com/t/z8r3fec3g6) · **Bağımlılık:** E8-T01 (Closed), IZL-E2 devam hesabı, IZL-E3 üretim hesabı.
- **Kod:** kart modeli `features/direktorluk-ozeti/katilim-uretim.ts` (saf) · bileşenler `KatilimKarti.tsx`, `UretimKarti.tsx` · okuma `veri.ts` (`katilimiOku`, `uretimiOku`; program, kaynak ve talep okumalarıyla `Promise.all` içinde, `ortak.iterations` bir kez okunur) · testler `katilim-uretim.test.ts`.
- **Değerler yeniden hesaplanmaz:** kartlar ekranların kullandığı ortak hesapları çağırır.

| Değer                      | Nereden                                                                                                                                                                                                                                                | Gösterim                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Program geneli devam oranı | Katılım ekranının (`/katilim`, T-20.1) ekip hesabı: `ekipKatilimcilari` + `ekipEtkinlikDevami` (etkinlik bazında, programın tamamı). Program = bütün ekiplerin Katıldı toplamı / payda toplamı ([toplu görünüm kuralı](direktorluk-toplu-gorunum.md)). | `%66,7` (`formatOran`); payda 0 ise `—`. Etiket "program geneli devam oranı"        |
| Aktif ekip sayısı          | `ortak.squads` satırları (tekrarsız). Katılım ekranındaki ekip satırı sayısıyla aynı; katılımcısı olmayan ekip de sayılır.                                                                                                                             | `3 aktif ekip`                                                                      |
| Üretim oranı               | Plan / gerçekleşme özeti (`/program/ozet`, T-40.1): güncel programın bugünü kapsayan sprintleri; epic etiketli kartlar (`planiEpicKartlarinaSuz`), `planGerceklesmesi`. Oran = Σ Tamamlanan / Σ Bugüne kadar planlanan, bütün aktif sprintler.         | `%75 (3/4)` (plan karşılama biçimi). Etiket "aktif sprintte planlanana göre üretim" |

- **Katıldı sayılan:** Katıldı ve Online katıldı; Mazeretli ve Katılmadı katılmadı sayılır (ortak devam kuralı, `lib/devam.ts`). Mentor ve ekipten ayrılmış üye sayılmaz (`ekipKatilimcilari`).
- **Program geneli ekip oranlarının ortalaması değildir:** ekipler %50 ve %100 ise ve paydalar 4 ile 2 ise program 4/6 = %66,7 (ortalama %75 olurdu). Testte adıyla yazılıdır.
- **Üretim mesajları:** program yoksa "Bugün süren bir program yok.", aktif sprint yoksa "Bugünü kapsayan sprint yok.", bugüne kadar planlanan iş yoksa "Teslim hedefi yok". Bir sprintin planı okunamazsa (okuma hatası, tablo yok, bozuk kayıt) toplam eksik kalacağı için oran gösterilmez: "Başlangıç planı okunamadı." Kaydı olmayan sprint toplamı değiştirmez.
- **Okuma hatası:** Katılım "Katılım verisi okunamadı.", Üretim "Üretim verisi okunamadı." Ayrıntılı hata ve güncellik E8-T06'nın işidir.
- **Kişi verisi yok (AC-5):** modele yalnız oran metni ve sayılar girer; kişi kimliği, adı ya da kart adı girmez. Katılımın kişi düzeyi kayıtları sunucuda ekip toplamına iner (toplu veri; erişim kaydı gerekmez, Katılım ekranıyla aynı).

### Açık sorular (PR açıklamasında da var)

1. **Aktif ekip:** `ortak.squads`'ta aktif/pasif alanı yok; bütün ekipler sayıldı (Katılım ekranı da hepsini listeliyor). "Aktif" başka bir şey demekse (ör. bugün katılımcısı olan ekip) değişecek tek yer `katilimKarti`.
2. **Üretim oranının ekranı:** IZL-E3'te tek bir "üretim oranı" gösteren ekran yok; en yakın hesap plan / gerçekleşme özetinin aktif sprint satırları. Oran bu satırların toplamından, plan karşılama biçimiyle verildi.

## Destek kartı (E8-T04 · IZL-US8.1.4)

- **Task:** [CU-z8r3fec3g8 · 164 · E8-T04](https://app.clickup.com/t/z8r3fec3g8) · **Bağımlılık:** E8-T01, T-18.7 (Closed).
- **Gösterilen:** ortalama ilk yanıt süresi (büyük değer, `yanitSuresiMetni`) ve etiketi "ortalama ilk yanıt süresi". Yanıtlanan talep yoksa değer "—" ve "Yanıtlanan talep yok."; hiç talep yoksa "Henüz talep yok". Okuma hatasında "Destek talepleri okunamadı.", izin yoksa "Bu kartı görme yetkiniz yok.", görünüm yoksa "Talep verisi henüz bağlı değil." Ayrıntılı hata ve güncellik E8-T06'nın işidir.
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

- Kartların içeriği ve verisi (E8-T02…T05), kartlara veri güncelliği ve hata durumları (E8-T06).
- Veritabanı, izin ya da rol değişikliği.

## Kararlar

- Üstteki zaman: kartların kaynaklarının en eski son güncellemesi, "En eski veri" etiketiyle; ulaşılamayan kaynak hesaba girmez, hiçbirine ulaşılamazsa "Veri alınamadı". PO, Ayşegül, 14 Aralık 2026 (Slack).
